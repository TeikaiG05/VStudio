/**
 * Recording Manager - Controls video recording via FFmpeg or MediaRecorder
 */
const path = require('path');
const os = require('os');
const ffmpegManager = require('./ffmpeg-manager');
const { IPC_CHANNELS } = require('../../shared/ipc-channels');

class RecordingManager {
  constructor() {
    this.isRecording = false;
    this.isPaused = false;
    this.startTime = null;
    this.outputPath = null;
    this.mainWindow = null;
    this.statusInterval = null;
  }

  /**
   * Start recording
   * @param {object} config - Recording configuration
   * @param {BrowserWindow} mainWindow - Reference to main window
   */
  async start(config, mainWindow) {
    if (this.isRecording) {
      return { success: false, error: 'Already recording' };
    }

    this.mainWindow = mainWindow;

    // Determine output path
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const ext = config.format || 'mp4';
    const outputDir = config.outputDir || path.join(os.homedir(), 'Videos', 'VStudio');

    // Ensure output directory exists
    const fs = require('fs');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    this.outputPath = path.join(outputDir, `VStudio_${timestamp}.${ext}`);

    // Build FFmpeg arguments for pipe input
    const args = [
      '-y',                    // Overwrite output
      '-f', 'webm',           // Input format (from MediaRecorder)
      '-i', 'pipe:0',         // Read from stdin
    ];

    // Video codec settings
    if (config.codec === 'h265') {
      args.push('-c:v', 'libx265', '-preset', config.preset || 'medium', '-crf', String(config.quality || 23));
    } else {
      args.push('-c:v', 'libx264', '-preset', config.preset || 'medium', '-crf', String(config.quality || 23));
    }

    // Audio codec
    args.push('-c:a', 'aac', '-b:a', config.audioBitrate || '192k');

    // Resolution (if specified)
    if (config.width && config.height) {
      args.push('-s', `${config.width}x${config.height}`);
    }

    // Frame rate
    if (config.fps) {
      args.push('-r', String(config.fps));
    }

    // Output
    args.push(this.outputPath);

    // Spawn FFmpeg
    ffmpegManager.spawn('recording', args, {
      onProgress: (progress) => {
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
          this.mainWindow.webContents.send(IPC_CHANNELS.RECORDING_STATUS, {
            status: 'recording',
            progress,
            duration: Date.now() - this.startTime,
            outputPath: this.outputPath
          });
        }
      },
      onError: (err) => {
        this.isRecording = false;
        this.isPaused = false;
        this._stopStatusUpdates();
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
          this.mainWindow.webContents.send(IPC_CHANNELS.RECORDING_ERROR, err);
        }
      },
      onComplete: (info) => {
        this.isRecording = false;
        this.isPaused = false;
        this._stopStatusUpdates();
        if (this.mainWindow && !this.mainWindow.isDestroyed()) {
          this.mainWindow.webContents.send(IPC_CHANNELS.RECORDING_STATUS, {
            status: 'stopped',
            outputPath: this.outputPath,
            duration: Date.now() - this.startTime
          });
        }
      }
    });

    this.isRecording = true;
    this.startTime = Date.now();
    this._startStatusUpdates();

    return { success: true, outputPath: this.outputPath };
  }

  /**
   * Write data to recording
   */
  writeData(data) {
    if (this.isRecording && !this.isPaused) {
      ffmpegManager.writeToStdin('recording', Buffer.from(data));
    }
  }

  /**
   * Stop recording
   */
  async stop() {
    if (!this.isRecording) {
      return { success: false, error: 'Not recording' };
    }

    ffmpegManager.closeStdin('recording');

    // Wait a bit for FFmpeg to finish
    await new Promise(resolve => setTimeout(resolve, 1000));

    ffmpegManager.kill('recording');

    this.isRecording = false;
    this.isPaused = false;
    this._stopStatusUpdates();

    return { success: true, outputPath: this.outputPath };
  }

  /**
   * Start periodic status updates
   */
  _startStatusUpdates() {
    this.statusInterval = setInterval(() => {
      if (this.mainWindow && !this.mainWindow.isDestroyed() && this.isRecording) {
        this.mainWindow.webContents.send(IPC_CHANNELS.RECORDING_STATUS, {
          status: this.isPaused ? 'paused' : 'recording',
          duration: Date.now() - this.startTime,
          outputPath: this.outputPath
        });
      }
    }, 1000);
  }

  /**
   * Stop status updates
   */
  _stopStatusUpdates() {
    if (this.statusInterval) {
      clearInterval(this.statusInterval);
      this.statusInterval = null;
    }
  }
}

module.exports = new RecordingManager();
