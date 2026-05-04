import React, { useEffect, useReducer, useState } from 'react';
import { Play, Square, AlertCircle, CheckCircle2, Loader2, XCircle, ChevronDown, ChevronRight, TerminalSquare, Info } from 'lucide-react';
import { mockEmitter } from './mock/mockEmitter';
import { runReducer, initialState } from './state/runReducer';
import { cn } from './utils';

// Components

const RunHeader = ({ status, timeElapsed }) => {
  return (
    <div className="flex items-center justify-between p-4 bg-white border-b border-gray-200">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Agent Run</h1>
        <p className="text-sm text-gray-500">Query: latest Q3 AI reports 2023</p>
      </div>
      <div className="flex items-center space-x-4">
        <div className="text-sm font-mono text-gray-500">
          {timeElapsed}s
        </div>
        <div className={cn(
          "px-3 py-1 rounded-md text-sm font-medium border flex items-center space-x-2",
          status === 'running' && "bg-gray-50 text-gray-900 border-gray-300",
          status === 'complete' && "bg-gray-50 text-gray-900 border-gray-300",
          status === 'failed' && "bg-white text-gray-900 border-gray-400",
          status === 'idle' && "bg-gray-50 text-gray-500 border-gray-200"
        )}>
          {status === 'running' && <Loader2 className="w-4 h-4 animate-spin text-gray-500" />}
          {status === 'complete' && <CheckCircle2 className="w-4 h-4 text-gray-500" />}
          {status === 'failed' && <XCircle className="w-4 h-4 text-gray-700" />}
          {status === 'idle' && <Info className="w-4 h-4 text-gray-400" />}
          <span className="capitalize">{status}</span>
        </div>
      </div>
    </div>
  );
};

const ToolCallRow = ({ tool }) => {
  const [expanded, setExpanded] = useState(false);
  
  return (
    <div className="text-sm my-1 font-mono bg-white rounded border border-gray-200 overflow-hidden">
      <div 
        className="flex items-center p-2 cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <TerminalSquare className="w-4 h-4 text-gray-400 mr-2" />
        <span className="text-gray-900 font-semibold">{tool.tool_name}</span>
        <span className="text-gray-500 mx-2">({tool.input})</span>
        <div className="flex-1" />
        {tool.status === 'running' ? (
          <Loader2 className="w-3 h-3 animate-spin text-gray-400" />
        ) : (
          <CheckCircle2 className="w-3 h-3 text-gray-400" />
        )}
      </div>
      {expanded && tool.output && (
        <div className="p-2 bg-gray-100 border-t border-gray-200 text-gray-600 whitespace-pre-wrap text-xs">
          {tool.output}
        </div>
      )}
    </div>
  );
};

