/**
 * VStudio - Preload Script
 * Exposes safe APIs from main process to renderer via contextBridge
 */
const { contextBridge, ipcRenderer } = require('electron');
const { IPC_CHANNELS } = require('../shared/ipc-channels');

contextBridge.exposeInMainWorld('electronAPI', {
  // Window controls
  minimize: () => ipcRenderer.send(IPC_CHANNELS.APP_MINIMIZE),
  maximize: () => ipcRenderer.send(IPC_CHANNELS.APP_MAXIMIZE),
  quit: () => ipcRenderer.send(IPC_CHANNELS.APP_QUIT),
  fullscreen: () => ipcRenderer.send(IPC_CHANNELS.APP_FULLSCREEN),

  // File dialogs
  openFile: (options) => ipcRenderer.invoke(IPC_CHANNELS.FILE_OPEN, options),
  openFiles: (options) => ipcRenderer.invoke(IPC_CHANNELS.FILE_OPEN_MULTIPLE, options),
  saveFile: (options) => ipcRenderer.invoke(IPC_CHANNELS.FILE_SAVE, options),
  readFile: (filePath) => ipcRenderer.invoke(IPC_CHANNELS.FILE_READ, filePath),
  writeFile: (filePath, data) => ipcRenderer.invoke(IPC_CHANNELS.FILE_WRITE, filePath, data),
  fileExists: (filePath) => ipcRenderer.invoke(IPC_CHANNELS.FILE_EXISTS, filePath),
  getPath: (name) => ipcRenderer.invoke(IPC_CHANNELS.FILE_GET_PATH, name),

  // Recording
  startRecording: (config) => ipcRenderer.invoke(IPC_CHANNELS.RECORDING_START, config),
  stopRecording: () => ipcRenderer.invoke(IPC_CHANNELS.RECORDING_STOP),
  onRecordingStatus: (callback) => {
    ipcRenderer.on(IPC_CHANNELS.RECORDING_STATUS, (event, data) => callback(data));
    return () => ipcRenderer.removeAllListeners(IPC_CHANNELS.RECORDING_STATUS);
  },
  onRecordingError: (callback) => {
    ipcRenderer.on(IPC_CHANNELS.RECORDING_ERROR, (event, data) => callback(data));
    return () => ipcRenderer.removeAllListeners(IPC_CHANNELS.RECORDING_ERROR);
  },

  // Streaming
  startStream: (config) => ipcRenderer.invoke(IPC_CHANNELS.STREAM_START, config),
  stopStream: (index) => ipcRenderer.invoke(IPC_CHANNELS.STREAM_STOP, index),
  getStreamStats: () => ipcRenderer.invoke(IPC_CHANNELS.STREAM_STATS),
  onStreamStatus: (callback) => {
    ipcRenderer.on(IPC_CHANNELS.STREAM_STATUS, (event, data) => callback(data));
    return () => ipcRenderer.removeAllListeners(IPC_CHANNELS.STREAM_STATUS);
  },
  onStreamError: (callback) => {
    ipcRenderer.on(IPC_CHANNELS.STREAM_ERROR, (event, data) => callback(data));
    return () => ipcRenderer.removeAllListeners(IPC_CHANNELS.STREAM_ERROR);
  },

  // System
  getSystemInfo: () => ipcRenderer.invoke(IPC_CHANNELS.SYSTEM_INFO),

  // Project
  saveProject: (data) => ipcRenderer.invoke(IPC_CHANNELS.PROJECT_SAVE, data),
  loadProject: () => ipcRenderer.invoke(IPC_CHANNELS.PROJECT_LOAD),

  // Windows
  openExternal: (displayIndex) => ipcRenderer.send(IPC_CHANNELS.WINDOW_EXTERNAL, displayIndex),
  openMultiview: () => ipcRenderer.send(IPC_CHANNELS.WINDOW_MULTIVIEW),

  // Production state
  setProducing: (producing) => ipcRenderer.send('set-producing', producing),
  sendExternalFrame: (frameData) => ipcRenderer.send('external-frame', frameData),

  // Generic IPC
  send: (channel, ...args) => ipcRenderer.send(channel, ...args),
  invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
  on: (channel, callback) => {
    const subscription = (event, ...args) => callback(...args);
    ipcRenderer.on(channel, subscription);
    return () => ipcRenderer.removeListener(channel, subscription);
  },
  removeListener: (channel, callback) => ipcRenderer.removeListener(channel, callback)
});
