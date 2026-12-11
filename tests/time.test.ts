import { inPeriod, localDayKey, localHour, localMonthKey, localYear, periodDays, periodLabel } from '../src/time';

// TZ = Asia/Baghdad (UTC+3, no daylight saving)
describe('local time helpers', () => {
  it('uses the local calendar year', () => {
    expect(localYear(Date.UTC(2025, 11, 31, 22, 0))).toBe(2026);
  });
  it('uses the local hour', () => {
    expect(localHour(Date.UTC(2026, 0, 1, 17, 0))).toBe(20);
  });
  it('makes local day and month keys', () => {
    expect(localDayKey(Date.UTC(2026, 0, 1, 21, 30))).toBe('2026-01-02');
    expect(localMonthKey(Date.UTC(2026, 0, 31, 21, 30))).toBe('2026-02');
  });
  it('checks periods by local year', () => {
    expect(inPeriod(Date.UTC(2025, 11, 31, 22, 0), { kind: 'year', year: 2026 })).toBe(true);
    expect(inPeriod(Date.UTC(2025, 11, 31, 20, 0), { kind: 'year', year: 2026 })).toBe(false);
    expect(inPeriod(0, { kind: 'all' })).toBe(true);
  });
  it('labels periods', () => {
    expect(periodLabel({ kind: 'all' })).toBe('All time');
    expect(periodLabel({ kind: 'year', year: 2024 })).toBe('2024');
  });
  it('counts days in a period, clamped to the export', () => {
    const first = Date.UTC(2019, 6, 9, 12), exp = Date.UTC(2026, 11, 10, 12);
    expect(periodDays({ kind: 'year', year: 2024 }, first, exp)).toBe(366);
    expect(periodDays({ kind: 'year', year: 2026 }, first, exp)).toBe(344); // Jan 1 .. Dec 10
    expect(periodDays({ kind: 'year', year: 2019 }, first, exp)).toBe(176); // Jul 9 .. Dec 31
    expect(periodDays({ kind: 'all' }, first, exp)).toBe(2712);             // Jul 9 2019 .. Dec 10 2026
  });
});
