import { describe, expect, it } from 'vitest';

import { contrastRatio } from './contrast';
import { dark, light } from './tokens';

describe('contrastRatio', () => {
  it('black on white is 21', () => {
    expect(contrastRatio('#000000', '#FFFFFF').toFixed(2)).toBe('21.00');
  });
});

for (const [name, t] of [['light', light], ['dark', dark]] as const) {
  describe(`${name} tokens`, () => {
    for (const bgKey of ['bg', 'surface', 'weekendTint', 'accentSoft', 'cellToday'] as const) {
      it(`text colors are readable on ${bgKey}`, () => {
        const bg = t[bgKey];
        expect(contrastRatio(t.text, bg)).toBeGreaterThanOrEqual(7);
        expect(contrastRatio(t.textMuted, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(t.lunar, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(t.holiday, bg)).toBeGreaterThanOrEqual(4.5);
      });
    }
    it('accent is readable', () => {
      expect(contrastRatio(t.accent, t.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.accentText, t.accent)).toBeGreaterThanOrEqual(4.5);
    });
  });
}