const TaskCard = ({ task, state }) => {
  const [thoughtsExpanded, setThoughtsExpanded] = useState(false);
  
  // Dependency check
  const depsResolved = task.dependsOn.every(depId => state.tasks[depId]?.status === 'complete');
  const showDeps = task.dependsOn.length > 0;

  return (
    <div className={cn(
      "bg-white rounded-md border shadow-sm p-4 mb-3 transition-all",
      task.status === 'running' && "border-gray-400 ring-1 ring-gray-100",
      task.status === 'failed' && "border-gray-300 bg-gray-50 opacity-90",
      task.status === 'cancelled' && "border-gray-200 opacity-75 bg-gray-50",
      task.status === 'complete' && "border-gray-200"
    )}>
      <div className="flex justify-between items-start mb-2">
        <div>
          <h3 className="font-medium text-gray-900 flex items-center space-x-2">
            <span>{task.name}</span>
            {task.status === 'running' && <Loader2 className="w-4 h-4 text-gray-500 animate-spin" />}
            {task.status === 'complete' && <CheckCircle2 className="w-4 h-4 text-gray-400" />}
            {task.status === 'failed' && <AlertCircle className="w-4 h-4 text-gray-600" />}
            {task.status === 'cancelled' && <span className="text-xs px-2 py-0.5 bg-gray-200 text-gray-700 rounded-md">{task.reason === 'sufficient_data' ? 'Sufficient Data' : 'Cancelled'}</span>}
          </h3>
          <p className="text-xs text-gray-500 mt-1">Agent: {task.agent} | ID: {task.id}</p>
        </div>
        {task.qualityScore && (
          <div className="text-xs font-mono px-2 py-1 bg-gray-50 text-gray-700 rounded border border-gray-200">
            Score: {task.qualityScore}
          </div>
        )}
      </div>

      {showDeps && depsResolved && (
        <div className="flex space-x-2 mb-2">
          {task.dependsOn.map(dep => (
            <span key={dep} className="text-[10px] uppercase tracking-wide bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
              Dep: {dep}
            </span>
          ))}
        </div>
      )}

      {task.thoughts && task.thoughts.length > 0 && (
        <div className="my-2">
          <button 
            onClick={() => setThoughtsExpanded(!thoughtsExpanded)}
            className="flex items-center text-xs text-gray-500 hover:text-gray-800 transition-colors"
          >
            {thoughtsExpanded ? <ChevronDown className="w-3 h-3 mr-1" /> : <ChevronRight className="w-3 h-3 mr-1" />}
            Reasoning
          </button>
          {thoughtsExpanded && (
            <div className="mt-1 pl-4 border-l-2 border-gray-300 text-xs text-gray-600 font-serif">
              {task.thoughts.map((t, i) => <div key={i} className="mb-1">{t.text}</div>)}
            </div>
          )}
        </div>
      )}

      {task.toolCalls.length > 0 && (
        <div className="my-3 space-y-1">
          {task.toolCalls.map((tool, idx) => (
            <ToolCallRow key={idx} tool={tool} />
          ))}
        </div>
      )}

      {task.partialOutput && (
        <div className={cn(
          "mt-3 text-sm p-3 rounded-md",
          task.isFinalOutput ? "bg-gray-50 border border-gray-200 text-gray-900" : "bg-gray-50 text-gray-600 animate-pulse-slow border border-transparent"
        )}>
          {task.partialOutput}
        </div>
      )}

      {task.error && (
        <div className="mt-2 text-sm text-gray-800 bg-gray-100 p-3 rounded-md border border-gray-300 font-mono">
          [Error] {task.error}
        </div>
      )}
    </div>
  );
};

const ParallelGroup = ({ groupId, tasks, state }) => {
  return (
    <div className="relative pl-6 py-2 mb-4">
      {/* Left border accent */}
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gray-300 rounded-full" />
      <div className="absolute left-[-10px] top-4 bg-gray-100 text-gray-600 text-[10px] uppercase tracking-wider px-2 py-1 rounded-sm border border-gray-200 transform -rotate-90 origin-left whitespace-nowrap">
        Parallel
      </div>
      <div className="space-y-3">
        {tasks.map(taskId => (
          <TaskCard key={taskId} task={state.tasks[taskId]} state={state} />
        ))}
      </div>
    </div>
  );
};

