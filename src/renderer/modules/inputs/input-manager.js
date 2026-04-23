/**
 * VStudio - Input Manager
 * Manages all input sources: cameras, videos, images, colors, screens, audio, browsers
 */
class InputManager {
  constructor(store, eventBus) {
    this.store = store;
    this.eventBus = eventBus;
    this.inputs = new Map();
    this.thumbnailCanvases = new Map();
    this._nextId = 1;
  }

  /**
   * Add a new input
   * @param {string} type - Input type from INPUT_TYPES
   * @param {object} config - Input configuration
   * @returns {object} Created input
   */
  async addInput(type, config = {}) {
    const id = this._nextId++;
    const input = {
      id,
      type,
      name: config.name || `${type.charAt(0).toUpperCase() + type.slice(1)} ${id}`,
      state: 'loading',
      config: { ...config },
      volume: 1.0,
      muted: false,
      solo: false,
      afv: false,
      pan: 0,
      buses: { A: false, B: false, C: false },
      position: { x: 0, y: 0 },
      scale: { x: 1, y: 1 },
      rotation: 0,
      crop: { top: 0, right: 0, bottom: 0, left: 0 },
      opacity: 1,
      visible: true,
      loop: config.loop !== undefined ? config.loop : true,
      autoPlay: config.autoPlay !== undefined ? config.autoPlay : true,
      layers: [],
      chromaKey: { enabled: false, color: '#00ff00', similarity: 0.4, smoothness: 0.1 },
      colorCorrection: { brightness: 0, contrast: 0, saturation: 0, hue: 0 },
      mediaElement: null,
      stream: null,
      duration: 0,
      currentTime: 0,
      width: 1920,
      height: 1080,
      thumbnail: null
    };

    try {
      await this._initInput(input);
      input.state = 'ready';
    } catch (err) {
      console.error(`Failed to initialize input ${id}:`, err);
      input.state = 'error';
      input.error = err.message;
    }

    this.inputs.set(id, input);

    // Update store
    const inputs = this.store.get('inputs') || [];
    inputs.push(this._serializeInput(input));
    this.store.set('inputs', inputs);

    this.eventBus.emit('input:added', input);

    // Auto-send first input to preview
    if (this.inputs.size === 1) {
      this.store.set('preview.inputId', id);
      this.store.set('preview.inputIndex', 0);
      this.eventBus.emit('preview:changed', id);
    }

    return input;
  }

  /**
   * Initialize input based on type
   */
  async _initInput(input) {
    switch (input.type) {
      case 'camera':
        await this._initCamera(input);
        break;
      case 'video':
        await this._initVideo(input);
        break;
      case 'image':
        await this._initImage(input);
        break;
      case 'audio':
        await this._initAudio(input);
        break;
      case 'color':
        this._initColor(input);
        break;
      case 'screen':
        await this._initScreen(input);
        break;
      case 'browser':
        this._initBrowser(input);
        break;
      case 'title':
        this._initTitle(input);
        break;
      case 'ndi':
        this._initNDI(input);
        break;
      case 'microphone':
        await this._initMicrophone(input);
        break;
      default:
        this._initColor(input);
    }
  }

  /**
   * Initialize camera input
   */
  async _initCamera(input) {
    const constraints = {
      video: {
        deviceId: input.config.deviceId ? { exact: input.config.deviceId } : undefined,
        width: { ideal: 1920 },
        height: { ideal: 1080 },
        frameRate: { ideal: 30 }
      },
      audio: input.config.audio !== false
    };

    input.stream = await navigator.mediaDevices.getUserMedia(constraints);
    input.mediaElement = document.createElement('video');
    input.mediaElement.srcObject = input.stream;
    input.mediaElement.muted = true;
    input.mediaElement.playsInline = true;
    await input.mediaElement.play();

    const videoTrack = input.stream.getVideoTracks()[0];
    if (videoTrack) {
      const settings = videoTrack.getSettings();
      input.width = settings.width || 1920;
      input.height = settings.height || 1080;
      input.name = input.config.name || videoTrack.label || `Camera ${input.id}`;
    }
    input.state = 'playing';
  }

