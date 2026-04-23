/**
 * VStudio - Application Event Bus
 * Centralized event system for cross-module communication
 */
class EventBus {
  constructor() {
    this._handlers = new Map();
    this._onceHandlers = new Map();
  }

  /**
   * Subscribe to an event
   * @param {string} event - Event name
   * @param {Function} handler - Event handler
   * @returns {Function} Unsubscribe function
   */
  on(event, handler) {
    if (!this._handlers.has(event)) {
      this._handlers.set(event, new Set());
    }
    this._handlers.get(event).add(handler);

    return () => this.off(event, handler);
  }

  /**
   * Subscribe once to an event
   */
  once(event, handler) {
    if (!this._onceHandlers.has(event)) {
      this._onceHandlers.set(event, new Set());
    }
    this._onceHandlers.get(event).add(handler);

    return () => {
      const handlers = this._onceHandlers.get(event);
      if (handlers) handlers.delete(handler);
    };
  }

  /**
   * Unsubscribe from an event
   */
  off(event, handler) {
    if (handler) {
      const handlers = this._handlers.get(event);
      if (handlers) {
        handlers.delete(handler);
        if (handlers.size === 0) this._handlers.delete(event);
      }
    } else {
      this._handlers.delete(event);
      this._onceHandlers.delete(event);
    }
  }

  /**
   * Emit an event
   * @param {string} event - Event name
   * @param {...*} args - Event arguments
   */
  emit(event, ...args) {
    // Regular handlers
    const handlers = this._handlers.get(event);
    if (handlers) {
      for (const handler of handlers) {
        try {
          handler(...args);
        } catch (err) {
          console.error(`EventBus error on '${event}':`, err);
        }
      }
    }

    // Once handlers
    const onceHandlers = this._onceHandlers.get(event);
    if (onceHandlers) {
      for (const handler of onceHandlers) {
        try {
          handler(...args);
        } catch (err) {
          console.error(`EventBus once error on '${event}':`, err);
        }
      }
      this._onceHandlers.delete(event);
    }

    // Wildcard handlers
    const wildcardHandlers = this._handlers.get('*');
    if (wildcardHandlers && event !== '*') {
      for (const handler of wildcardHandlers) {
        try {
          handler(event, ...args);
        } catch (err) {
          console.error(`EventBus wildcard error:`, err);
        }
      }
    }
  }

  /**
   * Remove all handlers
   */
  clear() {
    this._handlers.clear();
    this._onceHandlers.clear();
  }

  /**
   * Get handler count for an event
   */
  listenerCount(event) {
    const regular = this._handlers.get(event)?.size || 0;
    const once = this._onceHandlers.get(event)?.size || 0;
    return regular + once;
  }
}

// Singleton
const eventBus = new EventBus();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { EventBus, eventBus };
} else {
  window.VStudio = window.VStudio || {};
  window.VStudio.eventBus = eventBus;
  window.VStudio.EventBus = EventBus;
}