function App() {
  const [state, dispatch] = useReducer(runReducer, initialState);
  const [time, setTime] = useState(0);

  useEffect(() => {
    let interval;
    if (state.status === 'running') {
      interval = setInterval(() => {
        setTime(Math.floor((Date.now() - state.startTime) / 1000));
      }, 1000);
    } else if (state.status === 'idle') {
      setTime(0);
    }
    return () => clearInterval(interval);
  }, [state.status, state.startTime]);

  useEffect(() => {
    const unsubscribe = mockEmitter.subscribe((event) => {
      dispatch({ type: event.type, payload: event });
    });
    return unsubscribe;
  }, []);

  const handleStartSuccess = () => {
    dispatch({ type: 'RESET' });
    mockEmitter.play('success');
  };

  const handleStartError = () => {
    dispatch({ type: 'RESET' });
    mockEmitter.play('error');
  };

  const handleStop = () => {
    mockEmitter.stop();
    dispatch({ type: 'task_status_change', payload: { task_id: 'coordinator', status: 'cancelled' } }); // hacky stop
  };

  // Group tasks for rendering
  const renderTasks = () => {
    const rendered = new Set();
    const elements = [];

    state.taskOrder.forEach(taskId => {
      if (rendered.has(taskId)) return;

      const task = state.tasks[taskId];
      if (task.parallelGroup) {
        const groupTasks = state.parallelGroups[task.parallelGroup];
        elements.push(
          <ParallelGroup key={`group-${task.parallelGroup}`} groupId={task.parallelGroup} tasks={groupTasks} state={state} />
        );
        groupTasks.forEach(id => rendered.add(id));
      } else {
        elements.push(<TaskCard key={taskId} task={task} state={state} />);
        rendered.add(taskId);
      }
    });

    return elements;
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-100">
      {/* Sidebar Controls */}
      <div className="w-full md:w-64 bg-white border-r border-gray-200 p-4 flex flex-col space-y-4">
        <h2 className="font-bold text-gray-800">Agent Runner Panel</h2>
        <p className="text-sm text-gray-500">Test the live agent view.</p>
        
        <div className="space-y-2 mt-4">
          <button 
            onClick={handleStartSuccess}
            className="w-full flex items-center justify-center space-x-2 bg-gray-900 hover:bg-gray-800 text-white px-4 py-2 rounded shadow-sm transition-colors text-sm font-medium"
          >
            <Play className="w-4 h-4" />
            <span>Run Success</span>
          </button>
          <button 
            onClick={handleStartError}
            className="w-full flex items-center justify-center space-x-2 bg-white hover:bg-gray-50 text-gray-900 border border-gray-300 px-4 py-2 rounded shadow-sm transition-colors text-sm font-medium"
          >
            <AlertCircle className="w-4 h-4 text-gray-500" />
            <span>Run Error</span>
          </button>
          <button 
            onClick={handleStop}
            className="w-full flex items-center justify-center space-x-2 bg-transparent hover:bg-gray-100 text-gray-600 px-4 py-2 rounded transition-colors text-sm font-medium"
          >
            <Square className="w-4 h-4" />
            <span>Stop</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <RunHeader status={state.status} timeElapsed={time} />
        
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-3xl mx-auto">
            
            {state.status === 'idle' && (
              <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                <Play className="w-12 h-12 mb-4 opacity-50" />
                <p>Select a run to start observing the agent.</p>
              </div>
            )}

            {state.coordinatorThoughts.length > 0 && (
              <div className="mb-6 p-4 bg-white border border-gray-200 rounded-md shadow-sm">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center">
                  <Info className="w-4 h-4 mr-2" />
                  Coordinator Strategy
                </h3>
                <ul className="text-sm text-gray-700 space-y-2 list-none">
                  {state.coordinatorThoughts.map((thought, i) => (
                    <li key={i} className="pl-4 border-l-2 border-gray-300 font-serif">{thought.text}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-4">
              {renderTasks()}
            </div>

            {state.error && (
              <div className="mt-8 p-5 bg-white border-2 border-gray-800 text-gray-900 rounded-md flex items-start space-x-3 shadow-sm">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-gray-800" />
                <div>
                  <h4 className="font-bold uppercase tracking-wider text-sm">Run Failed</h4>
                  <p className="text-sm mt-1 font-mono text-gray-600">{state.error}</p>
                </div>
              </div>
            )}

            {state.finalOutput && (
              <div className="mt-8 p-6 bg-white border border-gray-300 shadow-sm rounded-md">
                <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center uppercase tracking-wider">
                  <CheckCircle2 className="w-5 h-5 text-gray-400 mr-2" />
                  Final Synthesized Output
                </h3>
                <div className="prose prose-sm text-gray-800 whitespace-pre-wrap">
                  {state.finalOutput}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
