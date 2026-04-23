/**
 * VStudio - Canvas Compositor Engine
 * Renders all inputs onto preview and program canvases using requestAnimationFrame
 */
class Compositor {
  constructor(store, eventBus, inputManager) {
    this.store = store;
    this.eventBus = eventBus;
    this.inputManager = inputManager;

    // Output resolution
    this.width = 1920;
    this.height = 1080;
    this.fps = 60;

    // Canvases
    this.previewCanvas = null;
    this.previewCtx = null;
    this.programCanvas = null;
    this.programCtx = null;

    // Internal compositing canvas (offscreen)
    this.compCanvas = document.createElement('canvas');
    this.compCanvas.width = this.width;
    this.compCanvas.height = this.height;
    this.compCtx = this.compCanvas.getContext('2d');

    // Transition state
    this.transitionActive = false;
    this.transitionProgress = 0;
    this.transitionType = 'fade';
    this.transitionFromId = null;
    this.transitionToId = null;

    // Frame counting
    this.frameCount = 0;
    this.lastFpsTime = 0;
    this.currentFps = 0;
    this._animationId = null;
    this._running = false;

    // Output stream
    this.outputStream = null;
  }

  /**
   * Initialize compositor with canvas elements
   */
  init(previewCanvas, programCanvas) {
    this.previewCanvas = previewCanvas;
    this.previewCtx = previewCanvas.getContext('2d');
    this.programCanvas = programCanvas;
    this.programCtx = programCanvas.getContext('2d');

    // Set canvas sizes
    const resolution = this.store.get('app.resolution') || { width: 1920, height: 1080 };
    this.setResolution(resolution.width, resolution.height);
  }

  /**
   * Set output resolution
   */
  setResolution(width, height) {
    this.width = width;
    this.height = height;
    this.compCanvas.width = width;
    this.compCanvas.height = height;

    if (this.previewCanvas) {
      this.previewCanvas.width = width;
      this.previewCanvas.height = height;
    }
    if (this.programCanvas) {
      this.programCanvas.width = width;
      this.programCanvas.height = height;
    }

    this.eventBus.emit('compositor:resize', { width, height });
  }

  /**
   * Start the rendering loop
   */
  start() {
    if (this._running) return;
    this._running = true;
    this.lastFpsTime = performance.now();
    this._render();
  }

  /**
   * Stop the rendering loop
   */
  stop() {
    this._running = false;
    if (this._animationId) {
      cancelAnimationFrame(this._animationId);
      this._animationId = null;
    }
  }

  /**
   * Main render loop
   */
  _render() {
    if (!this._running) return;

    const now = performance.now();

    // Render preview
    this._renderPreview();

    // Render program
    this._renderProgram();

    // FPS counter
    this.frameCount++;
    if (now - this.lastFpsTime >= 1000) {
      this.currentFps = this.frameCount;
      this.frameCount = 0;
      this.lastFpsTime = now;
      this.eventBus.emit('compositor:frame', { fps: this.currentFps });
    }

    this._animationId = requestAnimationFrame(() => this._render());
  }

  /**
   * Render the Preview monitor
   */
  _renderPreview() {
    if (!this.previewCtx) return;

    const previewId = this.store.get('preview.inputId');
    this.previewCtx.clearRect(0, 0, this.width, this.height);

    if (previewId) {
      const input = this.inputManager.getInput(previewId);
      if (input) {
        this._drawInput(this.previewCtx, input, 0, 0, this.width, this.height);
      }
    } else {
      this._drawNoSource(this.previewCtx);
    }
  }

  /**
   * Render the Program output
   */
  _renderProgram() {
    if (!this.programCtx) return;

    this.programCtx.clearRect(0, 0, this.width, this.height);

    if (this.transitionActive) {
      this._renderTransition(this.programCtx);
    } else {
      const programId = this.store.get('program.inputId');
      if (programId) {
        const input = this.inputManager.getInput(programId);
        if (input) {
          this._drawInput(this.programCtx, input, 0, 0, this.width, this.height);
        }
      } else {
        this._drawNoSource(this.programCtx);
      }
    }

    // Draw overlays on program
    this._renderOverlays(this.programCtx);
  }

