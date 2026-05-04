import runSuccess from './fixtures/run_success.json';
import runError from './fixtures/run_error.json';

class MockEventEmitter {
  constructor() {
    this.listeners = [];
    this.timeoutIds = [];
    this.isPlaying = false;
  }

  subscribe(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  emit(event) {
    this.listeners.forEach(cb => cb(event));
  }

  play(fixtureName = 'success') {
    this.stop();
    this.isPlaying = true;
    const events = fixtureName === 'success' ? runSuccess : runError;
    
    let cumulativeDelay = 0;
    
    events.forEach((event) => {
      // Create some realistic random delays between events
      // 300ms to 1200ms
      const delay = Math.floor(Math.random() * 900) + 300;
      cumulativeDelay += delay;
      
      const timeoutId = setTimeout(() => {
        if (this.isPlaying) {
          this.emit(event);
        }
      }, cumulativeDelay);
      
      this.timeoutIds.push(timeoutId);
    });
  }

  stop() {
    this.isPlaying = false;
    this.timeoutIds.forEach(clearTimeout);
    this.timeoutIds = [];
  }
}

export const mockEmitter = new MockEventEmitter();
