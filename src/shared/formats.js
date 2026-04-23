/**
 * Supported format definitions
 */
const FORMATS = {
  VIDEO: {
    INPUT: ['.mp4', '.avi', '.mov', '.mkv', '.wmv', '.flv', '.webm', '.m4v', '.mpg', '.mpeg', '.ts', '.mts'],
    OUTPUT: ['.mp4', '.mkv', '.avi', '.webm'],
    CODECS: {
      H264: 'libx264',
      H265: 'libx265',
      VP9: 'libvpx-vp9',
      AV1: 'libaom-av1'
    }
  },
  AUDIO: {
    INPUT: ['.mp3', '.wav', '.aac', '.ogg', '.flac', '.wma', '.m4a'],
    OUTPUT: ['.mp3', '.wav', '.aac'],
    CODECS: {
      AAC: 'aac',
      MP3: 'libmp3lame',
      OPUS: 'libopus',
      FLAC: 'flac'
    }
  },
  IMAGE: {
    INPUT: ['.jpg', '.jpeg', '.png', '.bmp', '.gif', '.webp', '.tiff', '.svg'],
  },
  STREAM: {
    PROTOCOLS: ['rtmp', 'rtmps', 'srt', 'hls'],
    SERVICES: {
      YOUTUBE: { name: 'YouTube', url: 'rtmp://a.rtmp.youtube.com/live2' },
      TWITCH: { name: 'Twitch', url: 'rtmp://live.twitch.tv/app' },
      FACEBOOK: { name: 'Facebook', url: 'rtmps://live-api-s.facebook.com:443/rtmp' },
      CUSTOM: { name: 'Custom RTMP', url: '' }
    }
  },
  RESOLUTIONS: {
    '720p': { width: 1280, height: 720 },
    '1080p': { width: 1920, height: 1080 },
    '1440p': { width: 2560, height: 1440 },
    '4K': { width: 3840, height: 2160 }
  },
  FRAMERATES: [24, 25, 29.97, 30, 50, 59.94, 60]
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FORMATS };
}
