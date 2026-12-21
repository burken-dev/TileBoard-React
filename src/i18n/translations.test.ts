import { describe, expect, it } from 'vitest';
import { TRANSLATIONS, resolveUiLocale, translate } from './translations';

describe('resolveUiLocale', () => {
  it('maps sv prefixes to sv', () => {
    expect(resolveUiLocale('sv-se')).toBe('sv');
    expect(resolveUiLocale('SV')).toBe('sv');
    expect(resolveUiLocale('sv')).toBe('sv');
  });

  it('falls back to en', () => {
    expect(resolveUiLocale('en')).toBe('en');
    expect(resolveUiLocale('en-US')).toBe('en');
    expect(resolveUiLocale(undefined)).toBe('en');
    expect(resolveUiLocale(null)).toBe('en');
    expect(resolveUiLocale('xx')).toBe('en');
  });
});

describe('translate', () => {
  it('has key parity between sv and en', () => {
    expect(Object.keys(TRANSLATIONS.sv).sort()).toEqual(Object.keys(TRANSLATIONS.en).sort());
  });

  it('returns Swedish for sv-se and English by default', () => {
    expect(translate('sv-se', 'screensaver.previous')).toBe('Föregående bild');
    expect(translate(undefined, 'screensaver.previous')).toBe('Previous slide');
    expect(translate('en', 'screensaver.play')).toBe('Play slideshow');
  });

  it('substitutes params', () => {
    expect(translate('sv-se', 'config.notFoundBody', { name: 'garage' })).toContain('garage.js');
    expect(translate('en', 'config.notFoundBody', { name: 'garage' })).toContain('`garage.js`');
    expect(translate('en', 'page.label', { n: '2' })).toBe('Page 2');
    expect(translate('sv-se', 'alarm.disarm')).toBe('Avlarma');
    expect(translate('sv-se', 'config.warningTitle')).toBe('Konfigurationsvarning');
  });
});