  /**
   * Draw a single input onto a canvas context
   */
  _drawInput(ctx, input, x, y, w, h) {
    ctx.save();

    // Apply opacity
    ctx.globalAlpha = input.opacity;

    // Apply position/scale/rotation transforms
    if (input.rotation !== 0 || input.scale.x !== 1 || input.scale.y !== 1 || input.position.x !== 0 || input.position.y !== 0) {
      const cx = x + w / 2 + input.position.x;
      const cy = y + h / 2 + input.position.y;
      ctx.translate(cx, cy);
      ctx.rotate((input.rotation * Math.PI) / 180);
      ctx.scale(input.scale.x, input.scale.y);
      ctx.translate(-cx, -cy);
      x += input.position.x;
      y += input.position.y;
    }

    switch (input.type) {
      case 'camera':
      case 'screen':
      case 'video':
        if (input.mediaElement && (input.mediaElement.readyState >= 2 || input.type === 'video')) {
          this._drawMediaElement(ctx, input, x, y, w, h);
        }
        break;

      case 'image':
        if (input.mediaElement && input.mediaElement.complete) {
          this._drawMediaElement(ctx, input, x, y, w, h);
        }
        break;

      case 'color':
        this._drawColor(ctx, input, x, y, w, h);
        break;

      case 'title':
        this._drawTitle(ctx, input, x, y, w, h);
        break;

      case 'audio':
        this._drawAudioVisualization(ctx, input, x, y, w, h);
        break;

      case 'microphone':
        this._drawAudioVisualization(ctx, input, x, y, w, h);
        break;

      default:
        this._drawColor(ctx, input, x, y, w, h);
    }

    ctx.restore();
  }

  /**
   * Draw media element (video/image) with proper aspect ratio
   */
  _drawMediaElement(ctx, input, x, y, w, h) {
    const el = input.mediaElement;
    const srcW = el.videoWidth || el.naturalWidth || el.width || this.width;
    const srcH = el.videoHeight || el.naturalHeight || el.height || this.height;

    // Calculate fit dimensions (contain)
    const srcAspect = srcW / srcH;
    const dstAspect = w / h;

    let drawX = x, drawY = y, drawW = w, drawH = h;

    if (srcAspect > dstAspect) {
      drawH = w / srcAspect;
      drawY = y + (h - drawH) / 2;
    } else {
      drawW = h * srcAspect;
      drawX = x + (w - drawW) / 2;
    }

    // Apply crop
    if (input.crop) {
      const cropX = input.crop.left * srcW;
      const cropY = input.crop.top * srcH;
      const cropW = srcW - (input.crop.left + input.crop.right) * srcW;
      const cropH = srcH - (input.crop.top + input.crop.bottom) * srcH;

      if (cropW > 0 && cropH > 0) {
        try {
          ctx.drawImage(el, cropX, cropY, cropW, cropH, drawX, drawY, drawW, drawH);
        } catch (e) {
          ctx.drawImage(el, drawX, drawY, drawW, drawH);
        }
        return;
      }
    }

    try {
      ctx.drawImage(el, drawX, drawY, drawW, drawH);
    } catch (e) {
      // Element not ready
    }
  }

  /**
   * Draw color/gradient input
   */
  _drawColor(ctx, input, x, y, w, h) {
    const config = input.config || {};

    if (config.gradientType === 'linear' && config.gradientEnd) {
      const gradient = ctx.createLinearGradient(x, y, x + w, y + h);
      gradient.addColorStop(0, config.color || '#000000');
      gradient.addColorStop(1, config.gradientEnd);
      ctx.fillStyle = gradient;
    } else if (config.gradientType === 'radial' && config.gradientEnd) {
      const gradient = ctx.createRadialGradient(x + w/2, y + h/2, 0, x + w/2, y + h/2, Math.max(w, h) / 2);
      gradient.addColorStop(0, config.color || '#000000');
      gradient.addColorStop(1, config.gradientEnd);
      ctx.fillStyle = gradient;
    } else {
      ctx.fillStyle = config.color || '#000000';
    }

    ctx.fillRect(x, y, w, h);
  }

  /**
   * Draw title/text input
   */
  _drawTitle(ctx, input, x, y, w, h) {
    const config = input.config || {};

    // Background
    if (config.bgColor && config.bgColor !== 'transparent') {
      ctx.fillStyle = config.bgColor;
      ctx.fillRect(x, y, w, h);
    }

    // Text
    const fontSize = config.fontSize || 64;
    ctx.font = `bold ${fontSize}px ${config.fontFamily || 'Inter'}`;
    ctx.fillStyle = config.fontColor || '#ffffff';
    ctx.textAlign = config.alignment || 'center';
    ctx.textBaseline = 'middle';

    const text = config.text || '';
    const lines = text.split('\n');
    const lineHeight = fontSize * 1.3;
    const totalHeight = lines.length * lineHeight;
    const startY = y + (h - totalHeight) / 2 + lineHeight / 2;

    let textX;
    switch (config.alignment) {
      case 'left': textX = x + 40; break;
      case 'right': textX = x + w - 40; break;
      default: textX = x + w / 2;
    }

    lines.forEach((line, i) => {
      ctx.fillText(line, textX, startY + i * lineHeight);
    });
  }

