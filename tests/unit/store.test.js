/**
 * Unit Tests - Store
 */
const { Store } = require('../../src/renderer/core/store');

describe('Store', () => {
  let store;

  beforeEach(() => {
    store = new Store();
  });

  test('should initialize with default state', () => {
    expect(store.get('app.language')).toBe('en');
    expect(store.get('app.resolution.width')).toBe(1920);
    expect(store.get('app.resolution.height')).toBe(1080);
    expect(store.get('inputs')).toEqual([]);
    expect(store.get('preview.inputId')).toBeNull();
    expect(store.get('program.inputId')).toBeNull();
  });

  test('should get nested values', () => {
    expect(store.get('audio.master.volume')).toBe(1.0);
    expect(store.get('audio.master.muted')).toBe(false);
    expect(store.get('transition.type')).toBe('fade');
    expect(store.get('transition.duration')).toBe(500);
  });

  test('should return undefined for non-existent paths', () => {
    expect(store.get('nonexistent')).toBeUndefined();
    expect(store.get('app.nonexistent.deep')).toBeUndefined();
  });

  test('should set values at nested paths', () => {
    store.set('app.language', 'vi');
    expect(store.get('app.language')).toBe('vi');

    store.set('preview.inputId', 5);
    expect(store.get('preview.inputId')).toBe(5);
  });

  test('should create intermediate objects when setting deep paths', () => {
    store.set('custom.deep.value', 42);
    expect(store.get('custom.deep.value')).toBe(42);
  });

  test('should notify listeners on change', () => {
    const callback = jest.fn();
    store.on('app.language', callback);

    store.set('app.language', 'vi');

    expect(callback).toHaveBeenCalledWith('vi', 'en', 'app.language');
  });

  test('should support wildcard listener', () => {
    const callback = jest.fn();
    store.on('*', callback);

    store.set('app.language', 'vi');

    expect(callback).toHaveBeenCalled();
    expect(callback.mock.calls[0][0]).toEqual(
      expect.objectContaining({ path: 'app.language', value: 'vi' })
    );
  });

  test('should unsubscribe correctly', () => {
    const callback = jest.fn();
    const unsub = store.on('app.language', callback);

    store.set('app.language', 'vi');
    expect(callback).toHaveBeenCalledTimes(1);

    unsub();
    store.set('app.language', 'en');
    expect(callback).toHaveBeenCalledTimes(1);
  });

  test('should support once listener', () => {
    const callback = jest.fn();
    store.once('app.language', callback);

    store.set('app.language', 'vi');
    store.set('app.language', 'en');

    expect(callback).toHaveBeenCalledTimes(1);
  });

  test('should update multiple values', () => {
    store.update({
      'app.language': 'vi',
      'preview.inputId': 3,
      'transition.type': 'wipe'
    });

    expect(store.get('app.language')).toBe('vi');
    expect(store.get('preview.inputId')).toBe(3);
    expect(store.get('transition.type')).toBe('wipe');
  });

  test('should export state as JSON', () => {
    const exported = store.export();
    expect(exported).toHaveProperty('app');
    expect(exported).toHaveProperty('inputs');
    expect(exported).toHaveProperty('audio');
    expect(exported.app.language).toBe('en');
  });

  test('should import state from JSON', () => {
    const data = store.export();
    data.app.language = 'vi';
    data.preview.inputId = 10;

    store.import(data);

    expect(store.get('app.language')).toBe('vi');
    expect(store.get('preview.inputId')).toBe(10);
  });

  test('should track history', () => {
    store.set('app.language', 'vi');
    store.set('app.language', 'en');

    const history = store.getHistory();
    expect(history.length).toBeGreaterThanOrEqual(2);
  });

  test('should reset state', () => {
    store.set('app.language', 'vi');
    store.set('preview.inputId', 5);

    store.reset();

    expect(store.get('app.language')).toBe('en');
    expect(store.get('preview.inputId')).toBeNull();
  });

  test('should handle overlays state correctly', () => {
    const channels = store.get('overlays.channels');
    expect(channels).toHaveLength(4);
    expect(channels[0].active).toBe(false);
    expect(channels[0].inputId).toBeNull();

    channels[0].active = true;
    channels[0].inputId = 1;
    store.set('overlays.channels', channels);

    const updated = store.get('overlays.channels');
    expect(updated[0].active).toBe(true);
    expect(updated[0].inputId).toBe(1);
  });

  test('should handle transition buttons state', () => {
    const buttons = store.get('transition.buttons');
    expect(buttons).toHaveLength(4);
    expect(buttons[0].type).toBe('fade');
    expect(buttons[1].type).toBe('cut');
  });

  test('should handle streaming destinations', () => {
    const dests = store.get('streaming.destinations');
    expect(dests).toHaveLength(5);
    dests.forEach(d => {
      expect(d.active).toBe(false);
      expect(d.service).toBe('Custom');
    });
  });
});
