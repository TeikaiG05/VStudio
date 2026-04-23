/**
 * VStudio - Transition Manager
 * Orchestrates transitions between preview and program
 */
class TransitionManager {
  constructor(store, eventBus, compositor) {
    this.store = store;
    this.eventBus = eventBus;
    this.compositor = compositor;
    this._animating = false;
    this._animationId = null;
  }

  /**
   * Execute a CUT transition (instant switch)
   */
  cut() {
    if (this._animating) return;

    const previewId = this.store.get('preview.inputId');
    const programId = this.store.get('program.inputId');

    if (previewId === null && programId === null) return;

    // Swap preview and program
    this.store.set('program.inputId', previewId);
    this.store.set('program.inputIndex', this.store.get('preview.inputIndex'));
    this.store.set('preview.inputId', programId);
    this.store.set('preview.inputIndex', this.store.get('program.inputIndex'));

    this.eventBus.emit('transition:end', { type: 'cut', toId: previewId });
    this.eventBus.emit('program:changed', previewId);
    this.eventBus.emit('preview:changed', programId);
  }

  /**
   * Execute an AUTO transition (animated)
   * @param {string} [type] - Override transition type
   * @param {number} [duration] - Override duration in ms
   */
  auto(type, duration) {
    if (this._animating) return;

    const previewId = this.store.get('preview.inputId');
    const programId = this.store.get('program.inputId');

    if (previewId === null) return;

    const transType = type || this.store.get('transition.type') || 'fade';
    const transDuration = duration || this.store.get('transition.duration') || 500;

    // Cut is instant
    if (transType === 'cut' || transDuration === 0) {
      this.cut();
      return;
    }

    this._animating = true;
    this.store.set('transition.inProgress', true);

    this.eventBus.emit('transition:start', {
      type: transType,
      duration: transDuration,
      fromId: programId,
      toId: previewId
    });

    const startTime = performance.now();

    const animate = (now) => {
      const elapsed = now - startTime;
      let progress = Math.min(elapsed / transDuration, 1);

      // Apply easing
      progress = this._easeInOut(progress);

      this.store.set('transition.progress', progress);
      this.compositor.setTransition(transType, programId, previewId, progress);

      this.eventBus.emit('transition:progress', { progress, type: transType });

      if (progress < 1) {
        this._animationId = requestAnimationFrame(animate);
      } else {
        this._completeTransition(previewId, programId);
      }
    };

    this._animationId = requestAnimationFrame(animate);
  }

  /**
   * Set T-Bar position manually (0-1)
   */
  setTBarPosition(position) {
    const previewId = this.store.get('preview.inputId');
    const programId = this.store.get('program.inputId');
    const transType = this.store.get('transition.type') || 'fade';

    if (previewId === null) return;

    position = Math.max(0, Math.min(1, position));

    if (position > 0 && position < 1) {
      if (!this._animating) {
        this._animating = true;
        this.store.set('transition.inProgress', true);
        this.eventBus.emit('transition:start', {
          type: transType,
          fromId: programId,
          toId: previewId
        });
      }

      this.store.set('transition.progress', position);
      this.compositor.setTransition(transType, programId, previewId, position);
      this.eventBus.emit('transition:progress', { progress: position, type: transType });
    } else if (position >= 1) {
      this._completeTransition(previewId, programId);
    } else if (position <= 0 && this._animating) {
      // Cancel transition
      this._animating = false;
      this.store.set('transition.inProgress', false);
      this.store.set('transition.progress', 0);
      this.compositor.endTransition();
    }
  }

  /**
   * Complete transition - swap preview and program
   */
  _completeTransition(newProgramId, newPreviewId) {
    this._animating = false;
    this.compositor.endTransition();

    this.store.set('program.inputId', newProgramId);
    this.store.set('program.inputIndex', this.store.get('preview.inputIndex'));
    this.store.set('preview.inputId', newPreviewId);
    this.store.set('preview.inputIndex', this.store.get('program.inputIndex'));
    this.store.set('transition.inProgress', false);
    this.store.set('transition.progress', 0);

    this.eventBus.emit('transition:end', { toId: newProgramId });
    this.eventBus.emit('program:changed', newProgramId);
    this.eventBus.emit('preview:changed', newPreviewId);
  }

  /**
   * Set active transition type
   */
  setType(type) {
    this.store.set('transition.type', type);
  }

  /**
   * Set transition duration
   */
  setDuration(ms) {
    this.store.set('transition.duration', Math.max(0, Math.min(5000, ms)));
  }

  /**
   * Check if transitioning
   */
  isAnimating() {
    return this._animating;
  }

  /**
   * Ease in-out cubic
   */
  _easeInOut(t) {
    return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
  }

  /**
   * Cancel transition
   */
  cancel() {
    if (this._animationId) {
      cancelAnimationFrame(this._animationId);
      this._animationId = null;
    }
    this._animating = false;
    this.compositor.endTransition();
    this.store.set('transition.inProgress', false);
    this.store.set('transition.progress', 0);
  }

  /**
   * Destroy
   */
  destroy() {
    this.cancel();
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { TransitionManager };
} else {
  window.VStudio = window.VStudio || {};
  window.VStudio.TransitionManager = TransitionManager;
}
