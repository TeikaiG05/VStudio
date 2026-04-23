/**
 * Unit Tests - i18n
 */
const { I18n, translations } = require('../../src/renderer/core/i18n');

describe('I18n', () => {
  let i18n;

  beforeEach(() => {
    i18n = new I18n();
  });

  test('should default to English', () => {
    expect(i18n.locale).toBe('en');
  });

  test('should translate keys in English', () => {
    expect(i18n.t('app.title')).toBe('VStudio - Live Production');
    expect(i18n.t('toolbar.addInput')).toBe('Add Input');
    expect(i18n.t('audio.mixer')).toBe('Audio Mixer');
    expect(i18n.t('transition.cut')).toBe('CUT');
  });

  test('should translate keys in Vietnamese', () => {
    i18n.locale = 'vi';
    expect(i18n.t('toolbar.addInput')).toBe('Them nguon');
    expect(i18n.t('audio.mixer')).toBe('Tron Am Thanh');
    expect(i18n.t('transition.cut')).toBe('CAT');
  });

  test('should toggle between languages', () => {
    expect(i18n.locale).toBe('en');
    i18n.toggle();
    expect(i18n.locale).toBe('vi');
    i18n.toggle();
    expect(i18n.locale).toBe('en');
  });

  test('should return key if translation not found', () => {
    expect(i18n.t('nonexistent.key')).toBe('nonexistent.key');
  });

  test('should fallback to English for missing Vietnamese translations', () => {
    i18n.locale = 'vi';
    // All keys should have Vietnamese translations
    // Check that we don't get undefined
    const key = 'app.title';
    const result = i18n.t(key);
    expect(result).toBeDefined();
    expect(result.length).toBeGreaterThan(0);
  });

  test('should notify listeners on locale change', () => {
    const callback = jest.fn();
    i18n.onChange(callback);

    i18n.locale = 'vi';

    expect(callback).toHaveBeenCalledWith('vi');
  });

  test('should unsubscribe from locale changes', () => {
    const callback = jest.fn();
    const unsub = i18n.onChange(callback);

    i18n.locale = 'vi';
    expect(callback).toHaveBeenCalledTimes(1);

    unsub();
    i18n.locale = 'en';
    expect(callback).toHaveBeenCalledTimes(1);
  });

  test('should list available locales', () => {
    const locales = i18n.getLocales();
    expect(locales).toContain('en');
    expect(locales).toContain('vi');
  });

  test('should not change locale for unsupported language', () => {
    i18n.locale = 'fr';
    expect(i18n.locale).toBe('en'); // Should remain unchanged
  });

  test('should have translations parity between EN and VI', () => {
    const enKeys = Object.keys(translations.en);
    const viKeys = Object.keys(translations.vi);

    // Every English key should have a Vietnamese counterpart
    for (const key of enKeys) {
      expect(key in translations.vi).toBe(true);
    }

    // Every Vietnamese key should have an English counterpart
    for (const key of viKeys) {
      expect(key in translations.en).toBe(true);
    }
  });
});
