import { formatDay, formatDuration, formatNumber } from '../../src/ui/format';

describe('format', () => {
  it('formats durations', () => {
    expect(formatDuration(25)).toBe('25 s');
    expect(formatDuration(240)).toBe('4 min');
    expect(formatDuration(11520)).toBe('3 h 12 min');
    expect(formatDuration(7200)).toBe('2 h');
  });
  it('formats numbers and days', () => {
    expect(formatNumber(12345)).toBe('12,345');
    expect(formatDay('2020-03-14')).toBe('14 Mar 2020');
  });
});

describe('months', () => {
  it('formats a month key', async () => {
    const { formatMonth } = await import('../../src/ui/format');
    expect(formatMonth('2021-05')).toBe('May 2021');
  });
});
