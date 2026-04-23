/**
 * VStudio - Internationalization (i18n) System
 * Supports English and Vietnamese
 */
const translations = {
  en: {
    // App
    'app.title': 'VStudio - Live Production',
    'app.version': 'Version 1.0',

    // Menu
    'menu.file': 'File',
    'menu.edit': 'Edit',
    'menu.view': 'View',
    'menu.help': 'Help',
    'menu.file.new': 'New Project',
    'menu.file.open': 'Open Project',
    'menu.file.save': 'Save Project',
    'menu.file.saveAs': 'Save Project As...',
    'menu.file.settings': 'Settings',
    'menu.file.exit': 'Exit',
    'menu.edit.undo': 'Undo',
    'menu.edit.redo': 'Redo',
    'menu.edit.preferences': 'Preferences',
    'menu.view.fullscreen': 'Fullscreen',
    'menu.view.multiview': 'MultiView',
    'menu.view.external': 'External Output',
    'menu.view.audioMixer': 'Audio Mixer',
    'menu.help.about': 'About VStudio',
    'menu.help.shortcuts': 'Keyboard Shortcuts',
    'menu.help.docs': 'Documentation',

    // Toolbar
    'toolbar.addInput': 'Add Input',
    'toolbar.record': 'Record',
    'toolbar.stream': 'Stream',
    'toolbar.external': 'External',
    'toolbar.multiview': 'MultiView',
    'toolbar.settings': 'Settings',
    'toolbar.fullscreen': 'Fullscreen',
    'toolbar.snapshot': 'Snapshot',

    // Inputs
    'input.add': 'Add Input',
    'input.camera': 'Camera',
    'input.video': 'Video',
    'input.image': 'Image',
    'input.audio': 'Audio File',
    'input.color': 'Color/Gradient',
    'input.screen': 'Screen Capture',
    'input.browser': 'Web Browser',
    'input.ndi': 'NDI Source',
    'input.title': 'Title/Text',
    'input.list': 'Video List',
    'input.virtualSet': 'Virtual Set',
    'input.mix': 'Mix Input',
    'input.remove': 'Remove Input',
    'input.settings': 'Input Settings',
    'input.rename': 'Rename',
    'input.duplicate': 'Duplicate',
    'input.preview': 'Send to Preview',
    'input.program': 'Send to Program',
    'input.noInputs': 'No inputs added. Click "Add Input" to get started.',

    // Preview / Program
    'preview.title': 'PREVIEW',
    'program.title': 'PROGRAM',
    'preview.noSource': 'No Source',
    'program.noSource': 'No Source',

    // Transitions
    'transition.cut': 'CUT',
    'transition.auto': 'AUTO',
    'transition.fade': 'Fade',
    'transition.wipe': 'Wipe',
    'transition.slide': 'Slide',
    'transition.zoom': 'Zoom',
    'transition.fly': 'Fly',
    'transition.stinger': 'Stinger',
    'transition.duration': 'Duration',
    'transition.type': 'Transition Type',
    'transition.tbar': 'T-Bar',

    // Audio
    'audio.mixer': 'Audio Mixer',
    'audio.master': 'Master',
    'audio.busA': 'Bus A',
    'audio.busB': 'Bus B',
    'audio.busC': 'Bus C',
    'audio.mute': 'Mute',
    'audio.solo': 'Solo',
    'audio.afv': 'AFV',
    'audio.pan': 'Pan',
    'audio.volume': 'Volume',
    'audio.headphones': 'Headphones',

    // Overlays
    'overlay.title': 'Overlays',
    'overlay.channel': 'OVL',
    'overlay.stinger': 'Stinger',
    'overlay.on': 'ON',
    'overlay.off': 'OFF',

    // Recording
    'recording.start': 'Start Recording',
    'recording.stop': 'Stop Recording',
    'recording.pause': 'Pause',
    'recording.resume': 'Resume',
    'recording.status': 'Recording',
    'recording.settings': 'Recording Settings',
    'recording.format': 'Format',
    'recording.codec': 'Codec',
    'recording.quality': 'Quality',
    'recording.outputDir': 'Output Directory',

    // Streaming
    'streaming.start': 'Start Streaming',
    'streaming.stop': 'Stop Streaming',
    'streaming.status': 'Live',
    'streaming.settings': 'Stream Settings',
    'streaming.service': 'Service',
    'streaming.url': 'Stream URL',
    'streaming.key': 'Stream Key',
    'streaming.destination': 'Destination',

    // MultiView
    'multiview.title': 'MultiView',
    'multiview.layout': 'Layout',
    'multiview.preview': 'Preview',
    'multiview.program': 'Program',

    // Settings
    'settings.title': 'Settings',
    'settings.general': 'General',
    'settings.video': 'Video',
    'settings.audio': 'Audio',
    'settings.recording': 'Recording',
    'settings.streaming': 'Streaming',
    'settings.shortcuts': 'Shortcuts',
    'settings.language': 'Language',
    'settings.theme': 'Theme',
    'settings.resolution': 'Output Resolution',
    'settings.framerate': 'Frame Rate',
    'settings.apply': 'Apply',
    'settings.cancel': 'Cancel',
    'settings.save': 'Save',

    // Status bar
    'status.fps': 'FPS',
    'status.cpu': 'CPU',
    'status.gpu': 'GPU',
    'status.recording': 'REC',
    'status.streaming': 'LIVE',
    'status.resolution': 'Resolution',

    // General
    'general.ok': 'OK',
    'general.cancel': 'Cancel',
    'general.apply': 'Apply',
    'general.close': 'Close',
    'general.delete': 'Delete',
    'general.rename': 'Rename',
    'general.loading': 'Loading...',
    'general.error': 'Error',
    'general.success': 'Success',
    'general.confirm': 'Confirm',
    'general.yes': 'Yes',
    'general.no': 'No'
  },

  vi: {
    // App
    'app.title': 'VStudio - San Xuat Truc Tiep',
    'app.version': 'Phien ban 1.0',

    // Menu
    'menu.file': 'Tap tin',
    'menu.edit': 'Chinh sua',
    'menu.view': 'Xem',
    'menu.help': 'Tro giup',
    'menu.file.new': 'Du an moi',
    'menu.file.open': 'Mo du an',
    'menu.file.save': 'Luu du an',
    'menu.file.saveAs': 'Luu du an thanh...',
    'menu.file.settings': 'Cai dat',
    'menu.file.exit': 'Thoat',
    'menu.edit.undo': 'Hoan tac',
    'menu.edit.redo': 'Lam lai',
    'menu.edit.preferences': 'Tuy chon',
    'menu.view.fullscreen': 'Toan man hinh',
    'menu.view.multiview': 'Da man hinh',
    'menu.view.external': 'Xuat ngoai',
    'menu.view.audioMixer': 'Tron am thanh',
    'menu.help.about': 'Ve VStudio',
    'menu.help.shortcuts': 'Phim tat',
    'menu.help.docs': 'Tai lieu',

    // Toolbar
    'toolbar.addInput': 'Them nguon',
    'toolbar.record': 'Ghi hinh',
    'toolbar.stream': 'Phat truc tiep',
    'toolbar.external': 'Man hinh ngoai',
    'toolbar.multiview': 'Da man hinh',
    'toolbar.settings': 'Cai dat',
    'toolbar.fullscreen': 'Toan man hinh',
    'toolbar.snapshot': 'Chup anh',

    // Inputs
    'input.add': 'Them nguon',
    'input.camera': 'Camera',
    'input.video': 'Video',
    'input.image': 'Hinh anh',
    'input.audio': 'Am thanh',
    'input.color': 'Mau/Gradient',
    'input.screen': 'Chup man hinh',
    'input.browser': 'Trinh duyet Web',
    'input.ndi': 'Nguon NDI',
    'input.title': 'Tieu de/Chu',
    'input.list': 'Danh sach Video',
    'input.virtualSet': 'Phong ao',
    'input.mix': 'Nguon Mix',
    'input.remove': 'Xoa nguon',
    'input.settings': 'Cai dat nguon',
    'input.rename': 'Doi ten',
    'input.duplicate': 'Nhan doi',
    'input.preview': 'Xem truoc',
    'input.program': 'Chuong trinh',
    'input.noInputs': 'Chua co nguon. Nhan "Them nguon" de bat dau.',

    // Preview / Program
    'preview.title': 'XEM TRUOC',
    'program.title': 'CHUONG TRINH',
    'preview.noSource': 'Khong co nguon',
    'program.noSource': 'Khong co nguon',

    // Transitions
    'transition.cut': 'CAT',
    'transition.auto': 'TU DONG',
    'transition.fade': 'Mo dan',
    'transition.wipe': 'Quet',
    'transition.slide': 'Truot',
    'transition.zoom': 'Thu phong',
    'transition.fly': 'Bay',
    'transition.stinger': 'Stinger',
    'transition.duration': 'Thoi luong',
    'transition.type': 'Loai chuyen canh',
    'transition.tbar': 'Thanh T',

    // Audio
    'audio.mixer': 'Tron Am Thanh',
    'audio.master': 'Chinh',
    'audio.busA': 'Kenh A',
    'audio.busB': 'Kenh B',
    'audio.busC': 'Kenh C',
    'audio.mute': 'Tat tieng',
    'audio.solo': 'Solo',
    'audio.afv': 'AFV',
    'audio.pan': 'Can bang',
    'audio.volume': 'Am luong',
    'audio.headphones': 'Tai nghe',

    // Overlays
    'overlay.title': 'Lop phu',
    'overlay.channel': 'LPH',
    'overlay.stinger': 'Stinger',
    'overlay.on': 'BAT',
    'overlay.off': 'TAT',

    // Recording
    'recording.start': 'Bat dau ghi hinh',
    'recording.stop': 'Dung ghi hinh',
    'recording.pause': 'Tam dung',
    'recording.resume': 'Tiep tuc',
    'recording.status': 'Dang ghi',
    'recording.settings': 'Cai dat ghi hinh',
    'recording.format': 'Dinh dang',
    'recording.codec': 'Codec',
    'recording.quality': 'Chat luong',
    'recording.outputDir': 'Thu muc xuat',

    // Streaming
    'streaming.start': 'Bat dau phat',
    'streaming.stop': 'Dung phat',
    'streaming.status': 'Truc tiep',
    'streaming.settings': 'Cai dat phat',
    'streaming.service': 'Dich vu',
    'streaming.url': 'URL phat',
    'streaming.key': 'Ma phat',
    'streaming.destination': 'Dich',

    // MultiView
    'multiview.title': 'Da man hinh',
    'multiview.layout': 'Bo cuc',
    'multiview.preview': 'Xem truoc',
    'multiview.program': 'Chuong trinh',

    // Settings
    'settings.title': 'Cai dat',
    'settings.general': 'Chung',
    'settings.video': 'Video',
    'settings.audio': 'Am thanh',
    'settings.recording': 'Ghi hinh',
    'settings.streaming': 'Phat truc tiep',
    'settings.shortcuts': 'Phim tat',
    'settings.language': 'Ngon ngu',
    'settings.theme': 'Giao dien',
    'settings.resolution': 'Do phan giai',
    'settings.framerate': 'Toc do khung hinh',
    'settings.apply': 'Ap dung',
    'settings.cancel': 'Huy',
    'settings.save': 'Luu',

    // Status bar
    'status.fps': 'FPS',
    'status.cpu': 'CPU',
    'status.gpu': 'GPU',
    'status.recording': 'GHI',
    'status.streaming': 'TRUC TIEP',
    'status.resolution': 'Do phan giai',

    // General
    'general.ok': 'Dong y',
    'general.cancel': 'Huy',
    'general.apply': 'Ap dung',
    'general.close': 'Dong',
    'general.delete': 'Xoa',
    'general.rename': 'Doi ten',
    'general.loading': 'Dang tai...',
    'general.error': 'Loi',
    'general.success': 'Thanh cong',
    'general.confirm': 'Xac nhan',
    'general.yes': 'Co',
    'general.no': 'Khong'
  }
};

