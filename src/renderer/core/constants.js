/**
 * VStudio - Application Constants & Enums
 */
const INPUT_TYPES = {
  CAMERA: 'camera',
  VIDEO: 'video',
  IMAGE: 'image',
  AUDIO: 'audio',
  COLOR: 'color',
  SCREEN: 'screen',
  BROWSER: 'browser',
  NDI: 'ndi',
  LIST: 'list',
  TITLE: 'title',
  VIRTUAL_SET: 'virtual-set',
  MIX: 'mix'
};

const INPUT_STATES = {
  LOADING: 'loading',
  READY: 'ready',
  PLAYING: 'playing',
  PAUSED: 'paused',
  STOPPED: 'stopped',
  ERROR: 'error'
};

const TRANSITION_TYPES = {
  CUT: 'cut',
  FADE: 'fade',
  WIPE_LEFT: 'wipe-left',
  WIPE_RIGHT: 'wipe-right',
  WIPE_UP: 'wipe-up',
  WIPE_DOWN: 'wipe-down',
  SLIDE_LEFT: 'slide-left',
  SLIDE_RIGHT: 'slide-right',
  SLIDE_UP: 'slide-up',
  SLIDE_DOWN: 'slide-down',
  ZOOM: 'zoom',
  FLY: 'fly',
  CROSS_ZOOM: 'cross-zoom',
  STINGER: 'stinger'
};

const OVERLAY_CHANNELS = {
  OVL1: 1,
  OVL2: 2,
  OVL3: 3,
  OVL4: 4
};

const AUDIO_BUSES = {
  MASTER: 'master',
  BUS_A: 'A',
  BUS_B: 'B',
  BUS_C: 'C'
};

const RECORDING_STATES = {
  IDLE: 'idle',
  RECORDING: 'recording',
  PAUSED: 'paused',
  STOPPING: 'stopping'
};

const STREAMING_STATES = {
  IDLE: 'idle',
  CONNECTING: 'connecting',
  LIVE: 'live',
  ERROR: 'error'
};

const MULTIVIEW_LAYOUTS = {
  '1x1': { cols: 1, rows: 1, cells: 1 },
  '2x2': { cols: 2, rows: 2, cells: 4 },
  '3x3': { cols: 3, rows: 3, cells: 9 },
  '4x4': { cols: 4, rows: 4, cells: 16 },
  '2+1': { cols: 2, rows: 2, cells: 3, custom: true },
  '1+4': { cols: 3, rows: 3, cells: 5, custom: true }
};

const EVENTS = {
  // Input events
  INPUT_ADDED: 'input:added',
  INPUT_REMOVED: 'input:removed',
  INPUT_UPDATED: 'input:updated',
  INPUT_SELECTED: 'input:selected',
  INPUT_STATE_CHANGED: 'input:state-changed',

  // Switching events
  PREVIEW_CHANGED: 'preview:changed',
  PROGRAM_CHANGED: 'program:changed',
  TRANSITION_START: 'transition:start',
  TRANSITION_PROGRESS: 'transition:progress',
  TRANSITION_END: 'transition:end',
  CUT: 'switch:cut',
  AUTO: 'switch:auto',

  // Audio events
  AUDIO_LEVEL_UPDATE: 'audio:level-update',
  AUDIO_CONFIG_CHANGED: 'audio:config-changed',

  // Overlay events
  OVERLAY_ON: 'overlay:on',
  OVERLAY_OFF: 'overlay:off',
  OVERLAY_CHANGED: 'overlay:changed',

  // Recording events
  RECORDING_STARTED: 'recording:started',
  RECORDING_STOPPED: 'recording:stopped',
  RECORDING_PAUSED: 'recording:paused',
  RECORDING_ERROR: 'recording:error',

  // Streaming events
  STREAMING_STARTED: 'streaming:started',
  STREAMING_STOPPED: 'streaming:stopped',
  STREAMING_ERROR: 'streaming:error',

  // UI events
  UI_PANEL_CHANGED: 'ui:panel-changed',
  UI_SETTINGS_OPEN: 'ui:settings-open',
  UI_SETTINGS_CLOSE: 'ui:settings-close',
  UI_FULLSCREEN: 'ui:fullscreen',

  // Compositor events
  COMPOSITOR_FRAME: 'compositor:frame',
  COMPOSITOR_RESIZE: 'compositor:resize',

  // MultiView events
  MULTIVIEW_OPEN: 'multiview:open',
  MULTIVIEW_CLOSE: 'multiview:close',
  MULTIVIEW_LAYOUT_CHANGED: 'multiview:layout-changed'
};

const DEFAULT_SHORTCUTS = {
  'cut': { key: 'Enter', description: 'Cut transition' },
  'auto': { key: 'Space', description: 'Auto transition' },
  'fade': { key: 'F1', description: 'Fade transition' },
  'wipe': { key: 'F2', description: 'Wipe transition' },
  'input1': { key: '1', description: 'Select Input 1' },
  'input2': { key: '2', description: 'Select Input 2' },
  'input3': { key: '3', description: 'Select Input 3' },
  'input4': { key: '4', description: 'Select Input 4' },
  'input5': { key: '5', description: 'Select Input 5' },
  'input6': { key: '6', description: 'Select Input 6' },
  'input7': { key: '7', description: 'Select Input 7' },
  'input8': { key: '8', description: 'Select Input 8' },
  'input9': { key: '9', description: 'Select Input 9' },
  'overlay1': { key: 'F5', description: 'Toggle Overlay 1', ctrl: true },
  'overlay2': { key: 'F6', description: 'Toggle Overlay 2', ctrl: true },
  'overlay3': { key: 'F7', description: 'Toggle Overlay 3', ctrl: true },
  'overlay4': { key: 'F8', description: 'Toggle Overlay 4', ctrl: true },
  'record': { key: 'F9', description: 'Start/Stop Recording', ctrl: true },
  'stream': { key: 'F10', description: 'Start/Stop Streaming', ctrl: true },
  'fullscreen': { key: 'F11', description: 'Toggle Fullscreen' }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    INPUT_TYPES, INPUT_STATES, TRANSITION_TYPES, OVERLAY_CHANNELS,
    AUDIO_BUSES, RECORDING_STATES, STREAMING_STATES, MULTIVIEW_LAYOUTS,
    EVENTS, DEFAULT_SHORTCUTS
  };
} else {
  window.VStudio = window.VStudio || {};
  Object.assign(window.VStudio, {
    INPUT_TYPES, INPUT_STATES, TRANSITION_TYPES, OVERLAY_CHANNELS,
    AUDIO_BUSES, RECORDING_STATES, STREAMING_STATES, MULTIVIEW_LAYOUTS,
    EVENTS, DEFAULT_SHORTCUTS
  });
}
