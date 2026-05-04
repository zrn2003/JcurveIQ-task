/**
 * MockEventEmitter
 * Replays a fixture event sequence with realistic timing using setTimeout chains.
 * Each event has a `_delay` field (ms since previous event).
 */

export class MockEventEmitter {
  constructor(fixture) {
    this.fixture = fixture;
    this.listeners = [];
    this.timers = [];
    this.stopped = false;
  }

  subscribe(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }

  emit(event) {
    if (this.stopped) return;
    this.listeners.forEach((cb) => cb(event));
  }

  start() {
    this.stopped = false;
    let accumulated = 0;

    this.fixture.forEach((event) => {
      const delay = event._delay ?? 0;
      accumulated += delay;

      // Strip internal _delay field before emitting
      const { _delay, ...cleanEvent } = event;

      const timer = setTimeout(() => {
        this.emit(cleanEvent);
      }, accumulated);

      this.timers.push(timer);
    });
  }

  stop() {
    this.stopped = true;
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }

  restart() {
    this.stop();
    this.stopped = false;
    this.start();
  }
}
