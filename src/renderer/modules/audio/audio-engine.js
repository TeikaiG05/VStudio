/**
 * VStudio - Audio Engine
 * Web Audio API based real-time audio mixing with metering and bus routing
 */
class AudioEngine {
  constructor(store, eventBus) {
    this.store = store;
    this.eventBus = eventBus;
    this.audioContext = null;
    this.channels = new Map();
    this.masterGain = null;
    this.masterAnalyser = null;
    this.buses = {};
    this._meterInterval = null;
    this._initialized = false;
  }

  /**
   * Initialize audio context and master chain
   */
  async init() {
    if (this._initialized) return;

    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
        sampleRate: 48000
      });

      // Master output chain
      this.masterGain = this.audioContext.createGain();
      this.masterAnalyser = this._createAnalyser();
      this.masterGain.connect(this.masterAnalyser);
      this.masterAnalyser.connect(this.audioContext.destination);

      // Create audio buses (A, B, C)
      ['A', 'B', 'C'].forEach(busName => {
        const gain = this.audioContext.createGain();
        const analyser = this._createAnalyser();
        gain.connect(analyser);
        analyser.connect(this.audioContext.destination);
        this.buses[busName] = { gain, analyser };
      });

      // Start metering
      this._startMetering();
      this._initialized = true;
    } catch (err) {
      console.error('AudioEngine init error:', err);
    }
  }

  /**
   * Create an analyser node for metering
   */
  _createAnalyser() {
    const analyser = this.audioContext.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.85;
    return analyser;
  }

  /**
   * Add audio channel for an input
   */
  addChannel(inputId, source) {
    if (!this.audioContext || this.channels.has(inputId)) return;

    let sourceNode;
    try {
      if (source instanceof MediaStream) {
        sourceNode = this.audioContext.createMediaStreamSource(source);
      } else if (source instanceof HTMLMediaElement) {
        sourceNode = this.audioContext.createMediaElementSource(source);
      } else {
        return;
      }
    } catch (err) {
      console.error(`Failed to create audio source for input ${inputId}:`, err);
      return;
    }

    // Channel strip: source -> gain -> pan -> analyser -> master
    const gain = this.audioContext.createGain();
    const pan = this.audioContext.createStereoPanner();
    const analyser = this._createAnalyser();

    // EQ nodes (3-band)
    const eqLow = this.audioContext.createBiquadFilter();
    eqLow.type = 'lowshelf';
    eqLow.frequency.value = 320;

    const eqMid = this.audioContext.createBiquadFilter();
    eqMid.type = 'peaking';
    eqMid.frequency.value = 1000;
    eqMid.Q.value = 0.5;

    const eqHigh = this.audioContext.createBiquadFilter();
    eqHigh.type = 'highshelf';
    eqHigh.frequency.value = 3200;

    // Compressor
    const compressor = this.audioContext.createDynamicsCompressor();
    compressor.threshold.value = -24;
    compressor.knee.value = 30;
    compressor.ratio.value = 12;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.25;

    // Connect chain: source -> EQ -> compressor -> gain -> pan -> analyser -> master
    sourceNode.connect(eqLow);
    eqLow.connect(eqMid);
    eqMid.connect(eqHigh);
    eqHigh.connect(compressor);
    compressor.connect(gain);
    gain.connect(pan);
    pan.connect(analyser);
    analyser.connect(this.masterGain);

    const channel = {
      inputId,
      sourceNode,
      gain,
      pan,
      analyser,
      eqLow,
      eqMid,
      eqHigh,
      compressor,
      muted: false,
      solo: false,
      afv: false,
      busConnections: {}
    };

    this.channels.set(inputId, channel);
    return channel;
  }

  /**
   * Remove audio channel
   */
  removeChannel(inputId) {
    const channel = this.channels.get(inputId);
    if (!channel) return;

    try {
      channel.sourceNode.disconnect();
      channel.gain.disconnect();
      channel.pan.disconnect();
      channel.analyser.disconnect();
      channel.eqLow.disconnect();
      channel.eqMid.disconnect();
      channel.eqHigh.disconnect();
      channel.compressor.disconnect();

      // Disconnect bus connections
      for (const conn of Object.values(channel.busConnections)) {
        conn.disconnect();
      }
    } catch (e) { /* ignore disconnect errors */ }

    this.channels.delete(inputId);
  }

  /**
   * Set channel volume (linear 0-1)
   */
  setVolume(inputId, volume) {
    const channel = this.channels.get(inputId);
    if (!channel) return;
    channel.gain.gain.setValueAtTime(
      channel.muted ? 0 : Math.max(0, Math.min(2, volume)),
      this.audioContext.currentTime
    );
  }

  /**
   * Set channel pan (-1 left to 1 right)
   */
  setPan(inputId, pan) {
    const channel = this.channels.get(inputId);
    if (!channel) return;
    channel.pan.pan.setValueAtTime(
      Math.max(-1, Math.min(1, pan)),
      this.audioContext.currentTime
    );
  }

  /**
   * Toggle mute
   */
  setMute(inputId, muted) {
    const channel = this.channels.get(inputId);
    if (!channel) return;
    channel.muted = muted;
    channel.gain.gain.setValueAtTime(
      muted ? 0 : (this.store.get(`inputs`)?.find(i => i.id === inputId)?.volume || 1),
      this.audioContext.currentTime
    );
  }

  /**
   * Set master volume
   */
  setMasterVolume(volume) {
    if (!this.masterGain) return;
    this.masterGain.gain.setValueAtTime(
      Math.max(0, Math.min(2, volume)),
      this.audioContext.currentTime
    );
    this.store.set('audio.master.volume', volume);
  }

  /**
   * Set master mute
   */
  setMasterMute(muted) {
    if (!this.masterGain) return;
    const volume = muted ? 0 : this.store.get('audio.master.volume');
    this.masterGain.gain.setValueAtTime(volume, this.audioContext.currentTime);
    this.store.set('audio.master.muted', muted);
  }

  /**
   * Set bus volume
   */
  setBusVolume(busName, volume) {
    const bus = this.buses[busName];
    if (!bus) return;
    bus.gain.gain.setValueAtTime(
      Math.max(0, Math.min(2, volume)),
      this.audioContext.currentTime
    );
    this.store.set(`audio.buses.${busName}.volume`, volume);
  }

  /**
   * Route channel to a bus
   */
  routeToBus(inputId, busName, enabled) {
    const channel = this.channels.get(inputId);
    const bus = this.buses[busName];
    if (!channel || !bus) return;

    if (enabled && !channel.busConnections[busName]) {
      const busGain = this.audioContext.createGain();
      channel.pan.connect(busGain);
      busGain.connect(bus.gain);
      channel.busConnections[busName] = busGain;
    } else if (!enabled && channel.busConnections[busName]) {
      try {
        channel.busConnections[busName].disconnect();
      } catch (e) { /* ignore */ }
      delete channel.busConnections[busName];
    }
  }

  /**
   * Get current levels for an analyser node
   */
  _getLevels(analyser) {
    if (!analyser) return { left: -60, right: -60, peak: -60 };

    const dataArray = new Float32Array(analyser.frequencyBinCount);
    analyser.getFloatTimeDomainData(dataArray);

    let sum = 0;
    let max = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const abs = Math.abs(dataArray[i]);
      sum += abs * abs;
      if (abs > max) max = abs;
    }

    const rms = Math.sqrt(sum / dataArray.length);
    const rmsDb = rms > 0 ? 20 * Math.log10(rms) : -60;
    const peakDb = max > 0 ? 20 * Math.log10(max) : -60;

    return {
      left: Math.max(-60, rmsDb),
      right: Math.max(-60, rmsDb),
      peak: Math.max(-60, peakDb)
    };
  }

  /**
   * Start audio metering updates
   */
  _startMetering() {
    this._meterInterval = setInterval(() => {
      // Master levels
      const masterLevels = this._getLevels(this.masterAnalyser);
      this.store.set('audio.master.meters', masterLevels);

      // Bus levels
      for (const [busName, bus] of Object.entries(this.buses)) {
        const busLevels = this._getLevels(bus.analyser);
        this.store.set(`audio.buses.${busName}.meters`, busLevels);
      }

      // Channel levels
      const channelLevels = {};
      for (const [inputId, channel] of this.channels) {
        channelLevels[inputId] = this._getLevels(channel.analyser);
      }

      this.eventBus.emit('audio:level-update', { master: masterLevels, channels: channelLevels });
    }, 50); // 20 updates per second
  }

  /**
   * Stop metering
   */
  _stopMetering() {
    if (this._meterInterval) {
      clearInterval(this._meterInterval);
      this._meterInterval = null;
    }
  }

  /**
   * Resume audio context (required after user interaction)
   */
  async resume() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  /**
   * Destroy audio engine
   */
  destroy() {
    this._stopMetering();
    for (const [id] of this.channels) {
      this.removeChannel(id);
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    this._initialized = false;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AudioEngine };
} else {
  window.VStudio = window.VStudio || {};
  window.VStudio.AudioEngine = AudioEngine;
}
