// Test environment setup

// Mock Electron APIs
global.electronAPI = {
  send: jest.fn(),
  invoke: jest.fn(),
  on: jest.fn(),
  removeListener: jest.fn()
};

// Mock window.electronAPI
Object.defineProperty(window, 'electronAPI', {
  value: global.electronAPI,
  writable: true
});

// Mock AudioContext
class MockAudioContext {
  constructor() {
    this.state = 'running';
    this.sampleRate = 44100;
    this.destination = { channelCount: 2 };
    this._nodes = [];
  }
  createGain() {
    const node = {
      gain: { value: 1, setValueAtTime: jest.fn(), linearRampToValueAtTime: jest.fn() },
      connect: jest.fn(),
      disconnect: jest.fn()
    };
    this._nodes.push(node);
    return node;
  }
  createAnalyser() {
    return {
      fftSize: 2048,
      frequencyBinCount: 1024,
      getByteFrequencyData: jest.fn(),
      getFloatTimeDomainData: jest.fn(),
      connect: jest.fn(),
      disconnect: jest.fn()
    };
  }
  createMediaStreamSource(stream) {
    return { connect: jest.fn(), disconnect: jest.fn() };
  }
  createMediaElementSource(el) {
    return { connect: jest.fn(), disconnect: jest.fn() };
  }
  createStereoPanner() {
    return {
      pan: { value: 0, setValueAtTime: jest.fn() },
      connect: jest.fn(),
      disconnect: jest.fn()
    };
  }
  createBiquadFilter() {
    return {
      type: 'lowpass',
      frequency: { value: 350, setValueAtTime: jest.fn() },
      Q: { value: 1, setValueAtTime: jest.fn() },
      gain: { value: 0, setValueAtTime: jest.fn() },
      connect: jest.fn(),
      disconnect: jest.fn()
    };
  }
  createDynamicsCompressor() {
    return {
      threshold: { value: -24, setValueAtTime: jest.fn() },
      knee: { value: 30, setValueAtTime: jest.fn() },
      ratio: { value: 12, setValueAtTime: jest.fn() },
      attack: { value: 0.003, setValueAtTime: jest.fn() },
      release: { value: 0.25, setValueAtTime: jest.fn() },
      connect: jest.fn(),
      disconnect: jest.fn()
    };
  }
  close() { return Promise.resolve(); }
  resume() { return Promise.resolve(); }
}

global.AudioContext = MockAudioContext;
global.webkitAudioContext = MockAudioContext;

// Mock MediaStream
class MockMediaStream {
  constructor(tracks = []) {
    this.id = 'mock-stream-' + Math.random().toString(36).substr(2, 9);
    this._tracks = tracks;
    this.active = true;
  }
  getTracks() { return this._tracks; }
  getVideoTracks() { return this._tracks.filter(t => t.kind === 'video'); }
  getAudioTracks() { return this._tracks.filter(t => t.kind === 'audio'); }
  addTrack(track) { this._tracks.push(track); }
  removeTrack(track) { this._tracks = this._tracks.filter(t => t !== track); }
}

global.MediaStream = MockMediaStream;

// Mock MediaRecorder
class MockMediaRecorder {
  constructor(stream, options) {
    this.stream = stream;
    this.state = 'inactive';
    this.ondataavailable = null;
    this.onstop = null;
    this.onerror = null;
  }
  start(timeslice) { this.state = 'recording'; }
  stop() { this.state = 'inactive'; if (this.onstop) this.onstop(); }
  pause() { this.state = 'paused'; }
  resume() { this.state = 'recording'; }
  static isTypeSupported(type) { return true; }
}

global.MediaRecorder = MockMediaRecorder;

// Mock canvas
HTMLCanvasElement.prototype.getContext = jest.fn(function(type) {
  if (type === '2d') {
    return {
      canvas: this,
      fillStyle: '#000',
      strokeStyle: '#000',
      lineWidth: 1,
      globalAlpha: 1,
      globalCompositeOperation: 'source-over',
      font: '12px sans-serif',
      textAlign: 'start',
      textBaseline: 'alphabetic',
      fillRect: jest.fn(),
      clearRect: jest.fn(),
      strokeRect: jest.fn(),
      drawImage: jest.fn(),
      beginPath: jest.fn(),
      closePath: jest.fn(),
      moveTo: jest.fn(),
      lineTo: jest.fn(),
      arc: jest.fn(),
      fill: jest.fn(),
      stroke: jest.fn(),
      save: jest.fn(),
      restore: jest.fn(),
      translate: jest.fn(),
      rotate: jest.fn(),
      scale: jest.fn(),
      setTransform: jest.fn(),
      resetTransform: jest.fn(),
      clip: jest.fn(),
      fillText: jest.fn(),
      strokeText: jest.fn(),
      measureText: jest.fn(() => ({ width: 100 })),
      getImageData: jest.fn(() => ({
        data: new Uint8ClampedArray(4),
        width: 1,
        height: 1
      })),
      putImageData: jest.fn(),
      createLinearGradient: jest.fn(() => ({
        addColorStop: jest.fn()
      })),
      createRadialGradient: jest.fn(() => ({
        addColorStop: jest.fn()
      })),
      createPattern: jest.fn()
    };
  }
  return null;
});

HTMLCanvasElement.prototype.captureStream = jest.fn(function() {
  return new MockMediaStream();
});

// Mock HTMLMediaElement play/pause (jsdom doesn't implement these)
HTMLVideoElement.prototype.play = jest.fn(function() {
  this.paused = false;
  return Promise.resolve();
});
HTMLVideoElement.prototype.pause = jest.fn(function() {
  this.paused = true;
});
HTMLAudioElement.prototype.play = jest.fn(function() {
  this.paused = false;
  return Promise.resolve();
});
HTMLAudioElement.prototype.pause = jest.fn(function() {
  this.paused = true;
});

// Mock requestAnimationFrame
global.requestAnimationFrame = jest.fn(cb => setTimeout(cb, 16));
global.cancelAnimationFrame = jest.fn(id => clearTimeout(id));

// Mock navigator.mediaDevices
Object.defineProperty(navigator, 'mediaDevices', {
  value: {
    getUserMedia: jest.fn(() => Promise.resolve(new MockMediaStream([
      { kind: 'video', label: 'Mock Camera', stop: jest.fn(), enabled: true, getSettings: () => ({ width: 1920, height: 1080 }) },
      { kind: 'audio', label: 'Mock Mic', stop: jest.fn(), enabled: true, getSettings: () => ({}) }
    ]))),
    getDisplayMedia: jest.fn(() => Promise.resolve(new MockMediaStream([
      { kind: 'video', label: 'Mock Screen', stop: jest.fn(), enabled: true, getSettings: () => ({ width: 1920, height: 1080 }) }
    ]))),
    enumerateDevices: jest.fn(() => Promise.resolve([
      { deviceId: 'cam1', kind: 'videoinput', label: 'Camera 1' },
      { deviceId: 'mic1', kind: 'audioinput', label: 'Microphone 1' },
      { deviceId: 'spk1', kind: 'audiooutput', label: 'Speakers 1' }
    ]))
  },
  writable: true
});

// Suppress console during tests
// global.console = { ...console, log: jest.fn(), warn: jest.fn() };
