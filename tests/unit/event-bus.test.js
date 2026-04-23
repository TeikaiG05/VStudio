/**
 * Unit Tests - Event Bus
 */
const { EventBus } = require('../../src/renderer/core/event-bus');

describe('EventBus', () => {
  let bus;

  beforeEach(() => {
    bus = new EventBus();
  });

  test('should subscribe and emit events', () => {
    const handler = jest.fn();
    bus.on('test', handler);

    bus.emit('test', 'arg1', 'arg2');

    expect(handler).toHaveBeenCalledWith('arg1', 'arg2');
  });

  test('should support multiple handlers for same event', () => {
    const handler1 = jest.fn();
    const handler2 = jest.fn();

    bus.on('test', handler1);
    bus.on('test', handler2);

    bus.emit('test', 'data');

    expect(handler1).toHaveBeenCalledWith('data');
    expect(handler2).toHaveBeenCalledWith('data');
  });

  test('should unsubscribe via returned function', () => {
    const handler = jest.fn();
    const unsub = bus.on('test', handler);

    bus.emit('test');
    expect(handler).toHaveBeenCalledTimes(1);

    unsub();
    bus.emit('test');
    expect(handler).toHaveBeenCalledTimes(1);
  });

  test('should unsubscribe via off method', () => {
    const handler = jest.fn();
    bus.on('test', handler);

    bus.off('test', handler);
    bus.emit('test');

    expect(handler).not.toHaveBeenCalled();
  });

  test('should remove all handlers when off called without handler', () => {
    const handler1 = jest.fn();
    const handler2 = jest.fn();

    bus.on('test', handler1);
    bus.on('test', handler2);

    bus.off('test');
    bus.emit('test');

    expect(handler1).not.toHaveBeenCalled();
    expect(handler2).not.toHaveBeenCalled();
  });

  test('should support once handler', () => {
    const handler = jest.fn();
    bus.once('test', handler);

    bus.emit('test', 'first');
    bus.emit('test', 'second');

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith('first');
  });

  test('should support wildcard handler', () => {
    const handler = jest.fn();
    bus.on('*', handler);

    bus.emit('event1', 'data1');
    bus.emit('event2', 'data2');

    expect(handler).toHaveBeenCalledTimes(2);
    expect(handler).toHaveBeenCalledWith('event1', 'data1');
    expect(handler).toHaveBeenCalledWith('event2', 'data2');
  });

  test('should not trigger wildcard for wildcard emit', () => {
    const handler = jest.fn();
    bus.on('*', handler);

    bus.emit('*', 'data');

    // Should only be called for the direct '*' handler, not recursively
    expect(handler).toHaveBeenCalledTimes(1);
  });

  test('should report correct listener count', () => {
    expect(bus.listenerCount('test')).toBe(0);

    bus.on('test', jest.fn());
    expect(bus.listenerCount('test')).toBe(1);

    bus.once('test', jest.fn());
    expect(bus.listenerCount('test')).toBe(2);
  });

  test('should clear all handlers', () => {
    bus.on('event1', jest.fn());
    bus.on('event2', jest.fn());
    bus.once('event3', jest.fn());

    bus.clear();

    expect(bus.listenerCount('event1')).toBe(0);
    expect(bus.listenerCount('event2')).toBe(0);
    expect(bus.listenerCount('event3')).toBe(0);
  });

  test('should not throw when emitting with no listeners', () => {
    expect(() => bus.emit('nonexistent', 'data')).not.toThrow();
  });

  test('should handle errors in handlers gracefully', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    bus.on('test', () => { throw new Error('handler error'); });
    bus.on('test', jest.fn()); // Second handler should still run

    expect(() => bus.emit('test')).not.toThrow();

    consoleSpy.mockRestore();
  });
});
