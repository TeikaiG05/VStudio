/**
 * VStudio - Keyboard Shortcut Manager
 */
class ShortcutManager {
  constructor(store, eventBus) {
    this.store = store;
    this.eventBus = eventBus;
    this.shortcuts = new Map();
    this._enabled = true;
    this._handler = this._handleKeyDown.bind(this);
  }

  /**
   * Initialize shortcuts and start listening
   */
  init(actions) {
    this.actions = actions;
    document.addEventListener('keydown', this._handler);

    // Register default shortcuts
    this._registerDefaults();
  }

  /**
   * Register default shortcut bindings
   */
  _registerDefaults() {
    // Number keys 1-9 for input selection (preview)
    for (let i = 1; i <= 9; i++) {
      this.register(`Digit${i}`, `input${i}`, {
        description: `Select Input ${i} to Preview`
      });
    }

    // Transition shortcuts
    this.register('Enter', 'cut', { description: 'Cut Transition' });
    this.register('Space', 'auto', { description: 'Auto Transition' });

    // Ctrl+number to send to program
    for (let i = 1; i <= 9; i++) {
      this.register(`Ctrl+Digit${i}`, `program${i}`, {
        description: `Send Input ${i} to Program`
      });
    }

    // Overlay shortcuts
    this.register('Ctrl+F5', 'overlay1', { description: 'Toggle Overlay 1' });
    this.register('Ctrl+F6', 'overlay2', { description: 'Toggle Overlay 2' });
    this.register('Ctrl+F7', 'overlay3', { description: 'Toggle Overlay 3' });
    this.register('Ctrl+F8', 'overlay4', { description: 'Toggle Overlay 4' });

    // Recording/Streaming
    this.register('Ctrl+F9', 'record', { description: 'Start/Stop Recording' });
    this.register('Ctrl+F10', 'stream', { description: 'Start/Stop Streaming' });

    // Fullscreen
    this.register('F11', 'fullscreen', { description: 'Toggle Fullscreen' });

    // Transition type shortcuts
    this.register('F1', 'trans_fade', { description: 'Set Transition: Fade' });
    this.register('F2', 'trans_wipe', { description: 'Set Transition: Wipe' });
    this.register('F3', 'trans_slide', { description: 'Set Transition: Slide' });
    this.register('F4', 'trans_zoom', { description: 'Set Transition: Zoom' });

    // FTB
    this.register('Ctrl+F4', 'ftb', { description: 'Fade to Black' });
  }

  /**
   * Register a keyboard shortcut
   */
  register(keyCombo, action, options = {}) {
    this.shortcuts.set(keyCombo, {
      action,
      description: options.description || action,
      enabled: options.enabled !== false
    });
  }

  /**
   * Unregister a shortcut
   */
  unregister(keyCombo) {
    this.shortcuts.delete(keyCombo);
  }

  /**
   * Handle keydown events
   */
  _handleKeyDown(e) {
    if (!this._enabled) return;

    // Ignore when typing in input fields
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
      return;
    }

    // Build key combo string
    const parts = [];
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.shiftKey) parts.push('Shift');
    if (e.altKey) parts.push('Alt');
    parts.push(e.code);
    const combo = parts.join('+');

    // Also check without modifiers for simple keys
    const simpleCombo = e.code;

    // Try combo first, then simple key
    let shortcut = this.shortcuts.get(combo) || this.shortcuts.get(simpleCombo);

    if (shortcut && shortcut.enabled) {
      e.preventDefault();
      e.stopPropagation();
      this._executeAction(shortcut.action);
    }
  }

  /**
   * Execute shortcut action
   */
  _executeAction(action) {
    if (this.actions && typeof this.actions[action] === 'function') {
      this.actions[action]();
    } else {
      this.eventBus.emit('shortcut:action', action);
    }
  }

  /**
   * Enable/disable shortcuts
   */
  setEnabled(enabled) {
    this._enabled = enabled;
  }

  /**
   * Get all registered shortcuts
   */
  getAll() {
    const result = {};
    for (const [combo, data] of this.shortcuts) {
      result[combo] = data;
    }
    return result;
  }

  /**
   * Destroy
   */
  destroy() {
    document.removeEventListener('keydown', this._handler);
    this.shortcuts.clear();
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ShortcutManager };
} else {
  window.VStudio = window.VStudio || {};
  window.VStudio.ShortcutManager = ShortcutManager;
}
