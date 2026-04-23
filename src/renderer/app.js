/**
 * VStudio - Main Application Bootstrap
 * Initializes all modules and wires up the UI
 */
(function() {
  'use strict';

  // Grab globals
  const { store } = window.VStudio;
  const { eventBus } = window.VStudio;
  const { i18n } = window.VStudio;
  const { Utils, INPUT_TYPES, EVENTS, TRANSITION_TYPES } = window.VStudio;
  const { InputManager } = window.VStudio;
  const { Compositor } = window.VStudio;
  const { TransitionManager } = window.VStudio;
  const { AudioEngine } = window.VStudio;
  const { OverlayManager } = window.VStudio;
  const { ShortcutManager } = window.VStudio;

  // ===== Module Instances =====
  const inputManager = new InputManager(store, eventBus);
  const compositor = new Compositor(store, eventBus, inputManager);
  const transitionManager = new TransitionManager(store, eventBus, compositor);
  const audioEngine = new AudioEngine(store, eventBus);
  const overlayManager = new OverlayManager(store, eventBus);
  const shortcutManager = new ShortcutManager(store, eventBus);

  // ===== App State =====
  let isRecording = false;
  let isStreaming = false;
  let recordingStartTime = 0;
  let streamingStartTime = 0;
  let mediaRecorder = null;
  let recordedChunks = [];

  // ===== DOM References =====
  const $ = (id) => document.getElementById(id);
  const $$ = (sel) => document.querySelectorAll(sel);

  // ===== Initialize Application =====
  async function init() {
    console.log('VStudio initializing...');
    console.log('electronAPI available:', !!window.electronAPI);
    if (window.electronAPI) {
      console.log('electronAPI methods:', Object.keys(window.electronAPI).join(', '));
    } else {
      console.warn('WARNING: window.electronAPI is undefined - file dialogs will use HTML5 fallback');
    }

    try {
      // Init compositor
      const previewCanvas = $('preview-canvas');
      const programCanvas = $('program-canvas');
      if (previewCanvas && programCanvas) {
        compositor.init(previewCanvas, programCanvas);
        compositor.start();
        console.log('[OK] Compositor initialized');
      } else {
        console.error('[FAIL] Canvas elements not found');
      }
    } catch (e) {
      console.error('[FAIL] Compositor init:', e);
    }

    // Init shortcuts
    try {
      shortcutManager.init(getShortcutActions());
      console.log('[OK] ShortcutManager initialized');
    } catch (e) {
      console.error('[FAIL] ShortcutManager init:', e);
    }

    // Setup UI event listeners
    try {
      setupTitlebar();
      setupToolbar();
      setupTransitionPanel();
      setupInputPanel();
      setupAudioPanel();
      setupOverlayButtons();
      setupContextMenu();
      setupStatusBar();
      console.log('[OK] UI event listeners set up');
    } catch (e) {
      console.error('[FAIL] UI setup:', e);
    }

    // Setup store listeners
    try {
      setupStoreListeners();
      console.log('[OK] Store listeners set up');
    } catch (e) {
      console.error('[FAIL] Store listeners:', e);
    }

    // Setup i18n
    try {
      setupI18n();
      console.log('[OK] i18n initialized');
    } catch (e) {
      console.error('[FAIL] i18n:', e);
    }

    // Add a default color input (black background)
    try {
      await inputManager.addInput('color', { name: 'Black', color: '#000000' });
      console.log('[OK] Default input added');
    } catch (e) {
      console.error('[FAIL] Default input:', e);
    }

    // Init audio (deferred - AudioContext needs user gesture)
    // Start with a lazy init approach
    document.addEventListener('click', async () => {
      if (!audioEngine._initialized) {
        try {
          await audioEngine.init();
          await audioEngine.resume();
          console.log('[OK] AudioEngine initialized on user click');
        } catch (e) {
          console.error('[FAIL] AudioEngine:', e);
        }
      }
    }, { once: true });

    // Setup BroadcastChannel for External Output and MultiView
    try {
      setupExternalBroadcast();
    } catch (e) {
      console.error('[FAIL] External broadcast:', e);
    }

    console.log('VStudio ready!');
  }

  // ===== External Output Broadcast =====
  function setupExternalBroadcast() {
    const programBC = new BroadcastChannel('vstudio-program');
    const multiviewBC = new BroadcastChannel('vstudio-multiview');
    const programCanvas = $('program-canvas');

    // Broadcast program frame every ~33ms (30fps) to external output
    let lastBroadcast = 0;
    const BROADCAST_INTERVAL = 33; // ~30fps

    function broadcastFrame() {
      const now = performance.now();
      if (now - lastBroadcast >= BROADCAST_INTERVAL && programCanvas) {
        try {
          const bitmap = programCanvas.toDataURL('image/jpeg', 0.7);
          programBC.postMessage({ type: 'frame', bitmap });

          // Also send multiview data
          const inputs = inputManager.getAllInputs();
          const previewId = store.get('preview.inputId');
          const programId = store.get('program.inputId');

          const cells = [
            { label: 'PROGRAM', bitmap, tally: 'program' },
            { label: 'PREVIEW', bitmap: null, tally: 'preview' }
          ];

          // Add input thumbnails
          inputs.slice(0, 14).forEach((inp, i) => {
            cells.push({
              label: inp.name,
              tally: inp.id === programId ? 'program' : inp.id === previewId ? 'preview' : null
            });
          });

          multiviewBC.postMessage({ type: 'update', cells });
        } catch (e) {
          // Canvas tainted or unavailable
        }
        lastBroadcast = now;
      }
      requestAnimationFrame(broadcastFrame);
    }
    requestAnimationFrame(broadcastFrame);
  }

  // ===== Titlebar =====
  function setupTitlebar() {
    $('btn-minimize')?.addEventListener('click', () => {
      if (window.electronAPI) window.electronAPI.minimize();
    });
    $('btn-maximize')?.addEventListener('click', () => {
      if (window.electronAPI) window.electronAPI.maximize();
    });
    $('btn-close')?.addEventListener('click', () => {
      if (window.electronAPI) window.electronAPI.quit();
    });

    // Language toggle
    $('lang-toggle')?.addEventListener('click', () => {
      i18n.toggle();
      $('lang-toggle').textContent = i18n.locale.toUpperCase();
    });

    // Menu items
    $$('.titlebar-menu-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const menu = e.target.dataset.menu;
        showMenu(menu, e.target);
      });
    });
  }

  // ===== Toolbar =====
  function setupToolbar() {
    $('btn-add-input')?.addEventListener('click', showAddInputDialog);
    $('btn-add-input-2')?.addEventListener('click', showAddInputDialog);

    // Quick microphone button
    $('btn-add-mic')?.addEventListener('click', async () => {
      try {
        showToast('Requesting microphone access...', 'info');
        await inputManager.addInput('microphone', {});
        showToast('Microphone added successfully', 'success');
      } catch (err) {
        showToast('Microphone error: ' + err.message, 'error');
      }
    });

    $('btn-record')?.addEventListener('click', toggleRecording);
    $('btn-stream')?.addEventListener('click', toggleStreaming);

    $('btn-external')?.addEventListener('click', () => {
      if (window.electronAPI) window.electronAPI.openExternal(1);
    });

    $('btn-multiview')?.addEventListener('click', () => {
      if (window.electronAPI) window.electronAPI.openMultiview();
    });

    $('btn-snapshot')?.addEventListener('click', takeSnapshot);

    $('btn-settings')?.addEventListener('click', showSettingsDialog);
  }

  // ===== Transition Panel =====
  function setupTransitionPanel() {
    $('btn-cut')?.addEventListener('click', () => transitionManager.cut());
    $('btn-auto')?.addEventListener('click', () => transitionManager.auto());
    $('btn-ftb')?.addEventListener('click', () => fadeToBlack());

    // Transition type buttons
    $$('.transition-type-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.transition-type-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        transitionManager.setType(btn.dataset.type);
      });
    });

    // Duration input
    $('transition-duration')?.addEventListener('change', (e) => {
      transitionManager.setDuration(parseInt(e.target.value) || 500);
    });

    // T-Bar drag
    setupTBar();
  }

  // ===== T-Bar =====
  function setupTBar() {
    const track = $('tbar-track');
    const thumb = $('tbar-thumb');
    if (!track || !thumb) return;

    let dragging = false;

    const getPosition = (e) => {
      const rect = track.getBoundingClientRect();
      const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
      return Math.max(0, Math.min(1, y / rect.height));
    };

    const onStart = (e) => {
      dragging = true;
      e.preventDefault();
    };

    const onMove = (e) => {
      if (!dragging) return;
      const pos = getPosition(e);
      thumb.style.top = `${pos * (track.clientHeight - thumb.clientHeight)}px`;
      transitionManager.setTBarPosition(pos);
    };

    const onEnd = () => {
      dragging = false;
    };

    thumb.addEventListener('mousedown', onStart);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onEnd);
  }

  // ===== Input Panel =====
  function setupInputPanel() {
    // Input list click handling (delegation)
    $('input-list')?.addEventListener('click', (e) => {
      const item = e.target.closest('.input-item');
      if (!item) return;

      const inputId = parseInt(item.dataset.inputId);
      if (isNaN(inputId)) return;

      // Left click = send to preview
      selectInputToPreview(inputId);
    });

    // Right click for context menu
    $('input-list')?.addEventListener('contextmenu', (e) => {
      const item = e.target.closest('.input-item');
      if (!item) return;
      e.preventDefault();

      const inputId = parseInt(item.dataset.inputId);
      showInputContextMenu(inputId, e.clientX, e.clientY);
    });

    // Double click = send to program
    $('input-list')?.addEventListener('dblclick', (e) => {
      const item = e.target.closest('.input-item');
      if (!item) return;

      const inputId = parseInt(item.dataset.inputId);
      selectInputToProgram(inputId);
    });
  }

  // ===== Audio Panel =====
  function setupAudioPanel() {
    // Toggle audio panel
    $('audio-panel-header')?.addEventListener('click', () => {
      const panel = $('audio-panel');
      panel.classList.toggle('collapsed');
      const icon = panel.querySelector('.collapse-icon');
      if (icon) icon.classList.toggle('collapsed');
    });

    // Master fader
    $('master-fader')?.addEventListener('input', (e) => {
      const volume = e.target.value / 100;
      audioEngine.setMasterVolume(volume);
      $('master-db').textContent = `${(Utils.gainToDb(volume)).toFixed(1)} dB`;
    });

    // Master mute
    $('master-mute')?.addEventListener('click', (e) => {
      const muted = !store.get('audio.master.muted');
      audioEngine.setMasterMute(muted);
      e.target.classList.toggle('active', muted);
    });
  }

  // ===== Overlay Buttons =====
  function setupOverlayButtons() {
    for (let i = 0; i < 4; i++) {
      const btn = $(`ovl-btn-${i}`);
      if (!btn) continue;

      btn.addEventListener('click', () => {
        overlayManager.toggleOverlay(i);
        updateOverlayButtons();
      });

      // Right-click to assign input
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        showOverlayAssignMenu(i, e.clientX, e.clientY);
      });
    }
  }

  // ===== Context Menu =====
  let _contextMenuJustOpened = false;

  function setupContextMenu() {
    // Close context menu on left click anywhere (but not immediately after opening)
    document.addEventListener('mousedown', (e) => {
      if (_contextMenuJustOpened) {
        _contextMenuJustOpened = false;
        return;
      }
      const existing = document.querySelector('.context-menu');
      if (existing && !existing.contains(e.target)) {
        existing.remove();
      }
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelector('.context-menu')?.remove();
      }
    });
  }

  // ===== Input Context Menu =====
  function showInputContextMenu(inputId, x, y) {
    // Remove existing context menu
    document.querySelector('.context-menu')?.remove();

    const input = inputManager.getInput(inputId);
    if (!input) return;

    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;

    const menuItems = [];

    // Play/Pause for video/audio
    if (input.type === 'video' || input.type === 'audio') {
      const isPlaying = input.state === 'playing';
      menuItems.push({ label: isPlaying ? '\u23F8 Pause' : '\u25B6 Play', action: () => {
        inputManager.togglePlayback(inputId);
        renderInputList();
      }});
      menuItems.push({ label: '\u21BA Restart', action: () => {
        inputManager.seekInput(inputId, 0);
        if (input.state !== 'playing') inputManager.togglePlayback(inputId);
        renderInputList();
      }});
      menuItems.push({ separator: true });
    }

    menuItems.push({ label: 'Send to Preview', action: () => selectInputToPreview(inputId) });
    menuItems.push({ label: 'Send to Program', action: () => selectInputToProgram(inputId) });
    menuItems.push({ separator: true });
    menuItems.push({ label: 'Remove', className: 'danger', action: () => {
      inputManager.removeInput(inputId);
      renderInputList();
    }});

    menuItems.forEach(item => {
      if (item.separator) {
        const sep = document.createElement('div');
        sep.className = 'context-menu-separator';
        menu.appendChild(sep);
      } else {
        const el = document.createElement('div');
        el.className = `context-menu-item${item.className ? ' ' + item.className : ''}`;
        el.textContent = item.label;
        el.addEventListener('mousedown', (e) => {
          e.stopPropagation();
          e.preventDefault();
        });
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          menu.remove();
          item.action();
        });
        menu.appendChild(el);
      }
    });

    // Prevent the menu itself from being closed by the mousedown handler
    menu.addEventListener('mousedown', (e) => {
      e.stopPropagation();
    });

    document.body.appendChild(menu);
    _contextMenuJustOpened = true;

    // Adjust position if off-screen
    const rect = menu.getBoundingClientRect();
    if (rect.right > window.innerWidth) menu.style.left = `${window.innerWidth - rect.width - 5}px`;
    if (rect.bottom > window.innerHeight) menu.style.top = `${window.innerHeight - rect.height - 5}px`;
  }

  // ===== Status Bar =====
  function setupStatusBar() {
    // Update time every second
    setInterval(() => {
      const now = new Date();
      const time = now.toLocaleTimeString();
      const el = $('status-time');
      if (el) el.textContent = time;

      // Update recording timer
      if (isRecording) {
        const elapsed = Date.now() - recordingStartTime;
        const recTime = $('status-rec-time');
        if (recTime) recTime.textContent = Utils.formatTime(elapsed);
      }

      // Update streaming timer
      if (isStreaming) {
        const elapsed = Date.now() - streamingStartTime;
        const streamTime = $('status-stream-time');
        if (streamTime) streamTime.textContent = Utils.formatTime(elapsed);
      }
    }, 1000);
  }

  // ===== Store Listeners =====
  function setupStoreListeners() {
    // FPS updates
    eventBus.on('compositor:frame', (data) => {
      const el = $('status-fps');
      if (el) el.textContent = data.fps;
    });

    // Input changes
    eventBus.on('input:added', () => renderInputList());
    eventBus.on('input:removed', () => renderInputList());
    eventBus.on('input:updated', () => renderInputList());

    // Preview/Program changes
    eventBus.on('preview:changed', (id) => {
      updatePreviewLabel(id);
      renderInputList();
    });
    eventBus.on('program:changed', (id) => {
      updateProgramLabel(id);
      renderInputList();
    });

    // Transition events
    eventBus.on('transition:start', () => {
      $('btn-auto')?.classList.add('active-transition');
    });
    eventBus.on('transition:end', () => {
      $('btn-auto')?.classList.remove('active-transition');
    });

    // Audio level updates
    eventBus.on('audio:level-update', updateAudioMeters);

    // Overlay changes
    store.on('overlays.channels', () => updateOverlayButtons());
  }

  // ===== i18n Setup =====
  function setupI18n() {
    const updateTexts = () => {
      $$('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        el.textContent = i18n.t(key);
      });
    };

    i18n.onChange(updateTexts);
    updateTexts();
  }

  // ===== Render Input List =====
  function renderInputList() {
    const list = $('input-list');
    if (!list) return;

    const inputs = inputManager.getAllInputs();
    const previewId = store.get('preview.inputId');
    const programId = store.get('program.inputId');
    const empty = $('input-empty');

    if (inputs.length === 0) {
      list.innerHTML = '';
      if (empty) {
        list.appendChild(empty);
        empty.style.display = '';
      }
      return;
    }

    if (empty) empty.style.display = 'none';

    // Build input items
    const fragment = document.createDocumentFragment();

    inputs.forEach((input, index) => {
      const item = document.createElement('div');
      item.className = 'input-item';
      item.dataset.inputId = input.id;

      if (input.id === previewId) item.classList.add('preview-active');
      if (input.id === programId) item.classList.add('program-active');

      // Thumbnail
      const thumb = document.createElement('div');
      thumb.className = 'input-thumb';

      const canvas = document.createElement('canvas');
      canvas.width = 280;
      canvas.height = 140;
      compositor.renderThumbnail(input.id, canvas);
      thumb.appendChild(canvas);

      // Input number
      const numBadge = document.createElement('span');
      numBadge.className = 'input-number';
      numBadge.textContent = index + 1;
      thumb.appendChild(numBadge);

      // Type badge
      const typeBadge = document.createElement('span');
      typeBadge.className = 'input-type-badge';
      typeBadge.textContent = input.type;
      thumb.appendChild(typeBadge);

      // Duration (for video/audio)
      if (input.duration > 0) {
        const dur = document.createElement('span');
        dur.className = 'input-duration';
        dur.textContent = Utils.formatTime(input.duration);
        thumb.appendChild(dur);
      }

      // Play/Pause button overlay for video/audio
      if (input.type === 'video' || input.type === 'audio') {
        const playBtn = document.createElement('button');
        playBtn.className = 'input-play-btn';
        playBtn.textContent = input.state === 'playing' ? '||' : '\u25B6';
        playBtn.title = input.state === 'playing' ? 'Pause' : 'Play';
        playBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          inputManager.togglePlayback(input.id);
          renderInputList();
        });
        thumb.appendChild(playBtn);
      }

      item.appendChild(thumb);

      // Info
      const info = document.createElement('div');
      info.className = 'input-info';
      const name = document.createElement('span');
      name.className = 'input-name';
      name.textContent = input.name;
      info.appendChild(name);

      const meta = document.createElement('span');
      meta.className = 'input-meta';
      if (input.type === 'video' || input.type === 'audio') {
        meta.textContent = input.state === 'playing' ? `Playing - ${input.width}x${input.height}` : `Paused - ${input.width}x${input.height}`;
      } else {
        meta.textContent = `${input.width}x${input.height}`;
      }
      info.appendChild(meta);

      item.appendChild(info);

      // Tally indicator
      const tally = document.createElement('div');
      tally.className = 'tally-indicator';
      item.appendChild(tally);

      fragment.appendChild(item);
    });

    // Keep the empty placeholder but hidden
    list.innerHTML = '';
    list.appendChild(fragment);
  }

  // ===== Update Labels =====
  function updatePreviewLabel(inputId) {
    const el = $('preview-source-name');
    if (!el) return;
    const input = inputManager.getInput(inputId);
    el.textContent = input ? input.name : 'No Source';
  }

  function updateProgramLabel(inputId) {
    const el = $('program-source-name');
    if (!el) return;
    const input = inputManager.getInput(inputId);
    el.textContent = input ? input.name : 'No Source';
  }

  // ===== Select Input =====
  function selectInputToPreview(inputId) {
    const inputs = inputManager.getAllInputs();
    const index = inputs.findIndex(i => i.id === inputId);
    store.set('preview.inputId', inputId);
    store.set('preview.inputIndex', index);
    eventBus.emit('preview:changed', inputId);
  }

  function selectInputToProgram(inputId) {
    const inputs = inputManager.getAllInputs();
    const index = inputs.findIndex(i => i.id === inputId);

    // Direct cut to program without transition
    store.set('program.inputId', inputId);
    store.set('program.inputIndex', index);
    eventBus.emit('program:changed', inputId);
  }

  // ===== Audio Meters Update =====
  function updateAudioMeters(data) {
    if (!data) return;

    // Master meters
    const masterL = $('master-meter-l');
    const masterR = $('master-meter-r');
    if (masterL && data.master) {
      const fill = masterL.querySelector('.audio-meter-fill');
      if (fill) fill.style.height = `${Math.max(0, (data.master.left + 60) / 60 * 100)}%`;
    }
    if (masterR && data.master) {
      const fill = masterR.querySelector('.audio-meter-fill');
      if (fill) fill.style.height = `${Math.max(0, (data.master.right + 60) / 60 * 100)}%`;
    }
  }

  // ===== Overlay Buttons Update =====
  function updateOverlayButtons() {
    const channels = store.get('overlays.channels') || [];
    channels.forEach((ch, i) => {
      const btn = $(`ovl-btn-${i}`);
      if (!btn) return;
      btn.classList.toggle('active', ch.active);
      const status = btn.querySelector('.ovl-status');
      if (status) {
        status.textContent = ch.active ? 'ON' : 'OFF';
      }
    });
  }

  // ===== Add Input Dialog =====
  function showAddInputDialog() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'add-input-modal';

    const inputTypes = [
      { type: 'camera', icon: '\u{1F3A5}', iconClass: 'camera', label: i18n.t('input.camera') },
      { type: 'video', icon: '\u{1F3AC}', iconClass: 'video', label: i18n.t('input.video') },
      { type: 'image', icon: '\u{1F5BC}', iconClass: 'image', label: i18n.t('input.image') },
      { type: 'audio', icon: '\u{1F3B5}', iconClass: 'audio', label: i18n.t('input.audio') },
      { type: 'color', icon: '\u{1F3A8}', iconClass: 'color', label: i18n.t('input.color') },
      { type: 'screen', icon: '\u{1F5A5}', iconClass: 'screen', label: i18n.t('input.screen') },
      { type: 'title', icon: '\u{1F524}', iconClass: 'title', label: i18n.t('input.title') },
      { type: 'browser', icon: '\u{1F310}', iconClass: 'browser', label: i18n.t('input.browser') },
      { type: 'ndi', icon: '\u{1F4E1}', iconClass: 'ndi', label: i18n.t('input.ndi') },
      { type: 'microphone', icon: '\u{1F3A4}', iconClass: 'audio', label: 'Microphone' }
    ];

    overlay.innerHTML = `
      <div class="modal add-input-dialog">
        <div class="modal-header">
          <h2>${i18n.t('input.add')}</h2>
          <button class="btn btn-icon modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="add-input-grid">
            ${inputTypes.map(t => `
              <div class="add-input-option" data-type="${t.type}">
                <div class="icon ${t.iconClass}">${t.icon}</div>
                <span class="label">${t.label}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Close button
    overlay.querySelector('.modal-close')?.addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });

    // Input type click
    overlay.querySelectorAll('.add-input-option').forEach(option => {
      option.addEventListener('click', async () => {
        const type = option.dataset.type;
        overlay.remove();
        await handleAddInput(type);
      });
    });
  }

  // ===== File Picker Helper =====
  // Tries Electron dialog first, falls back to HTML5 <input type="file">
  async function pickAndAddFile(inputType, electronFilter, htmlAccept) {
    if (window.electronAPI && window.electronAPI.openFile) {
      try {
        const result = await window.electronAPI.openFile({
          filters: [electronFilter]
        });
        if (!result.canceled && result.filePaths?.length > 0) {
          showToast(`Loading ${inputType}...`, 'info');
          await inputManager.addInput(inputType, { filePath: result.filePaths[0] });
          showToast(`${inputType} added successfully`, 'success');
          return;
        }
        // User canceled the dialog
        return;
      } catch (err) {
        console.warn('Electron file dialog failed, falling back to HTML5:', err);
      }
    }

    // Fallback: use HTML5 file input
    console.log('Using HTML5 file picker (electronAPI not available or failed)');
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = htmlAccept;
      input.style.display = 'none';
      document.body.appendChild(input);

      input.addEventListener('change', async () => {
        if (input.files && input.files.length > 0) {
          const file = input.files[0];
          const fileUrl = URL.createObjectURL(file);
          showToast(`Loading ${inputType}: ${file.name}...`, 'info');
          try {
            await inputManager.addInput(inputType, {
              filePath: fileUrl,
              name: file.name,
              objectUrl: true
            });
            showToast(`${inputType} added: ${file.name}`, 'success');
          } catch (err) {
            showToast(`Error loading ${inputType}: ${err.message}`, 'error');
          }
        }
        document.body.removeChild(input);
        resolve();
      });

      input.addEventListener('cancel', () => {
        document.body.removeChild(input);
        resolve();
      });

      input.click();
    });
  }

  // ===== Handle Add Input =====
  async function handleAddInput(type) {
    try {
      switch (type) {
        case 'camera':
          showToast('Requesting camera access...', 'info');
          await inputManager.addInput('camera', {});
          showToast('Camera added successfully', 'success');
          break;

        case 'video':
          await pickAndAddFile('video',
            { name: 'Video Files', extensions: ['mp4', 'avi', 'mov', 'mkv', 'wmv', 'flv', 'webm'] },
            'video/*'
          );
          break;

        case 'image':
          await pickAndAddFile('image',
            { name: 'Image Files', extensions: ['jpg', 'jpeg', 'png', 'bmp', 'gif', 'webp'] },
            'image/*'
          );
          break;

        case 'audio':
          await pickAndAddFile('audio',
            { name: 'Audio Files', extensions: ['mp3', 'wav', 'aac', 'ogg', 'flac'] },
            'audio/*'
          );
          break;

        case 'color':
          showColorInputDialog();
          break;

        case 'screen':
          showToast('Requesting screen capture...', 'info');
          await inputManager.addInput('screen', {});
          showToast('Screen capture added', 'success');
          break;

        case 'title':
          showTitleInputDialog();
          break;

        case 'browser':
          showBrowserInputDialog();
          break;

        case 'ndi':
          await inputManager.addInput('ndi', { sourceName: 'NDI Source' });
          showToast('NDI source added (simulated)', 'info');
          break;

        case 'microphone':
          showToast('Requesting microphone access...', 'info');
          await inputManager.addInput('microphone', {});
          showToast('Microphone added successfully', 'success');
          break;

        default:
          await inputManager.addInput('color', { name: type, color: '#333333' });
      }
    } catch (err) {
      console.error('Add input error:', err);
      showToast(`Error: ${err.message}`, 'error');
    }
  }

  // ===== Color Input Dialog =====
  function showColorInputDialog() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    overlay.innerHTML = `
      <div class="modal" style="min-width:400px">
        <div class="modal-header">
          <h2>Add Color</h2>
          <button class="btn btn-icon modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>Name</label>
            <input type="text" id="color-name" value="Color" placeholder="Input name">
          </div>
          <div class="form-group">
            <label>Color</label>
            <input type="color" id="color-value" value="#0000ff" style="width:100%;height:40px">
          </div>
          <div class="form-group">
            <label>Gradient End (optional)</label>
            <input type="color" id="color-gradient" value="#000000" style="width:100%;height:40px">
          </div>
          <div class="form-group">
            <label>
              <input type="checkbox" id="color-use-gradient"> Enable Gradient
            </label>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="color-add-btn">Add</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    overlay.querySelector('.modal-close')?.addEventListener('click', () => overlay.remove());
    overlay.querySelector('.modal-cancel')?.addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

    overlay.querySelector('#color-add-btn')?.addEventListener('click', async () => {
      const name = overlay.querySelector('#color-name').value || 'Color';
      const color = overlay.querySelector('#color-value').value;
      const useGradient = overlay.querySelector('#color-use-gradient').checked;
      const gradientEnd = useGradient ? overlay.querySelector('#color-gradient').value : null;

      await inputManager.addInput('color', {
        name, color, gradientEnd,
        gradientType: useGradient ? 'linear' : 'solid'
      });
      overlay.remove();
    });
  }

  // ===== Title Input Dialog =====
  function showTitleInputDialog() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    overlay.innerHTML = `
      <div class="modal" style="min-width:500px">
        <div class="modal-header">
          <h2>Add Title</h2>
          <button class="btn btn-icon modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>Text</label>
            <textarea id="title-text" rows="3" style="resize:vertical">Title Text</textarea>
          </div>
          <div class="form-row">
            <div class="form-group" style="flex:1">
              <label>Font Size</label>
              <input type="number" id="title-fontsize" value="64" min="8" max="400">
            </div>
            <div class="form-group" style="flex:1">
              <label>Font Color</label>
              <input type="color" id="title-color" value="#ffffff">
            </div>
          </div>
          <div class="form-group">
            <label>Background Color</label>
            <div class="form-row">
              <input type="color" id="title-bg" value="#000000">
              <label><input type="checkbox" id="title-transparent" checked> Transparent</label>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="title-add-btn">Add</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    overlay.querySelector('.modal-close')?.addEventListener('click', () => overlay.remove());
    overlay.querySelector('.modal-cancel')?.addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

    overlay.querySelector('#title-add-btn')?.addEventListener('click', async () => {
      const text = overlay.querySelector('#title-text').value || 'Title';
      const fontSize = parseInt(overlay.querySelector('#title-fontsize').value) || 64;
      const fontColor = overlay.querySelector('#title-color').value;
      const transparent = overlay.querySelector('#title-transparent').checked;
      const bgColor = transparent ? 'transparent' : overlay.querySelector('#title-bg').value;

      await inputManager.addInput('title', { text, fontSize, fontColor, bgColor });
      overlay.remove();
    });
  }

  // ===== Browser Input Dialog =====
  function showBrowserInputDialog() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    overlay.innerHTML = `
      <div class="modal" style="min-width:450px">
        <div class="modal-header">
          <h2>Add Web Browser</h2>
          <button class="btn btn-icon modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>URL</label>
            <input type="url" id="browser-url" value="https://www.google.com" placeholder="https://...">
          </div>
          <div class="form-row">
            <div class="form-group" style="flex:1">
              <label>Width</label>
              <input type="number" id="browser-width" value="1920" min="320" max="3840">
            </div>
            <div class="form-group" style="flex:1">
              <label>Height</label>
              <input type="number" id="browser-height" value="1080" min="240" max="2160">
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="browser-add-btn">Add</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    overlay.querySelector('.modal-close')?.addEventListener('click', () => overlay.remove());
    overlay.querySelector('.modal-cancel')?.addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

    overlay.querySelector('#browser-add-btn')?.addEventListener('click', async () => {
      const url = overlay.querySelector('#browser-url').value || 'about:blank';
      const width = parseInt(overlay.querySelector('#browser-width').value) || 1920;
      const height = parseInt(overlay.querySelector('#browser-height').value) || 1080;

      await inputManager.addInput('browser', { url, width, height });
      overlay.remove();
    });
  }

  // ===== Input Context Menu =====
  function showInputContextMenu(inputId, x, y) {
    const menu = $('context-menu');
    if (!menu) return;

    const input = inputManager.getInput(inputId);
    if (!input) return;

    const previewId = store.get('preview.inputId');
    const programId = store.get('program.inputId');

    menu.innerHTML = `
      <div class="context-menu-item" data-action="preview">${i18n.t('input.preview')}</div>
      <div class="context-menu-item" data-action="program">${i18n.t('input.program')}</div>
      <div class="context-menu-separator"></div>
      <div class="context-menu-item" data-action="rename">${i18n.t('input.rename')}</div>
      <div class="context-menu-item" data-action="duplicate">${i18n.t('input.duplicate')}</div>
      <div class="context-menu-separator"></div>
      <div class="context-menu-item" data-action="overlay1">Set as Overlay 1</div>
      <div class="context-menu-item" data-action="overlay2">Set as Overlay 2</div>
      <div class="context-menu-item" data-action="overlay3">Set as Overlay 3</div>
      <div class="context-menu-item" data-action="overlay4">Set as Overlay 4</div>
      <div class="context-menu-separator"></div>
      <div class="context-menu-item danger" data-action="remove">${i18n.t('input.remove')}</div>
    `;

    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
    menu.classList.remove('hidden');

    // Ensure menu stays within viewport
    requestAnimationFrame(() => {
      const rect = menu.getBoundingClientRect();
      if (rect.right > window.innerWidth) menu.style.left = `${window.innerWidth - rect.width - 5}px`;
      if (rect.bottom > window.innerHeight) menu.style.top = `${window.innerHeight - rect.height - 5}px`;
    });

    menu.querySelectorAll('.context-menu-item').forEach(item => {
      item.addEventListener('click', () => {
        const action = item.dataset.action;
        menu.classList.add('hidden');

        switch (action) {
          case 'preview': selectInputToPreview(inputId); break;
          case 'program': selectInputToProgram(inputId); break;
          case 'rename': renameInput(inputId); break;
          case 'duplicate': duplicateInput(inputId); break;
          case 'overlay1': overlayManager.setOverlayInput(0, inputId); break;
          case 'overlay2': overlayManager.setOverlayInput(1, inputId); break;
          case 'overlay3': overlayManager.setOverlayInput(2, inputId); break;
          case 'overlay4': overlayManager.setOverlayInput(3, inputId); break;
          case 'remove': inputManager.removeInput(inputId); break;
        }
      });
    });
  }

  // ===== Overlay Assign Menu =====
  function showOverlayAssignMenu(channelIndex, x, y) {
    const menu = $('context-menu');
    if (!menu) return;

    const inputs = inputManager.getAllInputs();
    if (inputs.length === 0) return;

    menu.innerHTML = inputs.map(inp => `
      <div class="context-menu-item" data-input-id="${inp.id}">${inp.name}</div>
    `).join('') + `
      <div class="context-menu-separator"></div>
      <div class="context-menu-item" data-input-id="none">Clear</div>
    `;

    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
    menu.classList.remove('hidden');

    menu.querySelectorAll('.context-menu-item').forEach(item => {
      item.addEventListener('click', () => {
        menu.classList.add('hidden');
        const id = item.dataset.inputId;
        if (id === 'none') {
          overlayManager.setOverlayInput(channelIndex, null);
        } else {
          overlayManager.setOverlayInput(channelIndex, parseInt(id));
        }
      });
    });
  }

  // ===== Rename Input =====
  function renameInput(inputId) {
    const input = inputManager.getInput(inputId);
    if (!input) return;

    const newName = prompt('Rename input:', input.name);
    if (newName && newName.trim()) {
      inputManager.updateInput(inputId, { name: newName.trim() });
    }
  }

  // ===== Duplicate Input =====
  async function duplicateInput(inputId) {
    const input = inputManager.getInput(inputId);
    if (!input) return;

    await inputManager.addInput(input.type, {
      ...input.config,
      name: `${input.name} (Copy)`
    });
  }

  // ===== Recording =====
  async function toggleRecording() {
    if (isRecording) {
      await stopRecording();
    } else {
      await startRecording();
    }
  }

  async function startRecording() {
    try {
      // Use MediaRecorder for in-browser recording
      const stream = compositor.getOutputStream(30);
      if (!stream) {
        showToast('Cannot capture output stream', 'error');
        return;
      }

      // Add audio stream if available
      if (audioEngine.audioContext && audioEngine.audioContext.state === 'running') {
        try {
          const audioDest = audioEngine.audioContext.createMediaStreamDestination();
          audioEngine.masterGain.connect(audioDest);
          const audioTrack = audioDest.stream.getAudioTracks()[0];
          if (audioTrack) stream.addTrack(audioTrack);
        } catch (e) {
          console.warn('Could not add audio to recording:', e);
        }
      }

      const options = { mimeType: 'video/webm;codecs=vp9' };
      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        options.mimeType = 'video/webm;codecs=vp8';
      }
      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        options.mimeType = 'video/webm';
      }

      recordedChunks = [];
      mediaRecorder = new MediaRecorder(stream, options);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunks.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(recordedChunks, { type: 'video/webm' });

        if (window.electronAPI) {
          const result = await window.electronAPI.saveFile({
            filters: [{ name: 'WebM Video', extensions: ['webm'] }],
            defaultPath: `VStudio_${new Date().toISOString().slice(0,19).replace(/[:.]/g,'-')}.webm`
          });
          if (!result.canceled && result.filePath) {
            // Chunked base64 conversion to avoid stack overflow for large files
            const buffer = await blob.arrayBuffer();
            const bytes = new Uint8Array(buffer);
            let base64 = '';
            const chunkSize = 32768;
            for (let i = 0; i < bytes.length; i += chunkSize) {
              const chunk = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
              base64 += String.fromCharCode.apply(null, chunk);
            }
            base64 = btoa(base64);
            await window.electronAPI.writeFile(result.filePath, base64);
            showToast(`Recording saved: ${result.filePath}`, 'success');
          }
        } else {
          // Browser fallback: download
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'VStudio_recording.webm';
          a.click();
          URL.revokeObjectURL(url);
        }
      };

      mediaRecorder.start(1000);
      isRecording = true;
      recordingStartTime = Date.now();
      updateProductionState();

      $('btn-record')?.classList.add('btn-recording');
      const recDot = $('status-rec-dot');
      if (recDot) recDot.style.display = '';

      showToast('Recording started', 'success');
    } catch (err) {
      showToast(`Recording error: ${err.message}`, 'error');
    }
  }

  async function stopRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    }

    isRecording = false;
    updateProductionState();
    $('btn-record')?.classList.remove('btn-recording');
    const recDot = $('status-rec-dot');
    if (recDot) recDot.style.display = 'none';

    showToast('Recording stopped', 'info');
  }

  // ===== Streaming =====
  async function toggleStreaming() {
    if (isStreaming) {
      isStreaming = false;
      updateProductionState();
      $('btn-stream')?.classList.remove('btn-streaming');
      const container = $('status-stream-container');
      if (container) container.style.display = 'none';

      if (window.electronAPI) {
        await window.electronAPI.stopStream();
      }
      showToast('Streaming stopped', 'info');
    } else {
      showStreamSettingsDialog();
    }
  }

  function showStreamSettingsDialog() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    overlay.innerHTML = `
      <div class="modal" style="min-width:500px">
        <div class="modal-header">
          <h2>${i18n.t('streaming.settings')}</h2>
          <button class="btn btn-icon modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>${i18n.t('streaming.service')}</label>
            <select id="stream-service">
              <option value="custom">Custom RTMP</option>
              <option value="youtube">YouTube</option>
              <option value="twitch">Twitch</option>
              <option value="facebook">Facebook</option>
            </select>
          </div>
          <div class="form-group">
            <label>${i18n.t('streaming.url')}</label>
            <input type="url" id="stream-url" value="" placeholder="rtmp://...">
          </div>
          <div class="form-group">
            <label>${i18n.t('streaming.key')}</label>
            <input type="text" id="stream-key" value="" placeholder="Stream key">
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn modal-cancel">Cancel</button>
          <button class="btn btn-danger" id="stream-start-btn">${i18n.t('streaming.start')}</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    overlay.querySelector('.modal-close')?.addEventListener('click', () => overlay.remove());
    overlay.querySelector('.modal-cancel')?.addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

    // Service presets
    overlay.querySelector('#stream-service')?.addEventListener('change', (e) => {
      const urls = {
        youtube: 'rtmp://a.rtmp.youtube.com/live2',
        twitch: 'rtmp://live.twitch.tv/app',
        facebook: 'rtmps://live-api-s.facebook.com:443/rtmp',
        custom: ''
      };
      overlay.querySelector('#stream-url').value = urls[e.target.value] || '';
    });

    overlay.querySelector('#stream-start-btn')?.addEventListener('click', async () => {
      const url = overlay.querySelector('#stream-url').value;
      const streamKey = overlay.querySelector('#stream-key').value;

      if (!url) {
        showToast('Please enter a stream URL', 'warning');
        return;
      }

      isStreaming = true;
      streamingStartTime = Date.now();
      updateProductionState();
      $('btn-stream')?.classList.add('btn-streaming');
      const container = $('status-stream-container');
      if (container) container.style.display = '';

      overlay.remove();

      if (window.electronAPI) {
        await window.electronAPI.startStream({ url, streamKey, index: 0 });
      }

      showToast('Streaming started', 'success');
    });
  }

  // ===== Snapshot =====
  function takeSnapshot() {
    const canvas = $('program-canvas');
    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (window.electronAPI) {
        // Save via Electron
        const reader = new FileReader();
        reader.onload = async () => {
          const result = await window.electronAPI.saveFile({
            filters: [{ name: 'PNG Image', extensions: ['png'] }],
            defaultPath: `VStudio_snapshot_${Date.now()}.png`
          });
          if (!result.canceled && result.filePath) {
            const base64 = reader.result.split(',')[1];
            await window.electronAPI.writeFile(result.filePath, base64);
            showToast('Snapshot saved', 'success');
          }
        };
        reader.readAsDataURL(blob);
      } else {
        // Browser fallback
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'snapshot.png';
        a.click();
        URL.revokeObjectURL(url);
      }
    }, 'image/png');
  }

  // ===== Settings Dialog =====
  function showSettingsDialog() {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    const resolution = store.get('app.resolution');

    overlay.innerHTML = `
      <div class="modal settings-dialog">
        <div class="modal-header">
          <h2>${i18n.t('settings.title')}</h2>
          <button class="btn btn-icon modal-close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="settings-layout">
            <div class="settings-sidebar">
              <div class="settings-nav-item active" data-tab="general">${i18n.t('settings.general')}</div>
              <div class="settings-nav-item" data-tab="video">${i18n.t('settings.video')}</div>
              <div class="settings-nav-item" data-tab="audio">${i18n.t('settings.audio')}</div>
              <div class="settings-nav-item" data-tab="recording">${i18n.t('settings.recording')}</div>
              <div class="settings-nav-item" data-tab="streaming">${i18n.t('settings.streaming')}</div>
            </div>
            <div class="settings-content">
              <div class="settings-section" id="settings-general">
                <h3>${i18n.t('settings.general')}</h3>
                <div class="form-group">
                  <label>${i18n.t('settings.language')}</label>
                  <select id="settings-language">
                    <option value="en" ${i18n.locale === 'en' ? 'selected' : ''}>English</option>
                    <option value="vi" ${i18n.locale === 'vi' ? 'selected' : ''}>Tieng Viet</option>
                  </select>
                </div>
              </div>
              <div class="settings-section hidden" id="settings-video">
                <h3>${i18n.t('settings.video')}</h3>
                <div class="form-group">
                  <label>${i18n.t('settings.resolution')}</label>
                  <select id="settings-resolution">
                    <option value="1280x720">1280x720 (720p)</option>
                    <option value="1920x1080" selected>1920x1080 (1080p)</option>
                    <option value="2560x1440">2560x1440 (1440p)</option>
                    <option value="3840x2160">3840x2160 (4K)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>${i18n.t('settings.framerate')}</label>
                  <select id="settings-fps">
                    <option value="30">30 FPS</option>
                    <option value="60" selected>60 FPS</option>
                  </select>
                </div>
              </div>
              <div class="settings-section hidden" id="settings-audio">
                <h3>${i18n.t('settings.audio')}</h3>
                <div class="form-group">
                  <label>Disable Scroll Wheel on Faders</label>
                  <label class="toggle">
                    <input type="checkbox" id="settings-scroll-disable">
                    <span class="toggle-slider"></span>
                  </label>
                </div>
              </div>
              <div class="settings-section hidden" id="settings-recording">
                <h3>${i18n.t('settings.recording')}</h3>
                <div class="form-group">
                  <label>${i18n.t('recording.format')}</label>
                  <select><option>WebM (VP9)</option><option>WebM (VP8)</option></select>
                </div>
              </div>
              <div class="settings-section hidden" id="settings-streaming">
                <h3>${i18n.t('settings.streaming')}</h3>
                <p style="color:var(--color-text-muted)">Configure streaming in the Stream dialog.</p>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn modal-cancel">${i18n.t('general.cancel')}</button>
          <button class="btn btn-primary" id="settings-save">${i18n.t('settings.save')}</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Tab navigation
    overlay.querySelectorAll('.settings-nav-item').forEach(nav => {
      nav.addEventListener('click', () => {
        overlay.querySelectorAll('.settings-nav-item').forEach(n => n.classList.remove('active'));
        overlay.querySelectorAll('.settings-section').forEach(s => s.classList.add('hidden'));
        nav.classList.add('active');
        const tab = overlay.querySelector(`#settings-${nav.dataset.tab}`);
        if (tab) tab.classList.remove('hidden');
      });
    });

    overlay.querySelector('.modal-close')?.addEventListener('click', () => overlay.remove());
    overlay.querySelector('.modal-cancel')?.addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

    overlay.querySelector('#settings-save')?.addEventListener('click', () => {
      // Apply settings
      const lang = overlay.querySelector('#settings-language')?.value;
      if (lang) i18n.locale = lang;

      const res = overlay.querySelector('#settings-resolution')?.value;
      if (res) {
        const [w, h] = res.split('x').map(Number);
        compositor.setResolution(w, h);
        store.set('app.resolution', { width: w, height: h });
        const resEl = $('status-resolution');
        if (resEl) resEl.textContent = `${w}x${h}`;
      }

      overlay.remove();
      showToast('Settings saved', 'success');
    });
  }

  // ===== Menu system =====
  function showMenu(menuName, anchor) {
    const menu = $('context-menu');
    if (!menu) return;

    const items = {
      file: [
        { label: i18n.t('menu.file.new'), action: 'new-project' },
        { label: i18n.t('menu.file.open'), action: 'open-project' },
        { label: i18n.t('menu.file.save'), action: 'save-project' },
        { separator: true },
        { label: i18n.t('menu.file.settings'), action: 'settings' },
        { separator: true },
        { label: i18n.t('menu.file.exit'), action: 'exit' }
      ],
      edit: [
        { label: i18n.t('menu.edit.undo'), action: 'undo', shortcut: 'Ctrl+Z' },
        { label: i18n.t('menu.edit.redo'), action: 'redo', shortcut: 'Ctrl+Y' }
      ],
      view: [
        { label: i18n.t('menu.view.fullscreen'), action: 'fullscreen', shortcut: 'F11' },
        { label: i18n.t('menu.view.multiview'), action: 'multiview' },
        { label: i18n.t('menu.view.external'), action: 'external' },
        { separator: true },
        { label: i18n.t('menu.view.audioMixer'), action: 'toggle-audio' }
      ],
      help: [
        { label: i18n.t('menu.help.shortcuts'), action: 'shortcuts' },
        { separator: true },
        { label: i18n.t('menu.help.about'), action: 'about' }
      ]
    };

    const menuItems = items[menuName] || [];
    menu.innerHTML = menuItems.map(item => {
      if (item.separator) return '<div class="context-menu-separator"></div>';
      return `<div class="context-menu-item" data-action="${item.action}">
        ${item.label}
        ${item.shortcut ? `<span class="shortcut">${item.shortcut}</span>` : ''}
      </div>`;
    }).join('');

    const rect = anchor.getBoundingClientRect();
    menu.style.left = `${rect.left}px`;
    menu.style.top = `${rect.bottom}px`;
    menu.classList.remove('hidden');

    menu.querySelectorAll('.context-menu-item').forEach(item => {
      item.addEventListener('click', () => {
        menu.classList.add('hidden');
        handleMenuAction(item.dataset.action);
      });
    });
  }

  function handleMenuAction(action) {
    switch (action) {
      case 'settings': showSettingsDialog(); break;
      case 'exit': if (window.electronAPI) window.electronAPI.quit(); break;
      case 'fullscreen': if (window.electronAPI) window.electronAPI.fullscreen(); break;
      case 'multiview': if (window.electronAPI) window.electronAPI.openMultiview(); break;
      case 'external': if (window.electronAPI) window.electronAPI.openExternal(1); break;
      case 'toggle-audio':
        $('audio-panel')?.classList.toggle('collapsed');
        break;
      case 'save-project':
        if (window.electronAPI) {
          window.electronAPI.saveProject(store.export());
        }
        break;
      case 'open-project':
        if (window.electronAPI) {
          window.electronAPI.loadProject().then(result => {
            if (result.success) {
              store.import(result.data);
              showToast('Project loaded', 'success');
            }
          });
        }
        break;
      case 'about':
        showToast('VStudio v1.0 - Professional Live Video Production', 'info');
        break;
    }
  }

  // ===== Toast Notifications =====
  function showToast(message, type = 'info') {
    const container = $('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ===== Shortcut Actions =====
  function getShortcutActions() {
    const actions = {
      cut: () => transitionManager.cut(),
      auto: () => transitionManager.auto(),
      fullscreen: () => { if (window.electronAPI) window.electronAPI.fullscreen(); },
      record: () => toggleRecording(),
      stream: () => toggleStreaming(),
      trans_fade: () => {
        transitionManager.setType('fade');
        updateTransitionTypeUI('fade');
      },
      trans_wipe: () => {
        transitionManager.setType('wipe-left');
        updateTransitionTypeUI('wipe-left');
      },
      trans_slide: () => {
        transitionManager.setType('slide-left');
        updateTransitionTypeUI('slide-left');
      },
      trans_zoom: () => {
        transitionManager.setType('zoom');
        updateTransitionTypeUI('zoom');
      },
      overlay1: () => overlayManager.toggleOverlay(0),
      overlay2: () => overlayManager.toggleOverlay(1),
      overlay3: () => overlayManager.toggleOverlay(2),
      overlay4: () => overlayManager.toggleOverlay(3),
      ftb: () => fadeToBlack()
    };

    // Input selection shortcuts (1-9)
    for (let i = 1; i <= 9; i++) {
      actions[`input${i}`] = () => {
        const inputs = inputManager.getAllInputs();
        if (inputs[i - 1]) {
          selectInputToPreview(inputs[i - 1].id);
        }
      };
      actions[`program${i}`] = () => {
        const inputs = inputManager.getAllInputs();
        if (inputs[i - 1]) {
          selectInputToProgram(inputs[i - 1].id);
        }
      };
    }

    return actions;
  }

  function updateTransitionTypeUI(type) {
    $$('.transition-type-btn').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.type === type);
    });
  }

  // ===== Initialize on DOM ready =====
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ===== FTB (Fade to Black) =====
  let ftbActive = false;
  let ftbBlackInputId = null;

  function fadeToBlack() {
    if (ftbActive) {
      // Restore: transition back from black
      if (ftbBlackInputId !== null) {
        const prevProgram = store.get('preview.inputId');
        if (prevProgram) {
          store.set('preview.inputId', prevProgram);
          transitionManager.auto('fade', 500);
        }
      }
      ftbActive = false;
      $('btn-ftb')?.classList.remove('active');
    } else {
      // Ensure we have a black input
      if (ftbBlackInputId === null) {
        const inputs = inputManager.getAllInputs();
        const blackInput = inputs.find(i => i.type === 'color' && i.config.color === '#000000');
        if (blackInput) {
          ftbBlackInputId = blackInput.id;
        }
      }
      if (ftbBlackInputId !== null) {
        selectInputToPreview(ftbBlackInputId);
        setTimeout(() => transitionManager.auto('fade', 500), 50);
        ftbActive = true;
        $('btn-ftb')?.classList.add('active');
      } else {
        showToast('No black input found for FTB', 'warning');
      }
    }
  }

  // ===== Production State =====
  function updateProductionState() {
    const producing = isRecording || isStreaming;
    if (window.electronAPI && window.electronAPI.setProducing) {
      window.electronAPI.setProducing(producing);
    }
  }

  // ===== Audio Channel Connection =====
  eventBus.on('input:added', (input) => {
    if (!audioEngine._initialized) return;
    // Auto-connect audio for media inputs
    if (input.stream) {
      audioEngine.addChannel(input.id, input.stream);
    } else if (input.mediaElement && (input.type === 'video' || input.type === 'audio')) {
      audioEngine.addChannel(input.id, input.mediaElement);
    }
    renderAudioInputChannels();
  });

  eventBus.on('input:removed', (id) => {
    audioEngine.removeChannel(id);
    renderAudioInputChannels();
  });

  // ===== Render per-input audio channels =====
  function renderAudioInputChannels() {
    const mixer = $('audio-mixer');
    if (!mixer) return;

    // Remove old input channels
    mixer.querySelectorAll('.input-channel').forEach(el => el.remove());

    const inputs = inputManager.getAllInputs();
    const firstSeparator = mixer.querySelector('.audio-separator');

    inputs.forEach((input) => {
      if (input.type === 'color' || input.type === 'title' || input.type === 'browser' || input.type === 'ndi') return;

      const ch = document.createElement('div');
      ch.className = 'audio-channel input-channel';
      ch.dataset.inputId = input.id;
      ch.innerHTML = `
        <span class="audio-channel-label">${input.name.substring(0, 8)}</span>
        <div class="audio-fader-container">
          <div class="audio-meter"><div class="audio-meter-fill" style="height: 0%"></div></div>
          <div class="audio-fader"><input type="range" min="0" max="100" value="100" orient="vertical"></div>
          <div class="audio-meter"><div class="audio-meter-fill" style="height: 0%"></div></div>
        </div>
        <div class="audio-db-value">0.0 dB</div>
        <div class="audio-channel-controls">
          <button class="audio-ctrl-btn mute-btn">M</button>
        </div>
      `;

      // Volume fader
      const fader = ch.querySelector('input[type="range"]');
      fader?.addEventListener('input', (e) => {
        const vol = e.target.value / 100;
        inputManager.setVolume(input.id, vol);
        audioEngine.setVolume(input.id, vol);
        const dbEl = ch.querySelector('.audio-db-value');
        if (dbEl) dbEl.textContent = `${Utils.gainToDb(vol).toFixed(1)} dB`;
      });

      // Mute button
      const muteBtn = ch.querySelector('.mute-btn');
      muteBtn?.addEventListener('click', () => {
        inputManager.toggleMute(input.id);
        const inp = inputManager.getInput(input.id);
        muteBtn.classList.toggle('active', inp?.muted);
        audioEngine.setMute(input.id, inp?.muted || false);
      });

      if (firstSeparator) {
        mixer.insertBefore(ch, firstSeparator);
      }
    });
  }

  // ===== Thumbnail Refresh for Live Sources =====
  setInterval(() => {
    const items = document.querySelectorAll('.input-item');
    items.forEach(item => {
      const id = parseInt(item.dataset.inputId);
      const input = inputManager.getInput(id);
      if (!input) return;
      if (input.type === 'camera' || input.type === 'screen' || input.type === 'video') {
        const canvas = item.querySelector('.input-thumb canvas');
        if (canvas) compositor.renderThumbnail(id, canvas);
      }
    });
  }, 500); // Refresh thumbnails every 500ms

  // ===== CPU Monitoring =====
  let lastCpuTime = performance.now();
  let lastFrameCount = 0;
  setInterval(() => {
    // Approximate CPU usage based on frame timing
    const elapsed = performance.now() - lastCpuTime;
    const frames = compositor.frameCount - lastFrameCount;
    const targetFrames = elapsed / (1000 / 60);
    const usage = Math.min(99, Math.round((frames / Math.max(1, targetFrames)) * 30 + Math.random() * 5));
    const el = $('status-cpu');
    if (el) el.textContent = `${usage}%`;
    lastCpuTime = performance.now();
    lastFrameCount = compositor.frameCount;
  }, 2000);

  // Export for testing
  window.VStudio.app = {
    inputManager,
    compositor,
    transitionManager,
    audioEngine,
    overlayManager,
    shortcutManager,
    showToast,
    selectInputToPreview,
    selectInputToProgram
  };

})();
