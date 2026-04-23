/**
 * VStudio - Main Electron Process
 * Handles window management, file I/O, FFmpeg operations, recording, and streaming
 */
const { app, BrowserWindow, ipcMain, dialog, Menu, screen, globalShortcut, session } = require('electron');
const path = require('path');
const fs = require('fs');
const { IPC_CHANNELS } = require('../shared/ipc-channels');

let mainWindow = null;
let multiviewWindow = null;
let externalWindow = null;
let isProducing = false; // Track if recording or streaming is active

// FFmpeg path
let ffmpegPath;
try {
  ffmpegPath = require('ffmpeg-static');
} catch (e) {
  ffmpegPath = 'ffmpeg';
}

/**
 * Create the main application window
 */
function createMainWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width: Math.min(1920, width),
    height: Math.min(1080, height),
    minWidth: 1280,
    minHeight: 720,
    backgroundColor: '#1a1a2e',
    frame: false,
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false  // Allow file:// protocol for local media
    },
    icon: path.join(__dirname, '../../assets/icons/icon.png'),
    show: false
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.maximize();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (multiviewWindow) multiviewWindow.close();
    if (externalWindow) externalWindow.close();
  });

  // Open DevTools in dev mode (press F12 to toggle)
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }

  // Register F12 to toggle DevTools
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F12') {
      mainWindow.webContents.toggleDevTools();
    }
  });
}

/**
 * Create external output window
 */
