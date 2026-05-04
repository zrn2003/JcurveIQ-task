export const initialState = {
  status: 'idle', // idle | running | complete | failed
  tasks: {}, // key: task_id, value: Task object
  taskOrder: [], // array of task_ids to maintain order
  parallelGroups: {}, // key: parallel_group string, value: array of task_ids
  finalOutput: null,
  error: null,
  coordinatorThoughts: [],
  startTime: null,
};

export function runReducer(state, action) {
  switch (action.type) {
    case 'RESET':
      return { ...initialState };
    
    case 'run_started':
      return {
        ...state,
        status: 'running',
        startTime: Date.now(),
      };
      
    case 'agent_thought':
      if (action.payload.task_id === 'coordinator') {
        return {
          ...state,
          coordinatorThoughts: [...state.coordinatorThoughts, action.payload]
        };
      } else {
        const task = state.tasks[action.payload.task_id];
        if (!task) return state;
        return {
          ...state,
          tasks: {
            ...state.tasks,
            [action.payload.task_id]: {
              ...task,
              thoughts: [...(task.thoughts || []), action.payload]
            }
          }
        };
      }

    case 'task_spawned': {
      const { task_id, task_name, agent, parallel_group, depends_on } = action.payload;
      const newTask = {
        id: task_id,
        name: task_name,
        agent,
        status: 'running',
        parallelGroup: parallel_group,
        dependsOn: depends_on || [],
        toolCalls: [],
        partialOutput: '',
        isFinalOutput: false,
        thoughts: [],
      };
      
      const newGroups = { ...state.parallelGroups };
      if (parallel_group) {
        if (!newGroups[parallel_group]) newGroups[parallel_group] = [];
        if (!newGroups[parallel_group].includes(task_id)) {
          newGroups[parallel_group] = [...newGroups[parallel_group], task_id];
        }
      }

      return {
        ...state,
        tasks: { ...state.tasks, [task_id]: newTask },
        taskOrder: [...state.taskOrder, task_id],
        parallelGroups: newGroups
      };
    }

    case 'tool_call': {
      const { task_id, tool_name, input } = action.payload;
      const task = state.tasks[task_id];
      if (!task) return state;
      
      const call = { tool_name, input, output: null, status: 'running' };
      return {
        ...state,
        tasks: {
          ...state.tasks,
          [task_id]: { ...task, toolCalls: [...task.toolCalls, call] }
        }
      };
    }

    case 'tool_result': {
      const { task_id, tool_name, output } = action.payload;
      const task = state.tasks[task_id];
      if (!task) return state;
      
      const updatedCalls = [...task.toolCalls];
      // find the last running tool call with this name
      for (let i = updatedCalls.length - 1; i >= 0; i--) {
        if (updatedCalls[i].tool_name === tool_name && updatedCalls[i].status === 'running') {
          updatedCalls[i] = { ...updatedCalls[i], output, status: 'complete' };
          break;
        }
      }
      return {
        ...state,
        tasks: {
          ...state.tasks,
          [task_id]: { ...task, toolCalls: updatedCalls }
        }
      };
    }

    case 'partial_output': {
      const { task_id, output, is_final, quality_score } = action.payload;
      const task = state.tasks[task_id];
      if (!task) return state;

      return {
        ...state,
        tasks: {
          ...state.tasks,
          [task_id]: {
            ...task,
            partialOutput: output,
            isFinalOutput: is_final,
            status: is_final ? 'complete' : task.status,
            qualityScore: quality_score
          }
        }
      };
    }

    case 'task_status_change': {
      const { task_id, status, error, reason } = action.payload;
      const task = state.tasks[task_id];
      if (!task) return state;

      return {
        ...state,
        tasks: {
          ...state.tasks,
          [task_id]: { ...task, status, error, reason }
        }
      };
    }

    case 'run_complete':
      return {
        ...state,
        status: 'complete',
        finalOutput: action.payload.final_output
      };

    case 'run_error':
      return {
        ...state,
        status: 'failed',
        error: action.payload.error
      };

    default:
      return state;
  }
}
