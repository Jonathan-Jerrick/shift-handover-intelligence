'use strict';

const IST_OFFSET_MINUTES = 330;
const DAY_MS = 24 * 60 * 60 * 1000;

const SHIFTS = {
  A: { code: 'A', name: 'Shift A (morning)', startHour: 6, startMinute: 0, hours: 8 },
  B: { code: 'B', name: 'Shift B (afternoon)', startHour: 14, startMinute: 0, hours: 8 },
  C: { code: 'C', name: 'Shift C (night)', startHour: 22, startMinute: 0, hours: 8 }
};

const ORDER = ['A', 'B', 'C'];

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function normaliseShift(shift) {
  const raw = String(shift || '').trim().toUpperCase();
  const letter = raw.startsWith('SHIFT-') ? raw.slice(6) : raw;
  return SHIFTS[letter] ? letter : null;
}

function parseShiftDate(shiftDate) {
  const text = String(shiftDate || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new Error(`shift_date must look like YYYY-MM-DD, got "${shiftDate}"`);
  }
  return text;
}

function addDays(shiftDate, days) {
  const base = Date.parse(`${parseShiftDate(shiftDate)}T00:00:00Z`);
  return new Date(base + days * DAY_MS).toISOString().slice(0, 10);
}

function daysBetween(fromDate, toDate) {
  const a = Date.parse(`${parseShiftDate(fromDate)}T00:00:00Z`);
  const b = Date.parse(`${parseShiftDate(toDate)}T00:00:00Z`);
  return Math.round((b - a) / DAY_MS);
}

// A shift that starts at 22:00 IST starts at 16:30 UTC on the same calendar day,
// because IST is a fixed +5:30 with no daylight saving.
function shiftStartUtc(shiftDate, shift) {
  const letter = normaliseShift(shift);
  if (!letter) throw new Error(`Unknown shift "${shift}"`);
  const def = SHIFTS[letter];
  const midnightIst = Date.parse(`${parseShiftDate(shiftDate)}T00:00:00Z`);
  const minutesIntoDay = def.startHour * 60 + def.startMinute;
  return new Date(midnightIst + (minutesIntoDay - IST_OFFSET_MINUTES) * 60 * 1000);
}

function shiftEndUtc(shiftDate, shift) {
  const letter = normaliseShift(shift);
  const def = SHIFTS[letter];
  return new Date(shiftStartUtc(shiftDate, shift).getTime() + def.hours * 60 * 60 * 1000);
}

// The shift that takes over at a handover boundary. Shift C hands over to Shift A
// of the following day, which is why the date rolls forward only for C.
function nextShift(shiftDate, fromShift) {
  const letter = normaliseShift(fromShift);
  if (!letter) throw new Error(`Unknown shift "${fromShift}"`);
  const index = ORDER.indexOf(letter);
  const nextLetter = ORDER[(index + 1) % ORDER.length];
  const rolls = letter === 'C';
  return { shift: nextLetter, shiftDate: rolls ? addDays(shiftDate, 1) : parseShiftDate(shiftDate) };
}

// "Next shift window" in the rules means: from the start of the incoming shift
// until 24 hours later, not just the 8 hours that shift is on the floor.
function nextShiftWindow(shiftDate, fromShift) {
  const next = nextShift(shiftDate, fromShift);
  const start = shiftStartUtc(next.shiftDate, next.shift);
  return {
    shift: next.shift,
    shiftDate: next.shiftDate,
    startUtc: start,
    endUtc: new Date(start.getTime() + DAY_MS)
  };
}

function shiftForHour(hour) {
  if (hour < 6) return { shift: 'C', rollBack: true };
  if (hour < 14) return { shift: 'A', rollBack: false };
  if (hour < 22) return { shift: 'B', rollBack: false };
  return { shift: 'C', rollBack: false };
}

// Which shift is actually on the floor at a given moment. Shift C runs past
// midnight but belongs to the day it started, so the small hours roll back.
function shiftContaining(instant) {
  const t = instant instanceof Date ? instant.getTime() : Date.parse(instant);
  if (Number.isNaN(t)) return null;
  const ist = new Date(t + IST_OFFSET_MINUTES * 60 * 1000);
  const date = ist.toISOString().slice(0, 10);
  const found = shiftForHour(ist.getUTCHours());
  return { shift: found.shift, shiftDate: found.rollBack ? addDays(date, -1) : date };
}

function isWithin(instant, startUtc, endUtc) {
  const t = instant instanceof Date ? instant.getTime() : Date.parse(instant);
  if (Number.isNaN(t)) return false;
  return t >= startUtc.getTime() && t < endUtc.getTime();
}

function toIstText(value) {
  const t = value instanceof Date ? value.getTime() : Date.parse(value);
  if (Number.isNaN(t)) return 'an unknown time';
  const ist = new Date(t + IST_OFFSET_MINUTES * 60 * 1000);
  const hh = String(ist.getUTCHours()).padStart(2, '0');
  const mm = String(ist.getUTCMinutes()).padStart(2, '0');
  return `${DAY_NAMES[ist.getUTCDay()]} ${ist.getUTCDate()} ${MONTH_NAMES[ist.getUTCMonth()]}, ${hh}:${mm} IST`;
}

function toIstClock(value) {
  const t = value instanceof Date ? value.getTime() : Date.parse(value);
  if (Number.isNaN(t)) return '';
  const ist = new Date(t + IST_OFFSET_MINUTES * 60 * 1000);
  return `${String(ist.getUTCHours()).padStart(2, '0')}:${String(ist.getUTCMinutes()).padStart(2, '0')}`;
}

function shiftDateLabel(shiftDate) {
  const t = Date.parse(`${parseShiftDate(shiftDate)}T00:00:00Z`);
  const d = new Date(t);
  return `${DAY_NAMES[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]}`;
}

function shiftName(shift) {
  const letter = normaliseShift(shift);
  return letter ? SHIFTS[letter].name : String(shift);
}

function nowIstText() {
  return toIstText(new Date());
}

module.exports = {
  SHIFTS,
  ORDER,
  DAY_MS,
  normaliseShift,
  parseShiftDate,
  addDays,
  daysBetween,
  shiftStartUtc,
  shiftEndUtc,
  nextShift,
  nextShiftWindow,
  shiftContaining,
  isWithin,
  toIstText,
  toIstClock,
  shiftDateLabel,
  shiftName,
  nowIstText
};
