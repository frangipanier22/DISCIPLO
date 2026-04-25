import {
  formatCurrency,
  dollarsToCents,
  centsToDollars,
  getProgressPercentage,
} from '../lib/utils-client';

describe('Utils', () => {
  describe('Currency conversion', () => {
    test('formatCurrency should format cents to EUR', () => {
      expect(formatCurrency(1000)).toContain('10,00');
      expect(formatCurrency(350)).toContain('3,50');
    });

    test('dollarsToCents should convert euros to cents', () => {
      expect(dollarsToCents(10)).toBe(1000);
      expect(dollarsToCents(3.5)).toBe(350);
      expect(dollarsToCents(0.01)).toBe(1);
    });

    test('centsToDollars should convert cents to euros', () => {
      expect(centsToDollars(1000)).toBe(10);
      expect(centsToDollars(350)).toBe(3.5);
    });
  });

  describe('Progress calculation', () => {
    test('getProgressPercentage should calculate correct percentage', () => {
      expect(getProgressPercentage(50, 100)).toBe(50);
      expect(getProgressPercentage(100, 100)).toBe(100);
      expect(getProgressPercentage(0, 100)).toBe(0);
      expect(getProgressPercentage(150, 100)).toBe(100); // Cap at 100%
    });

    test('getProgressPercentage with 0 goal should return 0', () => {
      expect(getProgressPercentage(100, 0)).toBe(0);
    });
  });
});