  /**
   * Draw audio visualization (waveform)
   */
  _drawAudioVisualization(ctx, input, x, y, w, h) {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(x, y, w, h);

    // Simple visualization placeholder
    ctx.strokeStyle = '#4a90d9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const mid = y + h / 2;
    for (let i = 0; i < w; i += 4) {
      const amp = Math.sin((i + Date.now() * 0.002) * 0.05) * (h * 0.3);
      if (i === 0) ctx.moveTo(x + i, mid + amp);
      else ctx.lineTo(x + i, mid + amp);
    }
    ctx.stroke();

    // Label
    ctx.fillStyle = '#a0a0c0';
    ctx.font = '14px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(input.name, x + w / 2, y + h - 20);
  }

  /**
   * Draw "No Source" placeholder
   */
  _drawNoSource(ctx) {
    ctx.fillStyle = '#0a0a15';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.fillStyle = '#333355';
    ctx.font = 'bold 24px Inter';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('No Source', this.width / 2, this.height / 2);
  }

  /**
   * Render transition effect between two inputs
   */
  _renderTransition(ctx) {
    const fromInput = this.inputManager.getInput(this.transitionFromId);
    const toInput = this.inputManager.getInput(this.transitionToId);
    const p = this.transitionProgress;

    switch (this.transitionType) {
      case 'cut':
        // Instant cut - just draw the target
        if (toInput) this._drawInput(ctx, toInput, 0, 0, this.width, this.height);
        break;

      case 'fade':
        // Cross dissolve
        if (fromInput) {
          ctx.globalAlpha = 1 - p;
          this._drawInput(ctx, fromInput, 0, 0, this.width, this.height);
        }
        if (toInput) {
          ctx.globalAlpha = p;
          this._drawInput(ctx, toInput, 0, 0, this.width, this.height);
        }
        ctx.globalAlpha = 1;
        break;

      case 'wipe-left':
        if (fromInput) this._drawInput(ctx, fromInput, 0, 0, this.width, this.height);
        if (toInput) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, this.width * p, this.height);
          ctx.clip();
          this._drawInput(ctx, toInput, 0, 0, this.width, this.height);
          ctx.restore();
        }
        break;