class I18n {
  constructor() {
    this._locale = 'en';
    this._listeners = new Set();
  }

  /**
   * Get current locale
   */
  get locale() {
    return this._locale;
  }

  /**
   * Set locale
   */
  set locale(lang) {
    if (translations[lang]) {
      this._locale = lang;
      this._notifyListeners();
      document.documentElement.lang = lang;
    }
  }

  /**
   * Translate a key
   * @param {string} key - Translation key
   * @param {object} [params] - Interpolation parameters
   * @returns {string} Translated string
   */
  t(key, params = {}) {
    let text = translations[this._locale]?.[key] || translations.en[key] || key;

    // Parameter interpolation
    for (const [param, value] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${param}\\}`, 'g'), value);
    }

    return text;
  }

  /**
   * Get available locales
   */
  getLocales() {
    return Object.keys(translations);
  }

  /**
   * Listen for locale changes
   */
  onChange(callback) {
    this._listeners.add(callback);
    return () => this._listeners.delete(callback);
  }

  /**
   * Notify listeners of locale change
   */
  _notifyListeners() {
    for (const cb of this._listeners) {
      try { cb(this._locale); } catch (e) { console.error('i18n listener error:', e); }
    }
  }

  /**
   * Toggle between EN and VI
   */
  toggle() {
    this.locale = this._locale === 'en' ? 'vi' : 'en';
  }
}

const i18n = new I18n();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { I18n, i18n, translations };
} else {
  window.VStudio = window.VStudio || {};
  window.VStudio.i18n = i18n;
  window.VStudio.I18n = I18n;
}
