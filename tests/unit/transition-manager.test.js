/**
 * Unit Tests - Transition Manager
 */
const { TransitionManager } = require('../../src/renderer/modules/transitions/transition-manager');
const { Compositor } = require('../../src/renderer/modules/compositor/compositor');
const { InputManager } = require('../../src/renderer/modules/inputs/input-manager');
const { Store } = require('../../src/renderer/core/store');
const { EventBus } = require('../../src/renderer/core/event-bus');

describe('TransitionManager', () => {
  let transitionManager;
  let compositor;
  let inputManager;
  let store;
  let eventBus;

  beforeEach(() => {
    store = new Store();
    eventBus = new EventBus();
    inputManager = new InputManager(store, eventBus);
    compositor = new Compositor(store, eventBus, inputManager);
    transitionManager = new TransitionManager(store, eventBus, compositor);
  });

  afterEach(() => {
    transitionManager.destroy();
    compositor.destroy();
    inputManager.destroy();
  });

  test('should initialize not animating', () => {
    expect(transitionManager.isAnimating()).toBe(false);
  });

  test('should execute cut transition', async () => {
    await inputManager.addInput('color', { name: 'Input 1', color: '#ff0000' });
    await inputManager.addInput('color', { name: 'Input 2', color: '#00ff00' });

    // Set preview to input 2
    store.set('preview.inputId', 2);
    store.set('preview.inputIndex', 1);
    store.set('program.inputId', 1);
    store.set('program.inputIndex', 0);

    transitionManager.cut();

    // After cut, preview and program should be swapped
    expect(store.get('program.inputId')).toBe(2);
    expect(store.get('preview.inputId')).toBe(1);
  });

  test('should emit transition events on cut', async () => {
    const handler = jest.fn();
    eventBus.on('transition:end', handler);

    await inputManager.addInput('color', { color: '#ff0000' });
    await inputManager.addInput('color', { color: '#00ff00' });

    store.set('preview.inputId', 2);
    store.set('program.inputId', 1);

    transitionManager.cut();

    expect(handler).toHaveBeenCalledWith(expect.objectContaining({ type: 'cut' }));
  });

  test('should not cut when already animating', async () => {
    await inputManager.addInput('color', { color: '#ff0000' });
    await inputManager.addInput('color', { color: '#00ff00' });

    store.set('preview.inputId', 2);
    store.set('program.inputId', 1);

    // Simulate animation
    transitionManager._animating = true;

    transitionManager.cut();
    // Should not change because already animating
    expect(store.get('program.inputId')).toBe(1);
  });

  test('should set transition type', () => {
    transitionManager.setType('wipe-left');
    expect(store.get('transition.type')).toBe('wipe-left');
  });

  test('should set transition duration', () => {
    transitionManager.setDuration(1000);
    expect(store.get('transition.duration')).toBe(1000);
  });

  test('should clamp duration to valid range', () => {
    transitionManager.setDuration(-100);
    expect(store.get('transition.duration')).toBe(0);

    transitionManager.setDuration(10000);
    expect(store.get('transition.duration')).toBe(5000);
  });

  test('auto with duration 0 should act as cut', async () => {
    const cutHandler = jest.fn();
    eventBus.on('transition:end', cutHandler);

    await inputManager.addInput('color', { color: '#ff0000' });
    await inputManager.addInput('color', { color: '#00ff00' });

    store.set('preview.inputId', 2);
    store.set('program.inputId', 1);

    transitionManager.auto('cut', 0);

    expect(store.get('program.inputId')).toBe(2);
  });

  test('auto with cut type should act as cut', async () => {
    await inputManager.addInput('color', { color: '#ff0000' });
    await inputManager.addInput('color', { color: '#00ff00' });

    store.set('preview.inputId', 2);
    store.set('program.inputId', 1);

    transitionManager.auto('cut');

    expect(store.get('program.inputId')).toBe(2);
  });

  test('should not auto when preview is null', async () => {
    await inputManager.addInput('color', { color: '#ff0000' });

    store.set('preview.inputId', null);
    store.set('program.inputId', 1);

    transitionManager.auto();
    expect(transitionManager.isAnimating()).toBe(false);
  });

  test('should cancel transition', () => {
    transitionManager._animating = true;

    transitionManager.cancel();

    expect(transitionManager.isAnimating()).toBe(false);
    expect(store.get('transition.inProgress')).toBe(false);
    expect(store.get('transition.progress')).toBe(0);
  });

  test('T-bar at 0 should cancel transition', async () => {
    await inputManager.addInput('color', { color: '#ff0000' });
    await inputManager.addInput('color', { color: '#00ff00' });

    store.set('preview.inputId', 2);
    store.set('program.inputId', 1);

    // Start transition via T-bar
    transitionManager.setTBarPosition(0.5);
    expect(transitionManager.isAnimating()).toBe(true);

    // Return to 0
    transitionManager.setTBarPosition(0);
    expect(transitionManager.isAnimating()).toBe(false);
  });

  test('T-bar at 1 should complete transition', async () => {
    await inputManager.addInput('color', { color: '#ff0000' });
    await inputManager.addInput('color', { color: '#00ff00' });

    store.set('preview.inputId', 2);
    store.set('program.inputId', 1);

    transitionManager.setTBarPosition(0.5);
    transitionManager.setTBarPosition(1.0);

    expect(store.get('program.inputId')).toBe(2);
    expect(transitionManager.isAnimating()).toBe(false);
  });

  test('should handle cut with both null preview and program', () => {
    store.set('preview.inputId', null);
    store.set('program.inputId', null);

    // Should not throw
    expect(() => transitionManager.cut()).not.toThrow();
  });
});
