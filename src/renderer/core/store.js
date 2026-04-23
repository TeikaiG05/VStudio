/**
 * VStudio - Centralized State Store
 * EventEmitter-based reactive state management
 */
class Store {
  constructor() {
    this._state = {
      // Application state
      app: {
        language: 'en',
        theme: 'dark',
        fps: 60,
        resolution: { width: 1920, height: 1080 },
        cpuUsage: 0,
        gpuUsage: 0
      },

      // Inputs
      inputs: [],
      nextInputId: 1,

      // Preview/Program
      preview: {
        inputId: null,
        inputIndex: -1
      },
      program: {
        inputId: null,
        inputIndex: -1
      },

      // Transition
      transition: {
        type: 'fade',
        duration: 500,
        inProgress: false,
        progress: 0,
        buttons: [
          { type: 'fade', duration: 500 },
          { type: 'cut', duration: 0 },
          { type: 'wipe', duration: 700 },
          { type: 'slide', duration: 600 }
        ]
      },

      // Audio
      audio: {
        master: { volume: 1.0, muted: false, meters: { left: -60, right: -60 } },
        headphones: { volume: 1.0, source: 'master' },
        buses: {
          A: { volume: 1.0, muted: false, meters: { left: -60, right: -60 } },
          B: { volume: 1.0, muted: false, meters: { left: -60, right: -60 } },
          C: { volume: 1.0, muted: false, meters: { left: -60, right: -60 } }
        },
        scrollWheelDisabled: false
      },

      // Overlays (4 channels + 4 stingers)
      overlays: {
        channels: [
          { id: 1, active: false, inputId: null },
          { id: 2, active: false, inputId: null },
          { id: 3, active: false, inputId: null },
          { id: 4, active: false, inputId: null }
        ],
        stingers: [
          { id: 1, inputId: null, triggerPoint: 500 },
          { id: 2, inputId: null, triggerPoint: 500 },
          { id: 3, inputId: null, triggerPoint: 500 },
          { id: 4, inputId: null, triggerPoint: 500 }
        ]
      },

      // Recording
      recording: {
        active: false,
        paused: false,
        startTime: null,
        duration: 0,
        outputPath: '',
        config: {
          format: 'mp4',
          codec: 'h264',
          quality: 23,
          preset: 'medium',
          audioBitrate: '192k',
          fps: 60,
          width: 1920,
          height: 1080
        }
      },

      // Streaming (up to 5)
      streaming: {
        destinations: [
          { active: false, service: 'Custom', url: '', streamKey: '', config: {} },
          { active: false, service: 'Custom', url: '', streamKey: '', config: {} },
          { active: false, service: 'Custom', url: '', streamKey: '', config: {} },
          { active: false, service: 'Custom', url: '', streamKey: '', config: {} },
          { active: false, service: 'Custom', url: '', streamKey: '', config: {} }
        ],
        activeCount: 0
      },

      // MultiView
      multiview: {
        layout: '2x2',
        cells: [],
        multiview2: {
          enabled: false,
          layout: '2x2',
          cells: []
        }
      },

      // UI state
      ui: {
        audioMixerVisible: true,
        multiviewVisible: false,
        settingsVisible: false,
        inputSettingsVisible: false,
        inputSettingsId: null,
        activePanel: 'main'
      }
    };

    this._listeners = new Map();
    this._history = [];
    this._maxHistory = 50;
  }

  /**
   * Get entire state or a nested path
   * @param {string} [path] - Dot-separated path (e.g., 'audio.master.volume')
   */
  get(path) {
    if (!path) return this._state;

    const keys = path.split('.');
    let value = this._state;
    for (const key of keys) {
      if (value === undefined || value === null) return undefined;
      value = value[key];
    }
    return value;
  }

  /**
   * Set a value at a nested path
   * @param {string} path - Dot-separated path
   * @param {*} value - Value to set
   */
  set(path, value) {
    const keys = path.split('.');
    let target = this._state;

    // Save to history
    this._history.push({ path, oldValue: this.get(path), timestamp: Date.now() });
    if (this._history.length > this._maxHistory) this._history.shift();

    // Navigate to parent
    for (let i = 0; i < keys.length - 1; i++) {
      if (target[keys[i]] === undefined) {
        target[keys[i]] = {};
      }
      target = target[keys[i]];
    }

    // Set value
    const lastKey = keys[keys.length - 1];
    const oldValue = target[lastKey];
    target[lastKey] = value;

    // Emit change events
    this._emit(path, value, oldValue);

    // Also emit parent path changes
    const parts = keys.slice();
    while (parts.length > 1) {
      parts.pop();
      const parentPath = parts.join('.');
      this._emit(parentPath, this.get(parentPath));
    }

    // Global change event
    this._emit('*', { path, value, oldValue });
  }

  /**
   * Update multiple values at once
   * @param {object} updates - Object of path:value pairs
   */
  update(updates) {
    for (const [path, value] of Object.entries(updates)) {
      this.set(path, value);
    }
  }

  /**
   * Subscribe to changes on a path
   * @param {string} path - Path to watch (use '*' for all changes)
   * @param {Function} callback - Callback function
   * @returns {Function} Unsubscribe function
   */
  on(path, callback) {
    if (!this._listeners.has(path)) {
      this._listeners.set(path, new Set());
    }
    this._listeners.get(path).add(callback);

    return () => {
      const listeners = this._listeners.get(path);
      if (listeners) {
        listeners.delete(callback);
        if (listeners.size === 0) this._listeners.delete(path);
      }
    };
  }

  /**
   * Subscribe once to a path change
   */
  once(path, callback) {
    const unsub = this.on(path, (...args) => {
      unsub();
      callback(...args);
    });
    return unsub;
  }

  /**
   * Emit change event
   */
  _emit(path, value, oldValue) {
    const listeners = this._listeners.get(path);
    if (listeners) {
      for (const cb of listeners) {
        try {
          cb(value, oldValue, path);
        } catch (err) {
          console.error(`Store listener error on '${path}':`, err);
        }
      }
    }
  }

  /**
   * Get change history
   */
  getHistory() {
    return [...this._history];
  }

  /**
   * Reset state to defaults
   */
  reset() {
    const defaultStore = new Store();
    this._state = defaultStore._state;
    this._emit('*', { path: '*', value: this._state });
  }

  /**
   * Export state as JSON
   */
  export() {
    return JSON.parse(JSON.stringify(this._state));
  }

  /**
   * Import state from JSON
   */
  import(data) {
    this._state = JSON.parse(JSON.stringify(data));
    this._emit('*', { path: '*', value: this._state });
  }
}

// Singleton export
const store = new Store();

// Make available globally or as module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Store, store };
} else {
  window.VStudio = window.VStudio || {};
  window.VStudio.store = store;
  window.VStudio.Store = Store;
}