  /**
   * Initialize video file input
   */
  async _initVideo(input) {
    if (!input.config.filePath && !input.config.url) {
      throw new Error('No video file path or URL provided');
    }

    input.mediaElement = document.createElement('video');
    input.mediaElement.crossOrigin = 'anonymous';
    input.mediaElement.playsInline = true;
    input.mediaElement.loop = input.loop;

    // Handle file paths for Electron - convert Windows path to file:// URL
    let src = input.config.url;
    if (!src && input.config.filePath) {
      // If it's already a blob: or http: URL, use as-is
      if (input.config.objectUrl || input.config.filePath.startsWith('blob:') || input.config.filePath.startsWith('http')) {
        src = input.config.filePath;
      } else {
        const normalizedPath = input.config.filePath.replace(/\\/g, '/');
        src = normalizedPath.startsWith('/') ? `file://${normalizedPath}` : `file:///${normalizedPath}`;
      }
    }
    input.mediaElement.src = src;

    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Video load timed out')), 15000);
      input.mediaElement.onloadedmetadata = () => {
        clearTimeout(timeout);
        input.width = input.mediaElement.videoWidth || 1920;
        input.height = input.mediaElement.videoHeight || 1080;
        input.duration = input.mediaElement.duration * 1000;
        input.name = input.config.name || input.config.filePath?.split(/[\\/]/).pop() || `Video ${input.id}`;
        resolve();
      };
      input.mediaElement.onerror = (e) => {
        clearTimeout(timeout);
        const err = input.mediaElement.error;
        reject(new Error(`Failed to load video: ${err?.message || 'Unknown error'} (code: ${err?.code})`));
      };
    });

    // Time update tracking
    input.mediaElement.ontimeupdate = () => {
      input.currentTime = input.mediaElement.currentTime * 1000;
    };

    if (input.autoPlay) {
      input.mediaElement.muted = true;
      await input.mediaElement.play();
      input.state = 'playing';
    } else {
      input.state = 'paused';
    }
  }

  /**
   * Initialize image input
   */
  async _initImage(input) {
    if (!input.config.filePath && !input.config.url) {
      throw new Error('No image file path or URL provided');
    }

    input.mediaElement = new Image();
    input.mediaElement.crossOrigin = 'anonymous';

    let src = input.config.url;
    if (!src && input.config.filePath) {
      if (input.config.objectUrl || input.config.filePath.startsWith('blob:') || input.config.filePath.startsWith('http')) {
        src = input.config.filePath;
      } else {
        const normalizedPath = input.config.filePath.replace(/\\/g, '/');
        src = normalizedPath.startsWith('/') ? `file://${normalizedPath}` : `file:///${normalizedPath}`;
      }
    }

    await new Promise((resolve, reject) => {
      input.mediaElement.onload = () => {
        input.width = input.mediaElement.naturalWidth;
        input.height = input.mediaElement.naturalHeight;
        input.name = input.config.name || input.config.filePath?.split(/[\\/]/).pop() || `Image ${input.id}`;
        resolve();
      };
      input.mediaElement.onerror = () => reject(new Error('Failed to load image'));
      input.mediaElement.src = src;
    });

    input.state = 'ready';
  }

  /**
   * Initialize audio-only input
   */
  async _initAudio(input) {
    if (!input.config.filePath && !input.config.url) {
      throw new Error('No audio file path or URL provided');
    }

    input.mediaElement = document.createElement('audio');
    input.mediaElement.crossOrigin = 'anonymous';
    input.mediaElement.loop = input.loop;

    let src = input.config.url;
    if (!src && input.config.filePath) {
      if (input.config.objectUrl || input.config.filePath.startsWith('blob:') || input.config.filePath.startsWith('http')) {
        src = input.config.filePath;
      } else {
        const normalizedPath = input.config.filePath.replace(/\\/g, '/');
        src = normalizedPath.startsWith('/') ? `file://${normalizedPath}` : `file:///${normalizedPath}`;
      }
    }
    input.mediaElement.src = src;

    await new Promise((resolve, reject) => {
      input.mediaElement.onloadedmetadata = () => {
        input.duration = input.mediaElement.duration * 1000;
        input.name = input.config.name || input.config.filePath?.split(/[\\/]/).pop() || `Audio ${input.id}`;
        resolve();
      };
      input.mediaElement.onerror = () => reject(new Error('Failed to load audio'));
    });

    input.state = 'ready';
  }

  /**
   * Initialize color/gradient input
   */
  _initColor(input) {
    input.config.color = input.config.color || '#000000';
    input.config.gradientEnd = input.config.gradientEnd || null;
    input.config.gradientType = input.config.gradientType || 'solid';
    input.name = input.config.name || `Color ${input.id}`;
    input.width = 1920;
    input.height = 1080;
    input.state = 'ready';
  }

  /**
   * Initialize screen capture input
   */
  async _initScreen(input) {
    input.stream = await navigator.mediaDevices.getDisplayMedia({
      video: { cursor: 'always' },
      audio: input.config.audio || false
    });

    input.mediaElement = document.createElement('video');
    input.mediaElement.srcObject = input.stream;
    input.mediaElement.muted = true;
    input.mediaElement.playsInline = true;
    await input.mediaElement.play();

    const videoTrack = input.stream.getVideoTracks()[0];
    if (videoTrack) {
      const settings = videoTrack.getSettings();
      input.width = settings.width || 1920;
      input.height = settings.height || 1080;
      input.name = input.config.name || videoTrack.label || `Screen ${input.id}`;

      // Handle stream ending
      videoTrack.onended = () => {
        input.state = 'stopped';
        this.eventBus.emit('input:state-changed', input);
      };
    }
    input.state = 'playing';
  }

  /**
   * Initialize browser source input
   */
  _initBrowser(input) {
    input.config.url = input.config.url || 'about:blank';
    input.config.width = input.config.width || 1920;
    input.config.height = input.config.height || 1080;
    input.width = input.config.width;
    input.height = input.config.height;
    input.name = input.config.name || `Browser ${input.id}`;
    input.state = 'ready';
  }

  /**
   * Initialize title/text input
   */
  _initTitle(input) {
    input.config.text = input.config.text || 'Title Text';
    input.config.fontFamily = input.config.fontFamily || 'Inter';
    input.config.fontSize = input.config.fontSize || 64;
    input.config.fontColor = input.config.fontColor || '#ffffff';
    input.config.bgColor = input.config.bgColor || 'transparent';
    input.config.alignment = input.config.alignment || 'center';
    input.config.animation = input.config.animation || 'none';
    input.width = 1920;
    input.height = 1080;
    input.name = input.config.name || input.config.text.substring(0, 20);
    input.state = 'ready';
  }

  /**
   * Initialize NDI source (simulated)
   */
  _initNDI(input) {
    input.config.sourceName = input.config.sourceName || 'NDI Source';
    input.name = input.config.name || input.config.sourceName;
    input.width = 1920;
    input.height = 1080;
    input.state = 'ready';
  }

  /**
   * Initialize microphone-only input
   */
  async _initMicrophone(input) {
    const constraints = {
      audio: {
        deviceId: input.config.deviceId ? { exact: input.config.deviceId } : undefined,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      },
      video: false
    };

    input.stream = await navigator.mediaDevices.getUserMedia(constraints);
    const audioTrack = input.stream.getAudioTracks()[0];
    input.name = input.config.name || audioTrack?.label || `Microphone ${input.id}`;
    input.width = 1920;
    input.height = 1080;
    input.state = 'playing';
  }

  /**
   * Remove an input
   */
  removeInput(id) {
    const input = this.inputs.get(id);
    if (!input) return;

    // Cleanup media resources
    this._cleanupInput(input);

    this.inputs.delete(id);

    // Update store
    const inputs = (this.store.get('inputs') || []).filter(i => i.id !== id);
    this.store.set('inputs', inputs);

    // Clear preview/program if this input was selected
    if (this.store.get('preview.inputId') === id) {
      this.store.set('preview.inputId', null);
      this.store.set('preview.inputIndex', -1);
    }
    if (this.store.get('program.inputId') === id) {
      this.store.set('program.inputId', null);
      this.store.set('program.inputIndex', -1);
    }

    this.eventBus.emit('input:removed', id);
  }

  /**
   * Cleanup input resources
   */
  _cleanupInput(input) {
    if (input.stream) {
      input.stream.getTracks().forEach(t => t.stop());
      input.stream = null;
    }
    if (input.mediaElement) {
      try {
        if (typeof input.mediaElement.pause === 'function') input.mediaElement.pause();
      } catch (e) { /* pause may not be implemented in test environments */ }
      try {
        if (input.mediaElement.srcObject) input.mediaElement.srcObject = null;
      } catch (e) { /* ignore */ }
      try {
        if (input.mediaElement.src) input.mediaElement.src = '';
      } catch (e) { /* ignore */ }
      input.mediaElement = null;
    }
  }

  /**
   * Get input by ID
   */
  getInput(id) {
    return this.inputs.get(id) || null;
  }

  /**
   * Get all inputs as array
   */
  getAllInputs() {
    return Array.from(this.inputs.values());
  }

  /**
   * Get input count
   */
  getCount() {
    return this.inputs.size;
  }

  /**
   * Update input property
   */
  updateInput(id, updates) {
    const input = this.inputs.get(id);
    if (!input) return;

    Object.assign(input, updates);

    // Deep merge config
    if (updates.config) {
      Object.assign(input.config, updates.config);
    }

    this.eventBus.emit('input:updated', input);
  }

  /**
   * Play/pause toggle for media inputs
   */
  togglePlayback(id) {
    const input = this.inputs.get(id);
    if (!input || !input.mediaElement || !input.mediaElement.play) return;

    if (input.state === 'playing') {
      input.mediaElement.pause();
      input.state = 'paused';
    } else {
      input.mediaElement.play();
      input.state = 'playing';
    }
    this.eventBus.emit('input:state-changed', input);
  }

  /**
   * Seek video input to a specific time
   */
  seekInput(id, timeMs) {
    const input = this.inputs.get(id);
    if (!input || !input.mediaElement || !input.mediaElement.currentTime === undefined) return;
    input.mediaElement.currentTime = timeMs / 1000;
  }

  /**
   * Set volume for an input
   */
  setVolume(id, volume) {
    const input = this.inputs.get(id);
    if (!input) return;
    input.volume = Math.max(0, Math.min(1, volume));
    if (input.mediaElement && input.mediaElement.volume !== undefined) {
      input.mediaElement.volume = input.muted ? 0 : input.volume;
    }
  }

  /**
   * Toggle mute for input
   */
  toggleMute(id) {
    const input = this.inputs.get(id);
    if (!input) return;
    input.muted = !input.muted;
    if (input.mediaElement && input.mediaElement.volume !== undefined) {
      input.mediaElement.volume = input.muted ? 0 : input.volume;
    }
  }

  /**
   * Serialize input for store (without DOM elements)
   */
  _serializeInput(input) {
    return {
      id: input.id,
      type: input.type,
      name: input.name,
      state: input.state,
      config: { ...input.config },
      volume: input.volume,
      muted: input.muted,
      solo: input.solo,
      afv: input.afv,
      pan: input.pan,
      buses: { ...input.buses },
      position: { ...input.position },
      scale: { ...input.scale },
      rotation: input.rotation,
      crop: { ...input.crop },
      opacity: input.opacity,
      visible: input.visible,
      loop: input.loop,
      duration: input.duration,
      width: input.width,
      height: input.height
    };
  }

  /**
   * Destroy all inputs
   */
  destroy() {
    for (const [id, input] of this.inputs) {
      this._cleanupInput(input);
    }
    this.inputs.clear();
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { InputManager };
} else {
  window.VStudio = window.VStudio || {};
  window.VStudio.InputManager = InputManager;
}
