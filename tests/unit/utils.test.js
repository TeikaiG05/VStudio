/**
 * Unit Tests - Utils
 */
const { Utils } = require('../../src/renderer/core/utils');

describe('Utils', () => {
  describe('generateId', () => {
    test('should generate unique IDs', () => {
      const id1 = Utils.generateId();
      const id2 = Utils.generateId();
      expect(id1).not.toBe(id2);
      expect(typeof id1).toBe('string');
      expect(id1.length).toBeGreaterThan(0);
    });
  });

  describe('formatTime', () => {
    test('should format milliseconds to HH:MM:SS', () => {
      expect(Utils.formatTime(0)).toBe('00:00:00');
      expect(Utils.formatTime(1000)).toBe('00:00:01');
      expect(Utils.formatTime(60000)).toBe('00:01:00');
      expect(Utils.formatTime(3600000)).toBe('01:00:00');
      expect(Utils.formatTime(3661000)).toBe('01:01:01');
    });

    test('should handle negative values', () => {
      expect(Utils.formatTime(-1000)).toBe('00:00:00');
    });

    test('should handle null/undefined', () => {
      expect(Utils.formatTime(null)).toBe('00:00:00');
      expect(Utils.formatTime(undefined)).toBe('00:00:00');
    });
  });

  describe('formatTimeMs', () => {
    test('should format with milliseconds', () => {
      expect(Utils.formatTimeMs(0)).toBe('00:00:00.000');
      expect(Utils.formatTimeMs(1500)).toBe('00:00:01.500');
      expect(Utils.formatTimeMs(62345)).toBe('00:01:02.345');
    });
  });

  describe('formatFileSize', () => {
    test('should format file sizes', () => {
      expect(Utils.formatFileSize(0)).toBe('0 B');
      expect(Utils.formatFileSize(1024)).toBe('1.0 KB');
      expect(Utils.formatFileSize(1048576)).toBe('1.0 MB');
      expect(Utils.formatFileSize(1073741824)).toBe('1.0 GB');
    });
  });

  describe('dbToGain / gainToDb', () => {
    test('should convert dB to gain', () => {
      expect(Utils.dbToGain(0)).toBeCloseTo(1.0, 5);
      expect(Utils.dbToGain(-6)).toBeCloseTo(0.5012, 3);
      expect(Utils.dbToGain(-20)).toBeCloseTo(0.1, 3);
      expect(Utils.dbToGain(-60)).toBe(0);
      expect(Utils.dbToGain(-100)).toBe(0);
    });

    test('should convert gain to dB', () => {
      expect(Utils.gainToDb(1.0)).toBeCloseTo(0, 1);
      expect(Utils.gainToDb(0.5)).toBeCloseTo(-6.02, 1);
      expect(Utils.gainToDb(0.1)).toBeCloseTo(-20, 1);
      expect(Utils.gainToDb(0)).toBe(-60);
    });

    test('should roundtrip dB to gain and back', () => {
      const db = -12;
      const gain = Utils.dbToGain(db);
      const backToDb = Utils.gainToDb(gain);
      expect(backToDb).toBeCloseTo(db, 1);
    });
  });

  describe('clamp', () => {
    test('should clamp values', () => {
      expect(Utils.clamp(5, 0, 10)).toBe(5);
      expect(Utils.clamp(-5, 0, 10)).toBe(0);
      expect(Utils.clamp(15, 0, 10)).toBe(10);
      expect(Utils.clamp(0, 0, 10)).toBe(0);
      expect(Utils.clamp(10, 0, 10)).toBe(10);
    });
  });

  describe('lerp', () => {
    test('should interpolate linearly', () => {
      expect(Utils.lerp(0, 10, 0)).toBe(0);
      expect(Utils.lerp(0, 10, 0.5)).toBe(5);
      expect(Utils.lerp(0, 10, 1)).toBe(10);
      expect(Utils.lerp(-10, 10, 0.5)).toBe(0);
    });
  });

  describe('easing', () => {
    test('all easing functions should return 0 at t=0 and 1 at t=1', () => {
      for (const [name, fn] of Object.entries(Utils.easing)) {
        expect(fn(0)).toBeCloseTo(0, 5);
        expect(fn(1)).toBeCloseTo(1, 5);
      }
    });

    test('easing functions should return values between 0 and 1 for t in [0,1]', () => {
      for (const [name, fn] of Object.entries(Utils.easing)) {
        for (let t = 0; t <= 1; t += 0.1) {
          const v = fn(t);
          expect(v).toBeGreaterThanOrEqual(-0.05);
          expect(v).toBeLessThanOrEqual(1.05);
        }
      }
    });
  });

  describe('debounce', () => {
    test('should debounce function calls', () => {
      jest.useFakeTimers();
      const fn = jest.fn();
      const debounced = Utils.debounce(fn, 100);

      debounced();
      debounced();
      debounced();

      expect(fn).not.toHaveBeenCalled();

      jest.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(1);

      jest.useRealTimers();
    });
  });

  describe('throttle', () => {
    test('should throttle function calls', () => {
      jest.useFakeTimers();
      const fn = jest.fn();
      const throttled = Utils.throttle(fn, 100);

      throttled();
      expect(fn).toHaveBeenCalledTimes(1);

      throttled();
      throttled();
      expect(fn).toHaveBeenCalledTimes(1);

      jest.advanceTimersByTime(100);
      throttled();
      expect(fn).toHaveBeenCalledTimes(2);

      jest.useRealTimers();
    });
  });

  describe('deepClone', () => {
    test('should deep clone objects', () => {
      const obj = { a: 1, b: { c: [1, 2, 3] } };
      const clone = Utils.deepClone(obj);

      expect(clone).toEqual(obj);
      expect(clone).not.toBe(obj);
      expect(clone.b).not.toBe(obj.b);
      expect(clone.b.c).not.toBe(obj.b.c);
    });
  });

  describe('file type detection', () => {
    test('getExtension should return file extension', () => {
      expect(Utils.getExtension('video.mp4')).toBe('mp4');
      expect(Utils.getExtension('path/to/file.avi')).toBe('avi');
      expect(Utils.getExtension('image.JPG')).toBe('jpg');
    });

    test('getBaseName should return filename without extension', () => {
      expect(Utils.getBaseName('video.mp4')).toBe('video');
      expect(Utils.getBaseName('/path/to/file.avi')).toBe('file');
      expect(Utils.getBaseName('C:\\path\\to\\file.mov')).toBe('file');
    });

    test('isVideo should detect video files', () => {
      expect(Utils.isVideo('test.mp4')).toBe(true);
      expect(Utils.isVideo('test.avi')).toBe(true);
      expect(Utils.isVideo('test.mov')).toBe(true);
      expect(Utils.isVideo('test.mkv')).toBe(true);
      expect(Utils.isVideo('test.png')).toBe(false);
      expect(Utils.isVideo('test.mp3')).toBe(false);
    });

    test('isAudio should detect audio files', () => {
      expect(Utils.isAudio('test.mp3')).toBe(true);
      expect(Utils.isAudio('test.wav')).toBe(true);
      expect(Utils.isAudio('test.aac')).toBe(true);
      expect(Utils.isAudio('test.mp4')).toBe(false);
    });

    test('isImage should detect image files', () => {
      expect(Utils.isImage('test.jpg')).toBe(true);
      expect(Utils.isImage('test.png')).toBe(true);
      expect(Utils.isImage('test.gif')).toBe(true);
      expect(Utils.isImage('test.webp')).toBe(true);
      expect(Utils.isImage('test.mp4')).toBe(false);
    });
  });

  describe('hexToRgb / rgbToHex', () => {
    test('should convert hex to RGB', () => {
      expect(Utils.hexToRgb('#ff0000')).toEqual({ r: 255, g: 0, b: 0 });
      expect(Utils.hexToRgb('#00ff00')).toEqual({ r: 0, g: 255, b: 0 });
      expect(Utils.hexToRgb('#0000ff')).toEqual({ r: 0, g: 0, b: 255 });
      expect(Utils.hexToRgb('#ffffff')).toEqual({ r: 255, g: 255, b: 255 });
    });

    test('should convert RGB to hex', () => {
      expect(Utils.rgbToHex(255, 0, 0)).toBe('#ff0000');
      expect(Utils.rgbToHex(0, 255, 0)).toBe('#00ff00');
      expect(Utils.rgbToHex(0, 0, 255)).toBe('#0000ff');
    });

    test('should handle hex without hash', () => {
      expect(Utils.hexToRgb('ff0000')).toEqual({ r: 255, g: 0, b: 0 });
    });

    test('should return null for invalid hex', () => {
      expect(Utils.hexToRgb('xyz')).toBeNull();
      expect(Utils.hexToRgb('#gg0000')).toBeNull();
    });
  });

  describe('createElement', () => {
    test('should create element with attributes', () => {
      const el = Utils.createElement('div', {
        className: 'test-class',
        id: 'test-id',
        textContent: 'Hello'
      });

      expect(el.tagName).toBe('DIV');
      expect(el.className).toBe('test-class');
      expect(el.id).toBe('test-id');
      expect(el.textContent).toBe('Hello');
    });

    test('should create element with children', () => {
      const child = document.createElement('span');
      const el = Utils.createElement('div', {}, [child, 'text']);

      expect(el.childNodes.length).toBe(2);
      expect(el.childNodes[0]).toBe(child);
      expect(el.childNodes[1].textContent).toBe('text');
    });
  });
});
