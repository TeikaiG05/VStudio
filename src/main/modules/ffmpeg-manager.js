/**
 * FFmpeg Manager - Handles FFmpeg process spawning and management
 */
const { spawn } = require('child_process');
const path = require('path');

let ffmpegPath;
try {
  ffmpegPath = require('ffmpeg-static');
} catch (e) {
  ffmpegPath = 'ffmpeg';
}

class FFmpegManager {
  constructor() {
    this.processes = new Map();
  }

  /**
   * Get FFmpeg binary path
   */
  getPath() {
    return ffmpegPath;
  }

  /**
   * Spawn an FFmpeg process
   * @param {string} id - Unique process identifier
   * @param {string[]} args - FFmpeg arguments
   * @param {Function} onProgress - Progress callback
   * @param {Function} onError - Error callback
   * @param {Function} onComplete - Completion callback
   * @returns {object} Process info
   */
  spawn(id, args, { onProgress, onError, onComplete } = {}) {
    // Kill existing process with same id
    this.kill(id);

    const proc = spawn(ffmpegPath, args, {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    const processInfo = {
      id,
      process: proc,
      startTime: Date.now(),
      args
    };

    this.processes.set(id, processInfo);

    let stderrOutput = '';

    proc.stderr.on('data', (data) => {
      const text = data.toString();
      stderrOutput += text;

      // Parse progress information
      const progress = this._parseProgress(text);
      if (progress && onProgress) {
        onProgress(progress);
      }
    });

    proc.stdout.on('data', (data) => {
      // stdout data if needed
    });

    proc.on('close', (code) => {
      this.processes.delete(id);
      if (code === 0) {
        if (onComplete) onComplete({ id, duration: Date.now() - processInfo.startTime });
      } else if (code !== null) {
        if (onError) onError({ id, code, stderr: stderrOutput });
      }
    });

    proc.on('error', (err) => {
      this.processes.delete(id);
      if (onError) onError({ id, error: err.message });
    });

    return processInfo;
  }

  /**
   * Send data to FFmpeg stdin
   */
  writeToStdin(id, data) {
    const proc = this.processes.get(id);
    if (proc && proc.process.stdin.writable) {
      proc.process.stdin.write(data);
    }
  }

  /**
   * Close stdin for a process
   */
  closeStdin(id) {
    const proc = this.processes.get(id);
    if (proc && proc.process.stdin.writable) {
      proc.process.stdin.end();
    }
  }

  /**
   * Kill an FFmpeg process
   */
  kill(id) {
    const proc = this.processes.get(id);
    if (proc) {
      try {
        // Send 'q' to FFmpeg for graceful shutdown
        if (proc.process.stdin.writable) {
          proc.process.stdin.write('q');
        }
        setTimeout(() => {
          try { proc.process.kill('SIGKILL'); } catch (e) { /* ignore */ }
        }, 2000);
      } catch (e) { /* ignore */ }
      this.processes.delete(id);
    }
  }

  /**
   * Kill all FFmpeg processes
   */
  killAll() {
    for (const [id] of this.processes) {
      this.kill(id);
    }
  }

  /**
   * Parse FFmpeg progress output
   */
  _parseProgress(text) {
    const progress = {};
    const frameMatch = text.match(/frame=\s*(\d+)/);
    const fpsMatch = text.match(/fps=\s*([\d.]+)/);
    const sizeMatch = text.match(/size=\s*([\d.]+\w+)/);
    const timeMatch = text.match(/time=\s*([\d:.]+)/);
    const bitrateMatch = text.match(/bitrate=\s*([\d.]+\w+)/);
    const speedMatch = text.match(/speed=\s*([\d.]+)x/);

    if (frameMatch) progress.frame = parseInt(frameMatch[1]);
    if (fpsMatch) progress.fps = parseFloat(fpsMatch[1]);
    if (sizeMatch) progress.size = sizeMatch[1];
    if (timeMatch) progress.time = timeMatch[1];
    if (bitrateMatch) progress.bitrate = bitrateMatch[1];
    if (speedMatch) progress.speed = parseFloat(speedMatch[1]);

    return Object.keys(progress).length > 0 ? progress : null;
  }

  /**
   * Get running process count
   */
  getProcessCount() {
    return this.processes.size;
  }
}

module.exports = new FFmpegManager();
