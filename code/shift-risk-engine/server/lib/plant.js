'use strict';

const fs = require('./freshservice');
const shifts = require('./shifts');

const OBJECT_TITLES = {
  equipment: 'Plant Equipment',
  calendar: 'Shift Calendar',
  workRules: 'Work Rules',
  stationRequirements: 'Station Requirements',
  workerSkills: 'Worker Skills',
  roster: 'Shift Roster'
};

const OBJECT_MAP_KEY = 'plant:object_ids';
const STATIC_KEY = 'plant:static';
const STATIC_TTL_MS = 60 * 60 * 1000;

const WORKED_STATUSES = ['Worked', 'Planned', 'Backfilled'];

async function dbGet(key) {
  try {
    return await $db.get(key);
  } catch {
    return null;
  }
}

async function dbSet(key, value) {
  try {
    await $db.set(key, value);
  } catch (error) {
    console.error('[plant] could not write cache', key, error && error.message);
  }
}

function fresh(entry) {
  return entry && entry.cachedAt && Date.now() - entry.cachedAt < STATIC_TTL_MS;
}

// Object ids differ per Freshservice account, so resolve them by title once
// rather than hard-coding the ids of one instance.
async function objectIds() {
  const cached = await dbGet(OBJECT_MAP_KEY);
  if (cached && cached.ids) return cached.ids;

  const body = await $request.invokeTemplate('listObjects', {});
  const parsed = JSON.parse(body.response || '{}');
  const objects = parsed.custom_objects || [];
  const byTitle = {};
  objects.forEach((o) => { byTitle[String(o.title || '').trim()] = o.id; });

  const ids = {};
  const missing = [];
  Object.keys(OBJECT_TITLES).forEach((key) => {
    const id = byTitle[OBJECT_TITLES[key]];
    if (id) ids[key] = id; else missing.push(OBJECT_TITLES[key]);
  });
  if (missing.length) {
    throw new Error(`These custom objects are missing from Freshservice: ${missing.join(', ')}`);
  }
  await dbSet(OBJECT_MAP_KEY, { ids, cachedAt: Date.now() });
  return ids;
}

function toNumber(value, fallback) {
  const n = Number(String(value === null || value === undefined ? '' : value).trim());
  return Number.isFinite(n) ? n : fallback;
}

function isTrue(value) {
  if (value === true) return true;
  const text = String(value === null || value === undefined ? '' : value).trim().toLowerCase();
  return text === 'true' || text === 'yes' || text === '1';
}

async function loadStatic() {
  const cached = await dbGet(STATIC_KEY);
  if (fresh(cached)) return cached.data;

  const ids = await objectIds();
  const [equipment, calendar, workRules, stationRequirements, workerSkills] = await Promise.all([
    fs.listObjectRecords(ids.equipment),
    fs.listObjectRecords(ids.calendar),
    fs.listObjectRecords(ids.workRules),
    fs.listObjectRecords(ids.stationRequirements),
    fs.listObjectRecords(ids.workerSkills)
  ]);

  const data = { equipment, calendar, workRules, stationRequirements, workerSkills };
  await dbSet(STATIC_KEY, { data, cachedAt: Date.now() });
  return data;
}

async function invalidateStatic() {
  await dbSet(STATIC_KEY, { data: null, cachedAt: 0 });
}

// The roster is written to during a demo (absence, backfill) so it is always
// read live rather than cached.
async function loadRoster() {
  const ids = await objectIds();
  // The plain list returns only the 100 most recently updated rows, so a roster past
  // 100 rows silently loses its oldest shifts (and with them the 48-hour count).
  // One query per shift letter keeps every read under the cap.
  const parts = await Promise.all(
    ['A', 'B', 'C'].map((letter) => fs.queryObjectRecords(ids.roster, `shift : '${letter}'`))
  );
  const seen = {};
  return [].concat(...parts).filter((r) => {
    const key = r.bo_display_id;
    if (seen[key]) return false;
    seen[key] = true;
    return true;
  });
}

