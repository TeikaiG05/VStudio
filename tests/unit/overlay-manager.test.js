/**
 * Unit Tests - Overlay Manager
 */
const { OverlayManager } = require('../../src/renderer/modules/overlays/overlay-manager');
const { Store } = require('../../src/renderer/core/store');
const { EventBus } = require('../../src/renderer/core/event-bus');

describe('OverlayManager', () => {
  let overlayManager;
  let store;
  let eventBus;

  beforeEach(() => {
    store = new Store();
    eventBus = new EventBus();
    overlayManager = new OverlayManager(store, eventBus);
  });

  test('should start with 4 inactive overlay channels', () => {
    const channels = store.get('overlays.channels');
    expect(channels).toHaveLength(4);
    channels.forEach(ch => {
      expect(ch.active).toBe(false);
      expect(ch.inputId).toBeNull();
    });
  });

  test('should toggle overlay on/off', () => {
    overlayManager.toggleOverlay(0);
    expect(store.get('overlays.channels')[0].active).toBe(true);

    overlayManager.toggleOverlay(0);
    expect(store.get('overlays.channels')[0].active).toBe(false);
  });

  test('should emit events on toggle', () => {
    const onHandler = jest.fn();
    const offHandler = jest.fn();
    eventBus.on('overlay:on', onHandler);
    eventBus.on('overlay:off', offHandler);

    overlayManager.toggleOverlay(0);
    expect(onHandler).toHaveBeenCalled();

    overlayManager.toggleOverlay(0);
    expect(offHandler).toHaveBeenCalled();
  });

  test('should set overlay input', () => {
    overlayManager.setOverlayInput(1, 5);
    expect(store.get('overlays.channels')[1].inputId).toBe(5);
  });

  test('should emit overlay:changed on input set', () => {
    const handler = jest.fn();
    eventBus.on('overlay:changed', handler);

    overlayManager.setOverlayInput(2, 10);
    expect(handler).toHaveBeenCalledWith({ channel: 2, inputId: 10 });
  });

  test('should turn overlay on explicitly', () => {
    overlayManager.overlayOn(0);
    expect(store.get('overlays.channels')[0].active).toBe(true);
  });

  test('should turn overlay off explicitly', () => {
    overlayManager.overlayOn(0);
    overlayManager.overlayOff(0);
    expect(store.get('overlays.channels')[0].active).toBe(false);
  });

  test('should get channel status', () => {
    overlayManager.setOverlayInput(0, 3);
    overlayManager.overlayOn(0);

    const status = overlayManager.getChannelStatus(0);
    expect(status.active).toBe(true);
    expect(status.inputId).toBe(3);
  });

  test('should return null for invalid channel index', () => {
    expect(overlayManager.getChannelStatus(10)).toBeNull();
  });

  test('should handle invalid toggle index gracefully', () => {
    expect(() => overlayManager.toggleOverlay(10)).not.toThrow();
    expect(() => overlayManager.toggleOverlay(-1)).not.toThrow();
  });

  test('should turn all overlays off', () => {
    overlayManager.overlayOn(0);
    overlayManager.overlayOn(1);
    overlayManager.overlayOn(2);
    overlayManager.overlayOn(3);

    overlayManager.allOff();

    const channels = store.get('overlays.channels');
    channels.forEach(ch => {
      expect(ch.active).toBe(false);
    });
  });

  test('should handle stingers', () => {
    const stingers = store.get('overlays.stingers');
    expect(stingers).toHaveLength(4);

    overlayManager.setStingerInput(0, 5);
    expect(store.get('overlays.stingers')[0].inputId).toBe(5);

    overlayManager.setStingerTriggerPoint(0, 750);
    expect(store.get('overlays.stingers')[0].triggerPoint).toBe(750);
  });

  test('should handle invalid stinger index', () => {
    expect(() => overlayManager.setStingerInput(10, 5)).not.toThrow();
    expect(() => overlayManager.setStingerTriggerPoint(10, 500)).not.toThrow();
  });
});