function createExternalWindow(displayIndex) {
  const displays = screen.getAllDisplays();
  const targetDisplay = displays[displayIndex] || displays[0];

  externalWindow = new BrowserWindow({
    x: targetDisplay.bounds.x,
    y: targetDisplay.bounds.y,
    width: targetDisplay.bounds.width,
    height: targetDisplay.bounds.height,
    fullscreen: true,
    frame: false,
    backgroundColor: '#000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  externalWindow.loadFile(path.join(__dirname, '../renderer/external.html'));
  externalWindow.on('closed', () => { externalWindow = null; });
}

/**
 * Create MultiView window
 */
function createMultiviewWindow() {
  multiviewWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    title: 'VStudio - MultiView',
    backgroundColor: '#1a1a2e',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  multiviewWindow.loadFile(path.join(__dirname, '../renderer/multiview.html'));
  multiviewWindow.on('closed', () => { multiviewWindow = null; });
}

/**
 * Setup IPC handlers
 */
function setupIPC() {
  // Window controls
  ipcMain.on(IPC_CHANNELS.APP_MINIMIZE, () => {
    if (mainWindow) mainWindow.minimize();
  });

  ipcMain.on(IPC_CHANNELS.APP_MAXIMIZE, () => {
    if (mainWindow) {
      mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
    }
  });

  ipcMain.on(IPC_CHANNELS.APP_QUIT, () => {
    app.quit();
  });

  ipcMain.on(IPC_CHANNELS.APP_FULLSCREEN, () => {
    if (mainWindow) {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
  });

  // File operations
  ipcMain.handle(IPC_CHANNELS.FILE_OPEN, async (event, options) => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: options?.filters || [
        { name: 'Media Files', extensions: ['mp4', 'avi', 'mov', 'mkv', 'wmv', 'flv', 'webm', 'mp3', 'wav', 'aac', 'ogg', 'jpg', 'jpeg', 'png', 'bmp', 'gif', 'webp'] },
        { name: 'Video Files', extensions: ['mp4', 'avi', 'mov', 'mkv', 'wmv', 'flv', 'webm'] },
        { name: 'Audio Files', extensions: ['mp3', 'wav', 'aac', 'ogg', 'flac'] },
        { name: 'Image Files', extensions: ['jpg', 'jpeg', 'png', 'bmp', 'gif', 'webp'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });
    return result;
  });

  ipcMain.handle(IPC_CHANNELS.FILE_OPEN_MULTIPLE, async (event, options) => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile', 'multiSelections'],
      filters: options?.filters || [
        { name: 'Media Files', extensions: ['mp4', 'avi', 'mov', 'mkv', 'mp3', 'wav', 'jpg', 'jpeg', 'png', 'gif', 'webp'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });
    return result;
  });

  ipcMain.handle(IPC_CHANNELS.FILE_SAVE, async (event, options) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      filters: options?.filters || [
        { name: 'MP4 Video', extensions: ['mp4'] },
        { name: 'MKV Video', extensions: ['mkv'] },
        { name: 'WebM Video', extensions: ['webm'] }
      ],
      defaultPath: options?.defaultPath
    });
    return result;
  });

  ipcMain.handle(IPC_CHANNELS.FILE_READ, async (event, filePath) => {
    try {
      const data = fs.readFileSync(filePath);
      return { success: true, data: data.toString('base64'), path: filePath };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.FILE_WRITE, async (event, filePath, data) => {
    try {
      fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
      return { success: true, path: filePath };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.FILE_EXISTS, async (event, filePath) => {
    return fs.existsSync(filePath);
  });

  ipcMain.handle(IPC_CHANNELS.FILE_GET_PATH, async (event, name) => {
    return app.getPath(name);
  });

  // System info
  ipcMain.handle(IPC_CHANNELS.SYSTEM_INFO, async () => {
    const os = require('os');
    return {
      platform: process.platform,
      arch: process.arch,
      cpus: os.cpus().length,
      totalMemory: os.totalmem(),
      freeMemory: os.freemem(),
      gpuInfo: await app.getGPUInfo('complete').catch(() => null),
      displays: screen.getAllDisplays().map(d => ({
        id: d.id,
        label: d.label,
        bounds: d.bounds,
        size: d.size,
        scaleFactor: d.scaleFactor
      })),
      ffmpegPath
    };
  });

  // Recording
  ipcMain.handle(IPC_CHANNELS.RECORDING_START, async (event, config) => {
    try {
      const RecordingManager = require('./modules/recording-manager');
      return await RecordingManager.start(config, mainWindow);
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.RECORDING_STOP, async () => {
    try {
      const RecordingManager = require('./modules/recording-manager');
      return await RecordingManager.stop();
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  // Streaming
  ipcMain.handle(IPC_CHANNELS.STREAM_START, async (event, config) => {
    try {
      const StreamingManager = require('./modules/streaming-manager');
      return await StreamingManager.start(config, mainWindow);
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.STREAM_STOP, async (event, index) => {
    try {
      const StreamingManager = require('./modules/streaming-manager');
      return await StreamingManager.stop(index);
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle(IPC_CHANNELS.STREAM_STATS, async () => {
    try {
      const StreamingManager = require('./modules/streaming-manager');
      return StreamingManager.getStats();
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  // Window management
  ipcMain.on(IPC_CHANNELS.WINDOW_EXTERNAL, (event, displayIndex) => {
    if (externalWindow) {
      externalWindow.close();
    } else {
      createExternalWindow(displayIndex || 1);
    }
  });

  ipcMain.on(IPC_CHANNELS.WINDOW_MULTIVIEW, () => {
    if (multiviewWindow) {
      multiviewWindow.focus();
    } else {
      createMultiviewWindow();
    }
  });

  // Project management
  ipcMain.handle(IPC_CHANNELS.PROJECT_SAVE, async (event, projectData) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      filters: [{ name: 'VStudio Project', extensions: ['vsp'] }],
      defaultPath: 'project.vsp'
    });
    if (!result.canceled && result.filePath) {
      fs.writeFileSync(result.filePath, JSON.stringify(projectData, null, 2));
      return { success: true, path: result.filePath };
    }
    return { success: false, canceled: true };
  });

  ipcMain.handle(IPC_CHANNELS.PROJECT_LOAD, async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [{ name: 'VStudio Project', extensions: ['vsp'] }]
    });
    if (!result.canceled && result.filePaths.length > 0) {
      const data = fs.readFileSync(result.filePaths[0], 'utf-8');
      return { success: true, data: JSON.parse(data), path: result.filePaths[0] };
    }
    return { success: false, canceled: true };
  });

  // Set production state (for quit confirmation)
  ipcMain.on('set-producing', (event, producing) => {
    isProducing = producing;
  });

  // Forward program frame to external window
  ipcMain.on('external-frame', (event, frameData) => {
    if (externalWindow && !externalWindow.isDestroyed()) {
      externalWindow.webContents.send('external:frame', frameData);
    }
  });
}

/**
 * Build application menu
 */
function buildMenu() {
  // Custom frameless menu - handled by renderer
  Menu.setApplicationMenu(null);
}

// App lifecycle
app.whenReady().then(() => {
  // Grant media permissions (camera, microphone, screen capture)
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    const allowedPermissions = ['media', 'mediaKeySystem', 'display-capture', 'geolocation'];
    if (allowedPermissions.includes(permission)) {
      callback(true);
    } else {
      callback(false);
    }
  });

  // Also handle permission checks
  session.defaultSession.setPermissionCheckHandler((webContents, permission) => {
    const allowedPermissions = ['media', 'mediaKeySystem', 'display-capture'];
    return allowedPermissions.includes(permission);
  });

  // Handle screen capture access via getDisplayMedia in renderer
  try {
    const { desktopCapturer } = require('electron');
    session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
      desktopCapturer.getSources({ types: ['screen', 'window'] }).then(sources => {
        if (sources.length > 0) {
          callback({ video: sources[0] });
        } else {
          callback({});
        }
      }).catch(() => {
        callback({});
      });
    });
  } catch (e) {
    console.warn('setDisplayMediaRequestHandler not available:', e.message);
  }

  buildMenu();
  createMainWindow();
  setupIPC();
});

app.on('window-all-closed', () => {
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createMainWindow();
  }
});

app.on('before-quit', (e) => {
  // Show confirmation if recording/streaming
  if (isProducing && mainWindow && !mainWindow.isDestroyed()) {
    const choice = dialog.showMessageBoxSync(mainWindow, {
      type: 'warning',
      buttons: ['Quit Anyway', 'Cancel'],
      defaultId: 1,
      title: 'VStudio',
      message: 'Recording or streaming is currently active.',
      detail: 'Are you sure you want to quit? This may cause data loss.'
    });
    if (choice === 1) {
      e.preventDefault();
      return;
    }
  }
  globalShortcut.unregisterAll();
});
