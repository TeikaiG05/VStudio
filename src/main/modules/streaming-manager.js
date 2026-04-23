/**
 * Streaming Manager - Controls RTMP/SRT streaming via FFmpeg
 * Supports up to 5 simultaneous stream destinations (vMix 28 feature)
 */
const ffmpegManager = require('./ffmpeg-manager');
const { IPC_CHANNELS } = require('../../shared/ipc-channels');

class StreamingManager {
  constructor() {
    this.streams = new Map(); // Up to 5 streams
    this.mainWindow = null;
    this.statsInterval = null;
    this.maxStreams = 5;
  }

  /**
   * Start streaming to a destination
   * @param {object} config - Stream configuration
   * @param {BrowserWindow} mainWindow - Main window reference
   */
  async start(config, mainWindow) {
    this.mainWindow = mainWindow;

    if (this.streams.size >= this.maxStreams) {
      return { success: false, error: `Maximum ${this.maxStreams} simultaneous streams reached` };
    }

    const streamIndex = config.index || this.streams.size;
    const streamId = `stream_${streamIndex}`;

    if (this.streams.has(streamId)) {
      return { success: false, error: `Stream ${streamIndex} is already active` };
    }

    // Build FFmpeg arguments
    const args = [
      '-y',
      '-f', 'webm',
      '-i', 'pipe:0',
      '-c:v', 'libx264',
      '-preset', config.preset || 'veryfast',
      '-b:v', config.videoBitrate || '4500k',
      '-maxrate', config.maxBitrate || '5000k',
      '-bufsize', config.bufsize || '10000k',
      '-pix_fmt', 'yuv420p',
      '-g', String(config.keyframeInterval || 60),
      '-c:a', 'aac',
      '-b:a', config.audioBitrate || '160k',
      '-ar', '44100',
      '-f', 'flv'
    ];

    // Resolution
    if (config.width && config.height) {
      args.push('-s', `${config.width}x${config.height}`);
    }

    // Stream URL
    const streamUrl = config.streamKey
      ? `${config.url}/${config.streamKey}`
      : config.url;

    args.push(streamUrl);

    // Spawn FFmpeg
    const streamInfo = {
      id: streamId,
      index: streamIndex,
      url: config.url,
      service: config.service || 'Custom',
      startTime: Date.now(),
      bytesTotal: 0,
      framesTotal: 0,
      config
    };

    ffmpegManager.spawn(streamId, args, {
      onProgress: (progress) => {
        streamInfo.lastProgress = progress;
        streamInfo.framesTotal = progress.frame || 0;
        this._sendStatus();
      },
      onError: (err) => {
        this.streams.delete(streamId);
        this._sendError(streamIndex, err);
        this._checkStatsInterval();
      },
      onComplete: () => {
        this.streams.delete(streamId);
        this._sendStatus();
        this._checkStatsInterval();
      }
    });

    this.streams.set(streamId, streamInfo);
    this._startStatsInterval();

    return { success: true, streamIndex, streamId };
  }

  /**
   * Write data to all active streams
   */
  writeData(data) {
    const buffer = Buffer.from(data);
    for (const [streamId, info] of this.streams) {
      ffmpegManager.writeToStdin(streamId, buffer);
      info.bytesTotal += buffer.length;
    }
  }

  /**
   * Stop a specific stream or all streams
   */
  async stop(index) {
    if (index !== undefined && index !== null) {
      const streamId = `stream_${index}`;
      if (this.streams.has(streamId)) {
        ffmpegManager.closeStdin(streamId);
        await new Promise(resolve => setTimeout(resolve, 500));
        ffmpegManager.kill(streamId);
        this.streams.delete(streamId);
      }
    } else {
      // Stop all streams
      for (const [streamId] of this.streams) {
        ffmpegManager.closeStdin(streamId);
      }
      await new Promise(resolve => setTimeout(resolve, 500));
      for (const [streamId] of this.streams) {
        ffmpegManager.kill(streamId);
      }
      this.streams.clear();
    }

    this._checkStatsInterval();
    this._sendStatus();

    return { success: true };
  }

  /**
   * Get stats for all streams
   */
  getStats() {
    const stats = [];
    for (const [streamId, info] of this.streams) {
      stats.push({
        index: info.index,
        service: info.service,
        url: info.url,
        duration: Date.now() - info.startTime,
        bytesTotal: info.bytesTotal,
        framesTotal: info.framesTotal,
        lastProgress: info.lastProgress,
        active: true
      });
    }
    return { success: true, streams: stats, activeCount: this.streams.size };
  }

  /**
   * Send status update to renderer
   */
  _sendStatus() {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send(IPC_CHANNELS.STREAM_STATUS, this.getStats());
    }
  }

  /**
   * Send error to renderer
   */
  _sendError(index, error) {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send(IPC_CHANNELS.STREAM_ERROR, { index, error });
    }
  }

  /**
   * Start periodic stats reporting
   */
  _startStatsInterval() {
    if (!this.statsInterval) {
      this.statsInterval = setInterval(() => {
        this._sendStatus();
      }, 2000);
    }
  }

  /**
   * Check if stats interval should continue
   */
  _checkStatsInterval() {
    if (this.streams.size === 0 && this.statsInterval) {
      clearInterval(this.statsInterval);
      this.statsInterval = null;
    }
  }
}

module.exports = new StreamingManager();