async function loadPeople() {
  const requesters = await fs.listRequesters();
  return requesters
    .map((r) => {
      const cf = r.custom_fields || {};
      return {
        requesterId: r.id,
        employeeId: cf.employee_id || null,
        name: [r.first_name, r.last_name].filter(Boolean).join(' ').trim(),
        email: r.primary_email,
        employer: cf.employer || null,
        homeLine: cf.home_line || null,
        language: cf.preferred_language || null,
        overtimeConsent: isTrue(cf.overtime_consent),
        nightShiftConsent: isTrue(cf.night_shift_consent),
        companyTransport: isTrue(cf.company_transport_arranged),
        nightShiftConsentRequired: isTrue(cf.night_shift_consent_required)
      };
    })
    .filter((p) => p.employeeId);
}

function ruleLimit(workRules, ruleId, fallback) {
  const row = (workRules || []).find((r) => r.rule_id === ruleId);
  return row ? toNumber(row.limit, fallback) : fallback;
}

function ruleText(workRules, ruleId) {
  const row = (workRules || []).find((r) => r.rule_id === ruleId);
  return row ? { rule: row.rule, explanation: row.plain_explanation, limit: row.limit, unit: row.unit } : null;
}

function rosterCounts(roster) {
  return (roster || []).filter((r) => WORKED_STATUSES.indexOf(r.status) !== -1);
}

function hoursInWindow(roster, employeeId, fromDate, toDate) {
  return rosterCounts(roster)
    .filter((r) => r.employee_id === employeeId)
    .filter((r) => r.date >= fromDate && r.date <= toDate)
    .reduce((sum, r) => sum + toNumber(r.planned_hours, 0), 0);
}

// Counts back from the given shift date while every preceding day also has a
// Shift C row for that worker, which is what "nights in a row" means.
function consecutiveNights(roster, employeeId, shiftDate) {
  const nights = new Set(
    rosterCounts(roster)
      .filter((r) => r.employee_id === employeeId && shifts.normaliseShift(r.shift) === 'C')
      .map((r) => shifts.parseShiftDate(r.date))
  );
  if (!nights.has(shifts.parseShiftDate(shiftDate))) return 0;
  let count = 0;
  let cursor = shifts.parseShiftDate(shiftDate);
  while (nights.has(cursor)) {
    count += 1;
    cursor = shifts.addDays(cursor, -1);
  }
  return count;
}

function skillsFor(workerSkills, employeeId) {
  return (workerSkills || []).filter((s) => s.employee_id === employeeId);
}

function holdsSkill(workerSkills, employeeId, skillCode, minimumLevel) {
  return skillsFor(workerSkills, employeeId).some(
    (s) => s.skill_code === skillCode && toNumber(s.level, 0) >= toNumber(minimumLevel, 0)
  );
}

function certifiedFor(workerSkills, skillCode, minimumLevel) {
  return (workerSkills || []).filter(
    (s) => s.skill_code === skillCode && toNumber(s.level, 0) >= toNumber(minimumLevel, 0)
  );
}

function rosterRowsFor(roster, line, shiftDate, shift) {
  const letter = shifts.normaliseShift(shift);
  const date = shifts.parseShiftDate(shiftDate);
  return (roster || []).filter(
    (r) =>
      shifts.parseShiftDate(r.date) === date &&
      shifts.normaliseShift(r.shift) === letter &&
      (r.line === line || r.line === 'ALL')
  );
}

exports = {
  OBJECT_TITLES,
  WORKED_STATUSES,
  objectIds,
  loadStatic,
  invalidateStatic,
  loadRoster,
  loadPeople,
  toNumber,
  isTrue,
  ruleLimit,
  ruleText,
  hoursInWindow,
  consecutiveNights,
  skillsFor,
  holdsSkill,
  certifiedFor,
  rosterRowsFor
};
