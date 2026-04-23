/**
 * VStudio - Overlay Manager
 * Manages 4 overlay channels and 4 stinger transitions
 */
class OverlayManager {
  constructor(store, eventBus) {
    this.store = store;
    this.eventBus = eventBus;
  }

  /**
   * Toggle overlay channel on/off
   */
  toggleOverlay(channelIndex) {
    const channels = this.store.get('overlays.channels');
    if (!channels || !channels[channelIndex]) return;

    const channel = channels[channelIndex];
    channel.active = !channel.active;

    this.store.set('overlays.channels', channels);
    this.eventBus.emit(channel.active ? 'overlay:on' : 'overlay:off', {
      channel: channelIndex,
      inputId: channel.inputId
    });
  }

  /**
   * Set overlay channel input
   */
  setOverlayInput(channelIndex, inputId) {
    const channels = this.store.get('overlays.channels');
    if (!channels || !channels[channelIndex]) return;

    channels[channelIndex].inputId = inputId;
    this.store.set('overlays.channels', channels);
    this.eventBus.emit('overlay:changed', { channel: channelIndex, inputId });
  }

  /**
   * Turn overlay on
   */
  overlayOn(channelIndex) {
    const channels = this.store.get('overlays.channels');
    if (!channels || !channels[channelIndex]) return;

    channels[channelIndex].active = true;
    this.store.set('overlays.channels', channels);
    this.eventBus.emit('overlay:on', { channel: channelIndex });
  }

  /**
   * Turn overlay off
   */
  overlayOff(channelIndex) {
    const channels = this.store.get('overlays.channels');
    if (!channels || !channels[channelIndex]) return;

    channels[channelIndex].active = false;
    this.store.set('overlays.channels', channels);
    this.eventBus.emit('overlay:off', { channel: channelIndex });
  }

  /**
   * Get overlay channel status
   */
  getChannelStatus(channelIndex) {
    const channels = this.store.get('overlays.channels');
    return channels?.[channelIndex] || null;
  }

  /**
   * Set stinger input
   */
  setStingerInput(stingerIndex, inputId) {
    const stingers = this.store.get('overlays.stingers');
    if (!stingers || !stingers[stingerIndex]) return;

    stingers[stingerIndex].inputId = inputId;
    this.store.set('overlays.stingers', stingers);
  }

  /**
   * Set stinger trigger point
   */
  setStingerTriggerPoint(stingerIndex, ms) {
    const stingers = this.store.get('overlays.stingers');
    if (!stingers || !stingers[stingerIndex]) return;

    stingers[stingerIndex].triggerPoint = ms;
    this.store.set('overlays.stingers', stingers);
  }

  /**
   * All overlays off
   */
  allOff() {
    const channels = this.store.get('overlays.channels');
    if (!channels) return;

    channels.forEach(ch => ch.active = false);
    this.store.set('overlays.channels', channels);
    this.eventBus.emit('overlay:changed', { all: false });
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { OverlayManager };
} else {
  window.VStudio = window.VStudio || {};
  window.VStudio.OverlayManager = OverlayManager;
}
