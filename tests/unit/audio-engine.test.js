/**
 * Unit Tests - Audio Engine
 */
const { AudioEngine } = require('../../src/renderer/modules/audio/audio-engine');
const { Store } = require('../../src/renderer/core/store');
const { EventBus } = require('../../src/renderer/core/event-bus');

describe('AudioEngine', () => {
  let audioEngine;
  let store;
  let eventBus;

  beforeEach(() => {
    store = new Store();
    eventBus = new EventBus();
    audioEngine = new AudioEngine(store, eventBus);
  });

  afterEach(() => {
    audioEngine.destroy();
  });

  test('should initialize audio context', async () => {
    await audioEngine.init();

    expect(audioEngine.audioContext).toBeDefined();
    expect(audioEngine.masterGain).toBeDefined();
    expect(audioEngine.masterAnalyser).toBeDefined();
    expect(audioEngine._initialized).toBe(true);
  });

  test('should create audio buses', async () => {
    await audioEngine.init();

    expect(audioEngine.buses.A).toBeDefined();
    expect(audioEngine.buses.B).toBeDefined();
    expect(audioEngine.buses.C).toBeDefined();
  });

  test('should not initialize twice', async () => {
    await audioEngine.init();
    const firstCtx = audioEngine.audioContext;

    await audioEngine.init();
    expect(audioEngine.audioContext).toBe(firstCtx);
  });

  test('should add and remove channels', async () => {
    await audioEngine.init();

    const stream = new MediaStream([
      { kind: 'audio', label: 'Test', stop: jest.fn(), enabled: true }
    ]);

    const channel = audioEngine.addChannel(1, stream);
    expect(channel).toBeDefined();
    expect(audioEngine.channels.has(1)).toBe(true);

    audioEngine.removeChannel(1);
    expect(audioEngine.channels.has(1)).toBe(false);
  });

  test('should not add duplicate channels', async () => {
    await audioEngine.init();

    const stream = new MediaStream();
    audioEngine.addChannel(1, stream);
    audioEngine.addChannel(1, stream); // Should be ignored

    expect(audioEngine.channels.size).toBe(1);
  });

  test('should set master volume', async () => {
    await audioEngine.init();

    audioEngine.setMasterVolume(0.5);
    expect(store.get('audio.master.volume')).toBe(0.5);
  });

  test('should set master mute', async () => {
    await audioEngine.init();

    audioEngine.setMasterMute(true);
    expect(store.get('audio.master.muted')).toBe(true);

    audioEngine.setMasterMute(false);
    expect(store.get('audio.master.muted')).toBe(false);
  });

  test('should set bus volume', async () => {
    await audioEngine.init();

    audioEngine.setBusVolume('A', 0.7);
    expect(store.get('audio.buses.A.volume')).toBe(0.7);
  });

  test('should handle setting volume on non-existent channel', async () => {
    await audioEngine.init();
    expect(() => audioEngine.setVolume(999, 0.5)).not.toThrow();
  });

  test('should handle setting pan on non-existent channel', async () => {
    await audioEngine.init();
    expect(() => audioEngine.setPan(999, 0)).not.toThrow();
  });

  test('should handle setting mute on non-existent channel', async () => {
    await audioEngine.init();
    expect(() => audioEngine.setMute(999, true)).not.toThrow();
  });

  test('should handle bus routing on non-existent channel', async () => {
    await audioEngine.init();
    expect(() => audioEngine.routeToBus(999, 'A', true)).not.toThrow();
  });

  test('should handle bus routing on non-existent bus', async () => {
    await audioEngine.init();
    const stream = new MediaStream();
    audioEngine.addChannel(1, stream);

    expect(() => audioEngine.routeToBus(1, 'Z', true)).not.toThrow();
  });

  test('should emit audio level updates', async () => {
    jest.useFakeTimers();
    await audioEngine.init();

    const handler = jest.fn();
    eventBus.on('audio:level-update', handler);

    jest.advanceTimersByTime(100);
    expect(handler).toHaveBeenCalled();

    jest.useRealTimers();
  });

  test('should destroy cleanly', async () => {
    await audioEngine.init();

    const stream = new MediaStream();
    audioEngine.addChannel(1, stream);
    audioEngine.addChannel(2, stream);

    audioEngine.destroy();

    expect(audioEngine._initialized).toBe(false);
    expect(audioEngine.channels.size).toBe(0);
  });

  test('should handle resume when not initialized', async () => {
    // Should not throw
    await expect(audioEngine.resume()).resolves.toBeUndefined();
  });

  test('should handle operations before init', () => {
    // These should not throw
    expect(() => audioEngine.setMasterVolume(0.5)).not.toThrow();
    expect(() => audioEngine.setMasterMute(true)).not.toThrow();
    expect(() => audioEngine.setBusVolume('A', 0.5)).not.toThrow();
  });

  test('should get levels returning defaults when no data', async () => {
    await audioEngine.init();
    const levels = audioEngine._getLevels(audioEngine.masterAnalyser);

    expect(levels).toHaveProperty('left');
    expect(levels).toHaveProperty('right');
    expect(levels).toHaveProperty('peak');
  });

  test('should return default levels for null analyser', async () => {
    await audioEngine.init();
    const levels = audioEngine._getLevels(null);

    expect(levels.left).toBe(-60);
    expect(levels.right).toBe(-60);
  });
});
