# Agent Run Panel

A standalone React component application that shows a live AI agent run unfolding in real time. It observes tasks being spawned, tools called, outputs streaming, failures retried, and a final result emerging.

## Features
- **Real-time Simulation**: Uses a mock event emitter to replay JSON fixtures with realistic delays.
- **State Machine**: Robust Redux-like reducer to manage complex agent states (idle, running, complete, failed, partial outputs, tool calls).
- **Parallel Grouping**: Visually groups tasks that are running concurrently.
- **Thought Collapsibles**: Keeps reasoning tidy and out of the way unless needed.

## Project Structure
```
/src
  /mock
    /fixtures
      run_success.json
      run_error.json
    mockEmitter.js
  /state
    runReducer.js
  App.jsx
  main.jsx
  index.css
  utils.js
DECISIONS.md
README.md
package.json
```

## How to run locally

1. Navigate to the project directory:
   ```bash
   cd task
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

## How to switch fixtures :
The UI provides two sidebar buttons:
- **Run Success**: Triggers `mockEmitter.play('success')` which reads from `run_success.json`.
- **Run Error**: Triggers `mockEmitter.play('error')` which reads from `run_error.json`.

You can modify the JSON files in `src/mock/fixtures/` to change the events that are emitted. The `mockEmitter` automatically reads them and replays them with random realistic delays.

## Known Gaps
- **Responsive Design**: The sidebar collapses on very small screens, but the layout is primarily designed for desktop/tablet to view complex nested data.
- **Strict Ordering**: The UI relies on the event stream order to build the visual order. If a task is spawned late but belongs to an early parallel group, it will appear at the bottom rather than joining the group visually if the group was already rendered.
- **No Backend**: This relies entirely on `mockEmitter`. A real implementation would replace `mockEmitter.subscribe()` with a WebSocket or Server-Sent Events (SSE) listener.
