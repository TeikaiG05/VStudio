/**
 * Unit Tests - Compositor
 */
const { Compositor } = require('../../src/renderer/modules/compositor/compositor');
const { InputManager } = require('../../src/renderer/modules/inputs/input-manager');
const { Store } = require('../../src/renderer/core/store');
const { EventBus } = require('../../src/renderer/core/event-bus');

describe('Compositor', () => {
  let compositor;
  let inputManager;
  let store;
  let eventBus;
  let previewCanvas;
  let programCanvas;

  beforeEach(() => {
    store = new Store();
    eventBus = new EventBus();
    inputManager = new InputManager(store, eventBus);
    compositor = new Compositor(store, eventBus, inputManager);

    // Create mock canvases
    previewCanvas = document.createElement('canvas');
    programCanvas = document.createElement('canvas');
  });

  afterEach(() => {
    compositor.destroy();
    inputManager.destroy();
  });

  test('should initialize with default resolution', () => {
    expect(compositor.width).toBe(1920);
    expect(compositor.height).toBe(1080);
  });

  test('should initialize with canvas elements', () => {
    compositor.init(previewCanvas, programCanvas);

    expect(compositor.previewCanvas).toBe(previewCanvas);
    expect(compositor.programCanvas).toBe(programCanvas);
    expect(previewCanvas.width).toBe(1920);
    expect(previewCanvas.height).toBe(1080);
  });

  test('should change resolution', () => {
    compositor.init(previewCanvas, programCanvas);
    compositor.setResolution(1280, 720);

    expect(compositor.width).toBe(1280);
    expect(compositor.height).toBe(720);
    expect(previewCanvas.width).toBe(1280);
    expect(programCanvas.width).toBe(1280);
  });

  test('should emit resize event on resolution change', () => {
    const handler = jest.fn();
    eventBus.on('compositor:resize', handler);

    compositor.init(previewCanvas, programCanvas);
    compositor.setResolution(1280, 720);

    expect(handler).toHaveBeenCalledWith({ width: 1280, height: 720 });
  });

  test('should start and stop rendering', () => {
    compositor.init(previewCanvas, programCanvas);

    compositor.start();
    expect(compositor._running).toBe(true);

    compositor.stop();
    expect(compositor._running).toBe(false);
  });

  test('should not start twice', () => {
    compositor.init(previewCanvas, programCanvas);

    compositor.start();
    const firstState = compositor._running;
    compositor.start(); // Should not throw

    expect(firstState).toBe(true);
    compositor.stop();
  });

  test('should set transition state', () => {
    compositor.setTransition('fade', 1, 2, 0.5);

    expect(compositor.transitionActive).toBe(true);
    expect(compositor.transitionType).toBe('fade');
    expect(compositor.transitionFromId).toBe(1);
    expect(compositor.transitionToId).toBe(2);
    expect(compositor.transitionProgress).toBe(0.5);
  });

  test('should end transition', () => {
    compositor.setTransition('fade', 1, 2, 0.5);
    compositor.endTransition();

    expect(compositor.transitionActive).toBe(false);
    expect(compositor.transitionProgress).toBe(0);
    expect(compositor.transitionFromId).toBeNull();
    expect(compositor.transitionToId).toBeNull();
  });

  test('should render thumbnail to canvas', async () => {
    await inputManager.addInput('color', { color: '#ff0000' });
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 320;
    thumbCanvas.height = 180;

    // Should not throw
    expect(() => compositor.renderThumbnail(1, thumbCanvas)).not.toThrow();
  });

  test('should handle renderThumbnail with invalid input', () => {
    const thumbCanvas = document.createElement('canvas');
    expect(() => compositor.renderThumbnail(999, thumbCanvas)).not.toThrow();
  });

  test('should handle renderThumbnail with null canvas', async () => {
    await inputManager.addInput('color', { color: '#ff0000' });
    expect(() => compositor.renderThumbnail(1, null)).not.toThrow();
  });

  test('should get output stream', () => {
    compositor.init(previewCanvas, programCanvas);
    const stream = compositor.getOutputStream(30);

    expect(stream).toBeDefined();
  });

  test('should report FPS', () => {
    expect(compositor.getFps()).toBe(0);
  });

  test('should destroy cleanly', () => {
    compositor.init(previewCanvas, programCanvas);
    compositor.start();
    compositor.destroy();

    expect(compositor._running).toBe(false);
    expect(compositor.previewCanvas).toBeNull();
    expect(compositor.programCanvas).toBeNull();
  });
});
