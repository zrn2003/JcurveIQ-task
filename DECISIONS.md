# Design Decisions

## 1. Agent Thoughts
Agent thoughts are implemented with a collapsible "Reasoning" toggle on each task card. They are collapsed by default because they represent analyst/debug focus and can add significant noise to the main UI stream. For the Coordinator agent, thoughts are pulled out into a top-level banner since they dictate the overall strategy.

## 2. Parallel Task Layout
Parallel tasks spawned within the same `parallel_group` are visually wrapped in a `ParallelGroup` component. This component features a subtle left border accent (gray) and a rotated pill header ("PARALLEL") that visually brackets the tasks together. This helps the user quickly see that these tasks are executing concurrently without being overly colorful.

## 3. Partial Outputs
Partial outputs are rendered within the `TaskCard`. When `is_final: false`, the output text has an `animate-pulse-slow` class to simulate a streaming or typing effect, with a transparent border to indicate it is "in progress." When `is_final: true` arrives, the text solidifies into a gray background with a solid border, replacing the partial content cleanly.

## 4. Cancelled / Sufficient Data State
When a task is cancelled (e.g., due to `sufficient_data`), the `TaskCard` border turns a light gray and its opacity slightly dims. A neutral badge "Sufficient Data" is displayed in the header. This maintains a professional tone rather than a negative "failed" tone, signaling that the task stopped because it was no longer needed, not because it broke.

## 5. Dependency Display
Tasks with `depends_on` arrays (like `t_005`) only display their dependency chips when all their dependencies are successfully completed. We check `depsResolved` within the component. If the dependencies are still running, we hide the chips to avoid visual clutter of an incomplete state.
