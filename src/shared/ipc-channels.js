/**
 * IPC Channel Definitions
 * Shared between main and renderer processes
 */
const IPC_CHANNELS = {
  // App lifecycle
  APP_READY: 'app:ready',
  APP_QUIT: 'app:quit',
  APP_MINIMIZE: 'app:minimize',
  APP_MAXIMIZE: 'app:maximize',
  APP_FULLSCREEN: 'app:fullscreen',

  // File operations
  FILE_OPEN: 'file:open',
  FILE_OPEN_MULTIPLE: 'file:open-multiple',
  FILE_SAVE: 'file:save',
  FILE_SAVE_AS: 'file:save-as',
  FILE_GET_PATH: 'file:get-path',
  FILE_READ: 'file:read',
  FILE_WRITE: 'file:write',
  FILE_EXISTS: 'file:exists',

  // Recording
  RECORDING_START: 'recording:start',
  RECORDING_STOP: 'recording:stop',
  RECORDING_PAUSE: 'recording:pause',
  RECORDING_STATUS: 'recording:status',
  RECORDING_CONFIG: 'recording:config',
  RECORDING_ERROR: 'recording:error',

  // Streaming
  STREAM_START: 'stream:start',
  STREAM_STOP: 'stream:stop',
  STREAM_STATUS: 'stream:status',
  STREAM_CONFIG: 'stream:config',
  STREAM_ERROR: 'stream:error',
  STREAM_STATS: 'stream:stats',

  // FFmpeg
  FFMPEG_COMMAND: 'ffmpeg:command',
  FFMPEG_PROGRESS: 'ffmpeg:progress',
  FFMPEG_ERROR: 'ffmpeg:error',
  FFMPEG_COMPLETE: 'ffmpeg:complete',

  // System
  SYSTEM_INFO: 'system:info',
  SYSTEM_DEVICES: 'system:devices',
  SYSTEM_GPU: 'system:gpu',

  // Project
  PROJECT_SAVE: 'project:save',
  PROJECT_LOAD: 'project:load',
  PROJECT_NEW: 'project:new',
  PROJECT_EXPORT: 'project:export',

  // Window
  WINDOW_EXTERNAL: 'window:external',
  WINDOW_MULTIVIEW: 'window:multiview',
  WINDOW_CLOSE: 'window:close'
};

// Make compatible with both CommonJS and ES modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { IPC_CHANNELS };
}
