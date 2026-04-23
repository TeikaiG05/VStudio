/**
 * Unit Tests - Input Manager
 */
const { InputManager } = require('../../src/renderer/modules/inputs/input-manager');
const { Store } = require('../../src/renderer/core/store');
const { EventBus } = require('../../src/renderer/core/event-bus');

describe('InputManager', () => {
  let inputManager;
  let store;
  let eventBus;

  beforeEach(() => {
    store = new Store();
    eventBus = new EventBus();
    inputManager = new InputManager(store, eventBus);
  });

  afterEach(() => {
    inputManager.destroy();
  });

  test('should start with no inputs', () => {
    expect(inputManager.getCount()).toBe(0);
    expect(inputManager.getAllInputs()).toEqual([]);
  });

  test('should add a color input', async () => {
    const input = await inputManager.addInput('color', { name: 'Test Color', color: '#ff0000' });

    expect(input).toBeDefined();
    expect(input.id).toBe(1);
    expect(input.type).toBe('color');
    expect(input.name).toBe('Test Color');
    expect(input.config.color).toBe('#ff0000');
    expect(input.state).toBe('ready');
    expect(inputManager.getCount()).toBe(1);
  });

  test('should auto-increment IDs', async () => {
    const input1 = await inputManager.addInput('color', { color: '#ff0000' });
    const input2 = await inputManager.addInput('color', { color: '#00ff00' });
    const input3 = await inputManager.addInput('color', { color: '#0000ff' });

    expect(input1.id).toBe(1);
    expect(input2.id).toBe(2);
    expect(input3.id).toBe(3);
  });

  test('should get input by ID', async () => {
    const created = await inputManager.addInput('color', { name: 'My Color', color: '#000' });
    const fetched = inputManager.getInput(created.id);

    expect(fetched).toBe(created);
    expect(fetched.name).toBe('My Color');
  });

  test('should return null for non-existent input', () => {
    expect(inputManager.getInput(999)).toBeNull();
  });

  test('should remove an input', async () => {
    const input = await inputManager.addInput('color', { color: '#000' });
    expect(inputManager.getCount()).toBe(1);

    inputManager.removeInput(input.id);
    expect(inputManager.getCount()).toBe(0);
    expect(inputManager.getInput(input.id)).toBeNull();
  });

  test('should emit input:added event', async () => {
    const handler = jest.fn();
    eventBus.on('input:added', handler);

    await inputManager.addInput('color', { color: '#000' });

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0]).toHaveProperty('type', 'color');
  });

  test('should emit input:removed event', async () => {
    const handler = jest.fn();
    eventBus.on('input:removed', handler);

    const input = await inputManager.addInput('color', { color: '#000' });
    inputManager.removeInput(input.id);

    expect(handler).toHaveBeenCalledWith(input.id);
  });

  test('should auto-send first input to preview', async () => {
    await inputManager.addInput('color', { color: '#000' });

    expect(store.get('preview.inputId')).toBe(1);
    expect(store.get('preview.inputIndex')).toBe(0);
  });

  test('should update input properties', async () => {
    const input = await inputManager.addInput('color', { name: 'Original', color: '#000' });
    inputManager.updateInput(input.id, { name: 'Updated' });

    const updated = inputManager.getInput(input.id);
    expect(updated.name).toBe('Updated');
  });

  test('should set volume', async () => {
    const input = await inputManager.addInput('color', { color: '#000' });
    inputManager.setVolume(input.id, 0.5);

    expect(inputManager.getInput(input.id).volume).toBe(0.5);
  });

  test('should clamp volume between 0 and 1', async () => {
    const input = await inputManager.addInput('color', { color: '#000' });

    inputManager.setVolume(input.id, -0.5);
    expect(inputManager.getInput(input.id).volume).toBe(0);

    inputManager.setVolume(input.id, 1.5);
    expect(inputManager.getInput(input.id).volume).toBe(1);
  });

  test('should toggle mute', async () => {
    const input = await inputManager.addInput('color', { color: '#000' });

    expect(input.muted).toBe(false);
    inputManager.toggleMute(input.id);
    expect(inputManager.getInput(input.id).muted).toBe(true);
    inputManager.toggleMute(input.id);
    expect(inputManager.getInput(input.id).muted).toBe(false);
  });

  test('should update store when adding inputs', async () => {
    await inputManager.addInput('color', { name: 'C1', color: '#000' });
    await inputManager.addInput('color', { name: 'C2', color: '#fff' });

    const storeInputs = store.get('inputs');
    expect(storeInputs).toHaveLength(2);
    expect(storeInputs[0].name).toBe('C1');
    expect(storeInputs[1].name).toBe('C2');
  });

  test('should update store when removing inputs', async () => {
    const input = await inputManager.addInput('color', { color: '#000' });
    await inputManager.addInput('color', { color: '#fff' });

    inputManager.removeInput(input.id);

    const storeInputs = store.get('inputs');
    expect(storeInputs).toHaveLength(1);
  });

  test('should clear preview when removing preview input', async () => {
    const input = await inputManager.addInput('color', { color: '#000' });
    expect(store.get('preview.inputId')).toBe(input.id);

    inputManager.removeInput(input.id);
    expect(store.get('preview.inputId')).toBeNull();
  });

  test('should initialize color input with gradient', async () => {
    const input = await inputManager.addInput('color', {
      name: 'Gradient',
      color: '#ff0000',
      gradientEnd: '#0000ff',
      gradientType: 'linear'
    });

    expect(input.config.color).toBe('#ff0000');
    expect(input.config.gradientEnd).toBe('#0000ff');
    expect(input.config.gradientType).toBe('linear');
  });

  test('should initialize title input with text config', async () => {
    const input = await inputManager.addInput('title', {
      text: 'Hello World',
      fontSize: 48,
      fontColor: '#ff0000'
    });

    expect(input.type).toBe('title');
    expect(input.config.text).toBe('Hello World');
    expect(input.config.fontSize).toBe(48);
    expect(input.config.fontColor).toBe('#ff0000');
    expect(input.width).toBe(1920);
    expect(input.height).toBe(1080);
  });

  test('should initialize browser input', async () => {
    const input = await inputManager.addInput('browser', {
      url: 'https://example.com',
      width: 1280,
      height: 720
    });

    expect(input.type).toBe('browser');
    expect(input.config.url).toBe('https://example.com');
    expect(input.width).toBe(1280);
    expect(input.height).toBe(720);
  });

  test('should handle camera input initialization', async () => {
    const input = await inputManager.addInput('camera', {});
    expect(input.type).toBe('camera');
    // In jsdom, play() is mocked - state may be 'playing' or 'ready'
    expect(['playing', 'ready']).toContain(input.state);
    expect(input.stream).toBeDefined();
    expect(input.mediaElement).toBeDefined();
  });

  test('should handle screen capture input', async () => {
    const input = await inputManager.addInput('screen', {});
    expect(input.type).toBe('screen');
    // In jsdom, play() is mocked - state may be 'playing' or 'ready'
    expect(['playing', 'ready']).toContain(input.state);
    expect(input.stream).toBeDefined();
  });

  test('should destroy all inputs', async () => {
    await inputManager.addInput('color', { color: '#000' });
    await inputManager.addInput('color', { color: '#fff' });
    await inputManager.addInput('camera', {});

    expect(inputManager.getCount()).toBe(3);

    inputManager.destroy();
    expect(inputManager.getCount()).toBe(0);
  });

  test('should handle NDI input', async () => {
    const input = await inputManager.addInput('ndi', { sourceName: 'Test NDI' });
    expect(input.type).toBe('ndi');
    expect(input.name).toBe('Test NDI');
    expect(input.state).toBe('ready');
  });

  test('should serialize input without DOM elements', async () => {
    const input = await inputManager.addInput('camera', {});
    const serialized = inputManager._serializeInput(input);

    expect(serialized).not.toHaveProperty('mediaElement');
    expect(serialized).not.toHaveProperty('stream');
    expect(serialized).toHaveProperty('id');
    expect(serialized).toHaveProperty('type');
    expect(serialized).toHaveProperty('name');
    expect(serialized).toHaveProperty('volume');
  });
});
