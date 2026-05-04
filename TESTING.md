# Manual Testing Guide

This document outlines the manual test cases, expected behaviors, and the test data used to verify the Agent Run Panel's functionality.

## Test Data

The test data is mock JSON representations of a stream of events that the UI consumes. These are located in `src/mock/fixtures/`.

### 1. `run_success.json`
- **Purpose**: Tests the happy path, complex parallel grouping, dynamic status updates, and a final synthesized output.
- **Key Characteristics**:
  - `coordinator` agent outputs strategy thoughts.
  - `t_001` performs sequential search tools.
  - `t_002`, `t_003`, `t_004` share `parallel_group: "extraction_group"`.
  - `t_004` fails temporarily, retries, and is eventually cancelled with `sufficient_data`.
  - `t_005` relies on `depends_on` the previous tasks and outputs the final result.

### 2. `run_error.json`
- **Purpose**: Tests the error boundary and failure state handling of the UI.
- **Key Characteristics**:
  - Starts normally, spawning `t_001` to completion.
  - Spawns parallel tasks `t_002` and `t_003`.
  - Emits a fatal `run_error` event during execution.

---

## Test Cases

### Test Case 1: Start and Observe Happy Path
**Description**: Verify that the "Run Success" flow executes completely without breaking the UI.
**Steps**:
1. Click the "Run Success" button in the sidebar.
2. Observe the header state and elapsed time.
3. Wait for the final output block to appear at the bottom.
**Expected Result**:
- Header status badge changes from "Idle" to "Running" with a spinning loader.
- Time elapsed increments every second.
- The run completes successfully, and the header status changes to "Complete" with a checkmark.
- The "Final Synthesized Output" card appears at the bottom.

### Test Case 2: Parallel Task Grouping
**Description**: Verify that tasks assigned to the same parallel group are rendered together visually.
**Steps**:
1. Click "Run Success".
2. Watch as tasks `t_002`, `t_003`, and `t_004` are spawned.
**Expected Result**:
- The three tasks are enclosed within a "PARALLEL" bordered section.
- They execute concurrently rather than one after another (visually grouped).

### Test Case 3: Task Status Lifecycle
**Description**: Verify that individual task states correctly update visually.
**Steps**:
1. Click "Run Success".
2. Monitor task `t_004`.
**Expected Result**:
- `t_004` initially shows as "Running" with a spinner.
- It briefly flashes to "Failed" with a red border.
- It transitions back to "Running".
- Finally, it changes to "Sufficient Data" with a gray, dimmed appearance.

### Test Case 4: Streaming Text Effects
**Description**: Verify that partial output text behaves like a streaming terminal.
**Steps**:
1. Click "Run Success" and watch task `t_001` or `t_005`.
**Expected Result**:
- When a task receives a `partial_output` event where `is_final: false`, the text pulses slowly.
- When `is_final: true` is emitted, the text pulse stops, the background solidifies, and a border appears around the finalized text.

### Test Case 5: Coordinator and Task Reasoning
**Description**: Verify the display of hidden thoughts.
**Steps**:
1. Run either test flow.
2. Observe the top banner for "Coordinator Strategy".
3. Find a task with reasoning (e.g., `t_005` in success flow) and click the "Reasoning" button.
**Expected Result**:
- Coordinator strategy is visible in a distinct box at the top of the feed.
- Individual task reasoning is collapsed by default. Clicking the button expands the text block smoothly.

### Test Case 6: Dependency Resolution
**Description**: Verify that dependency chips only appear when fulfilled.
**Steps**:
1. Click "Run Success".
2. Observe `t_005` when it spawns.
**Expected Result**:
- `t_005` only displays its `Dep: t_001`, `Dep: t_002`, etc., badges *after* those respective tasks reach a `complete` status.

### Test Case 7: Error Flow Handling
**Description**: Verify the application cleanly handles a fatal error.
**Steps**:
1. Click the "Run Error" button in the sidebar.
2. Wait for the simulation to finish.
**Expected Result**:
- Header status transitions from "Running" to "Failed".
- A red error banner appears at the bottom with the text: "Fatal Error: Database connection lost. Cannot proceed with task t_002."
- Active tasks freeze in their current state.

### Test Case 8: Stop Execution
**Description**: Verify the user can halt the UI updates mid-stream.
**Steps**:
1. Click "Run Success".
2. After 3-4 seconds, click the "Stop" button.
**Expected Result**:
- The event stream halts immediately.
- The timer stops incrementing.
- No new tasks or events are rendered to the screen.
