/**
 * runReducer
 * Central state machine for the agent run panel.
 * Handles all event types and maintains task lifecycle transitions.
 */

export const initialState = {
  runId: null,
  query: null,
  status: 'idle', // idle | running | complete | failed
  startTime: null,
  endTime: null,
  durationMs: null,
  tasks: {}, // keyed by task_id
  taskOrder: [], // insertion order
  parallelGroups: {}, // groupId -> [task_id]
  coordinatorThoughts: [],
  finalOutput: null,
  error: null,
};

function ensureTask(state, task_id) {
  if (!state.tasks[task_id]) {
    return {
      ...state,
      tasks: {
        ...state.tasks,
        [task_id]: {
          task_id,
          label: task_id,
          agent: null,
          status: 'pending',
          spawned_by: null,
          parallel_group: null,
          depends_on: [],
          toolCalls: [],
          outputs: [],
          finalOutput: null,
          thoughts: [],
          error: null,
          cancelMessage: null,
          retryCount: 0,
          everFailed: false,
        },
      },
      taskOrder: state.taskOrder.includes(task_id)
        ? state.taskOrder
        : [...state.taskOrder, task_id],
    };
  }
  return state;
}

function updateTask(state, task_id, updater) {
  const s = ensureTask(state, task_id);
  return {
    ...s,
    tasks: {
      ...s.tasks,
      [task_id]: updater(s.tasks[task_id]),
    },
  };
}

export function runReducer(state, action) {
  const { event } = action;

  switch (event.type) {
    case 'run_started': {
      return {
        ...initialState,
        runId: event.run_id,
        query: event.query,
        status: 'running',
        startTime: Date.now(),
      };
    }

    case 'agent_thought': {
      const thought = { text: event.thought, timestamp: event.timestamp };
      if (!event.task_id || event.task_id === 'coordinator') {
        return {
          ...state,
          coordinatorThoughts: [...state.coordinatorThoughts, thought],
        };
      }
      return updateTask(state, event.task_id, (t) => ({
        ...t,
        thoughts: [...t.thoughts, thought],
      }));
    }

    case 'task_spawned': {
      let s = ensureTask(state, event.task_id);
      s = {
        ...s,
        tasks: {
          ...s.tasks,
          [event.task_id]: {
            ...s.tasks[event.task_id],
            task_id: event.task_id,
            label: event.label,
            agent: event.agent,
            status: 'pending',
            spawned_by: event.spawned_by,
            parallel_group: event.parallel_group,
            depends_on: event.depends_on || [],
          },
        },
      };
      if (event.parallel_group) {
        const existing = s.parallelGroups[event.parallel_group] || [];
        s = {
          ...s,
          parallelGroups: {
            ...s.parallelGroups,
            [event.parallel_group]: existing.includes(event.task_id)
              ? existing
              : [...existing, event.task_id],
          },
        };
      }
      return s;
    }

    case 'task_update': {
      const { task_id, status, error, message } = event;
      return updateTask(state, task_id, (t) => {
        const isRetry = status === 'running' && t.status === 'failed';
        return {
          ...t,
          status,
          error: error || null,
          cancelMessage: status === 'cancelled' ? message : t.cancelMessage,
          retryCount: isRetry ? t.retryCount + 1 : t.retryCount,
          everFailed: t.everFailed || t.status === 'failed',
        };
      });
    }

    case 'tool_call': {
      return updateTask(state, event.task_id, (t) => ({
        ...t,
        toolCalls: [
          ...t.toolCalls,
          {
            id: `${event.task_id}-${event.timestamp}`,
            tool: event.tool,
            input_summary: event.input_summary,
            output_summary: null,
            timestamp: event.timestamp,
          },
        ],
      }));
    }

    case 'tool_result': {
      return updateTask(state, event.task_id, (t) => {
        // Update the most recent tool_call matching this tool name
        const calls = [...t.toolCalls];
        for (let i = calls.length - 1; i >= 0; i--) {
          if (calls[i].tool === event.tool && calls[i].output_summary === null) {
            calls[i] = { ...calls[i], output_summary: event.output_summary };
            break;
          }
        }
        return { ...t, toolCalls: calls };
      });
    }

    case 'partial_output': {
      return updateTask(state, event.task_id, (t) => {
        if (event.is_final) {
          return {
            ...t,
            finalOutput: {
              content: event.content,
              quality_score: event.quality_score,
              timestamp: event.timestamp,
            },
            outputs: [
              ...t.outputs,
              { content: event.content, is_final: true, timestamp: event.timestamp },
            ],
          };
        }
        return {
          ...t,
          outputs: [
            ...t.outputs,
            { content: event.content, is_final: false, timestamp: event.timestamp },
          ],
        };
      });
    }

    case 'run_complete': {
      return {
        ...state,
        status: 'complete',
        endTime: Date.now(),
        durationMs: event.duration_ms,
        finalOutput: event.output,
      };
    }

    case 'run_error': {
      return {
        ...state,
        status: 'failed',
        endTime: Date.now(),
        error: event.message,
      };
    }

    default:
      return state;
  }
}