      case 'wipe-right':
        if (fromInput) this._drawInput(ctx, fromInput, 0, 0, this.width, this.height);
        if (toInput) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(this.width * (1 - p), 0, this.width * p, this.height);
          ctx.clip();
          this._drawInput(ctx, toInput, 0, 0, this.width, this.height);
          ctx.restore();
        }
        break;

      case 'wipe-up':
        if (fromInput) this._drawInput(ctx, fromInput, 0, 0, this.width, this.height);
        if (toInput) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, this.width, this.height * p);
          ctx.clip();
          this._drawInput(ctx, toInput, 0, 0, this.width, this.height);
          ctx.restore();
        }
        break;

      case 'wipe-down':
        if (fromInput) this._drawInput(ctx, fromInput, 0, 0, this.width, this.height);
        if (toInput) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, this.height * (1 - p), this.width, this.height * p);
          ctx.clip();
          this._drawInput(ctx, toInput, 0, 0, this.width, this.height);
          ctx.restore();
        }
        break;

      case 'slide-left':
        if (fromInput) {
          this._drawInput(ctx, fromInput, -this.width * p, 0, this.width, this.height);
        }
        if (toInput) {
          this._drawInput(ctx, toInput, this.width * (1 - p), 0, this.width, this.height);
        }
        break;

      case 'slide-right':
        if (fromInput) {
          this._drawInput(ctx, fromInput, this.width * p, 0, this.width, this.height);
        }
        if (toInput) {
          this._drawInput(ctx, toInput, -this.width * (1 - p), 0, this.width, this.height);
        }
        break;

      case 'zoom':
        if (fromInput) {
          ctx.save();
          ctx.globalAlpha = 1 - p;
          const s1 = 1 + p * 0.5;
          ctx.translate(this.width / 2, this.height / 2);
          ctx.scale(s1, s1);
          ctx.translate(-this.width / 2, -this.height / 2);
          this._drawInput(ctx, fromInput, 0, 0, this.width, this.height);
          ctx.restore();
        }
        if (toInput) {
          ctx.save();
          ctx.globalAlpha = p;
          const s2 = 0.5 + p * 0.5;
          ctx.translate(this.width / 2, this.height / 2);
          ctx.scale(s2, s2);
          ctx.translate(-this.width / 2, -this.height / 2);
          this._drawInput(ctx, toInput, 0, 0, this.width, this.height);
          ctx.restore();
        }
        break;

      case 'fly':
        if (fromInput) {
          ctx.save();
          ctx.globalAlpha = 1 - p;
          const angle1 = p * Math.PI * 0.1;
          ctx.translate(this.width / 2, this.height / 2);
          ctx.rotate(angle1);
          ctx.scale(1 - p * 0.5, 1 - p * 0.5);
          ctx.translate(-this.width / 2, -this.height / 2);
          this._drawInput(ctx, fromInput, 0, 0, this.width, this.height);
          ctx.restore();
        }
        if (toInput) {
          ctx.save();
          ctx.globalAlpha = p;
          const angle2 = (1 - p) * Math.PI * -0.1;
          ctx.translate(this.width / 2, this.height / 2);
          ctx.rotate(angle2);
          ctx.scale(0.5 + p * 0.5, 0.5 + p * 0.5);
          ctx.translate(-this.width / 2, -this.height / 2);
          this._drawInput(ctx, toInput, 0, 0, this.width, this.height);
          ctx.restore();
        }
        break;

      case 'cross-zoom':
        // Zoom out from, zoom in to
        if (fromInput) {
          ctx.save();
          ctx.globalAlpha = 1 - p;
          const zs = 1 + p * 2;
          ctx.translate(this.width/2, this.height/2);
          ctx.scale(zs, zs);
          ctx.translate(-this.width/2, -this.height/2);
          this._drawInput(ctx, fromInput, 0, 0, this.width, this.height);
          ctx.restore();
        }
        if (toInput) {
          ctx.save();
          ctx.globalAlpha = p;
          const zs2 = 3 - p * 2;
          ctx.translate(this.width/2, this.height/2);
          ctx.scale(zs2, zs2);
          ctx.translate(-this.width/2, -this.height/2);
          this._drawInput(ctx, toInput, 0, 0, this.width, this.height);
          ctx.restore();
        }
        break;

      default:
        // Fallback to fade
        if (fromInput) {
          ctx.globalAlpha = 1 - p;
          this._drawInput(ctx, fromInput, 0, 0, this.width, this.height);
        }
        if (toInput) {
          ctx.globalAlpha = p;
          this._drawInput(ctx, toInput, 0, 0, this.width, this.height);
        }
        ctx.globalAlpha = 1;
    }
  }

  /**
   * Render active overlays on the program output
   */
  _renderOverlays(ctx) {
    const channels = this.store.get('overlays.channels') || [];
    for (const channel of channels) {
      if (channel.active && channel.inputId) {
        const input = this.inputManager.getInput(channel.inputId);
        if (input) {
          this._drawInput(ctx, input, 0, 0, this.width, this.height);
        }
      }
    }
  }

  /**
   * Set transition state
   */
  setTransition(type, fromId, toId, progress) {
    this.transitionActive = true;
    this.transitionType = type;
    this.transitionFromId = fromId;
    this.transitionToId = toId;
    this.transitionProgress = progress;
  }

  /**
   * End transition
   */
  endTransition() {
    this.transitionActive = false;
    this.transitionProgress = 0;
    this.transitionFromId = null;
    this.transitionToId = null;
  }

  /**
   * Get output stream from program canvas
   */
  getOutputStream(fps) {
    if (this.programCanvas && this.programCanvas.captureStream) {
      this.outputStream = this.programCanvas.captureStream(fps || 30);
      return this.outputStream;
    }
    return null;
  }

  /**
   * Render input to a thumbnail canvas
   */
  renderThumbnail(inputId, canvas) {
    const input = this.inputManager.getInput(inputId);
    if (!input || !canvas) return;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    this._drawInput(ctx, input, 0, 0, canvas.width, canvas.height);
  }

  /**
   * Get current FPS
   */
  getFps() {
    return this.currentFps;
  }

  /**
   * Destroy compositor
   */
  destroy() {
    this.stop();
    this.previewCanvas = null;
    this.previewCtx = null;
    this.programCanvas = null;
    this.programCtx = null;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Compositor };
} else {
  window.VStudio = window.VStudio || {};
  window.VStudio.Compositor = Compositor;
}
