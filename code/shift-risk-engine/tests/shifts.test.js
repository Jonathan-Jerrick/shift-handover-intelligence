const shifts = require('../server/lib/shifts');

describe('shift clock (IST, fixed +5:30)', () => {
  test('Shift C starts at 22:00 IST, which is 16:30 UTC the same day', () => {
    expect(shifts.shiftStartUtc('2026-09-25', 'C').toISOString()).toBe('2026-09-25T16:30:00.000Z');
  });

  test('Shift C hands over to Shift A of the next day', () => {
    expect(shifts.nextShift('2026-09-25', 'C')).toEqual({ shift: 'A', shiftDate: '2026-09-26' });
    expect(shifts.nextShift('2026-09-25', 'B')).toEqual({ shift: 'C', shiftDate: '2026-09-25' });
  });

  test('the next-shift window runs 24 hours from the incoming shift', () => {
    const w = shifts.nextShiftWindow('2026-09-25', 'B');
    expect(w.endUtc.getTime() - w.startUtc.getTime()).toBe(shifts.DAY_MS);
  });

  test('the small hours belong to the night shift that started the day before', () => {
    expect(shifts.shiftContaining('2026-09-25T20:30:00Z')).toEqual({ shift: 'C', shiftDate: '2026-09-25' });
    expect(shifts.shiftContaining('2026-09-26T03:30:00Z')).toEqual({ shift: 'A', shiftDate: '2026-09-26' });
  });

  test('accepts SHIFT-B style names and rejects bad dates', () => {
    expect(shifts.normaliseShift('shift-b')).toBe('B');
    expect(shifts.normaliseShift('D')).toBeNull();
    expect(() => shifts.parseShiftDate('25/09/2026')).toThrow();
  });

  test('formats times the way supervisors read them', () => {
    expect(shifts.toIstText('2026-09-25T20:30:00Z')).toBe('Sat 26 Sep, 02:00 IST');
    expect(shifts.toIstClock('2026-09-25T20:30:00Z')).toBe('02:00');
  });
});
