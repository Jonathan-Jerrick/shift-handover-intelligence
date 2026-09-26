'use strict';

const plant = require('./plant');
const shifts = require('./shifts');
const ctxlib = require('./context');

const SEVEN_DAY_SPAN = 6;

function limits(staticData) {
  const rules = staticData.workRules;
  return {
    dailyHours: plant.ruleLimit(rules, 'RULE-01', 8),
    weeklyHours: plant.ruleLimit(rules, 'RULE-02', 48),
    restHours: plant.ruleLimit(rules, 'RULE-03', 12),
    consecutiveNights: plant.ruleLimit(rules, 'RULE-07', 3)
  };
}

function rosterRowsForWorker(roster, employeeId) {
  return (roster || [])
    .filter((r) => r.employee_id === employeeId)
    .filter((r) => plant.WORKED_STATUSES.indexOf(r.status) !== -1);
}

// Rest is measured from the end of the worker's latest rostered shift to the
// start of the shift being considered.
function restHoursBefore(roster, employeeId, shiftDate, shift) {
  const startUtc = shifts.shiftStartUtc(shiftDate, shift).getTime();
  const ends = rosterRowsForWorker(roster, employeeId)
    .map((r) => {
      const letter = shifts.normaliseShift(r.shift);
      if (!letter) return null;
      return shifts.shiftEndUtc(r.date, letter).getTime();
    })
    .filter((t) => t !== null && t <= startUtc);
  if (!ends.length) return null;
  return (startUtc - Math.max(...ends)) / (60 * 60 * 1000);
}

function hoursInSevenDays(roster, employeeId, shiftDate) {
  const from = shifts.addDays(shiftDate, -SEVEN_DAY_SPAN);
  return plant.hoursInWindow(roster, employeeId, from, shiftDate);
}

function isOnLeaveOrAbsent(ctx, employeeId, shiftDate, shift) {
  const letter = shifts.normaliseShift(shift);
  const date = shifts.parseShiftDate(shiftDate);

  const rosterSays = (ctx.roster || []).find(
    (r) =>
      r.employee_id === employeeId &&
      shifts.parseShiftDate(r.date) === date &&
      shifts.normaliseShift(r.shift) === letter &&
      ['On leave', 'Absent', 'Replaced'].indexOf(r.status) !== -1
  );
  if (rosterSays) return `the roster marks them ${String(rosterSays.status).toLowerCase()} for this shift`;

  const absence = ctxlib.absencesFor(ctx.allTickets, date, letter).find(
    (t) => ctxlib.cf(t).owner_employee_id === employeeId
  );
  if (absence) return 'they have called in absent for this shift';

  const leave = ctxlib.approvedLeaveFor(ctx.allTickets, employeeId).find(
    (t) => String(ctxlib.cf(t).shift_date || '').slice(0, 10) === date
  );
  if (leave) return 'they are on approved leave that day';

  return null;
}

function alreadyOnThisShift(ctx, employeeId, shiftDate, shift) {
  const letter = shifts.normaliseShift(shift);
  const date = shifts.parseShiftDate(shiftDate);
  return (ctx.roster || []).find(
    (r) =>
      r.employee_id === employeeId &&
      shifts.parseShiftDate(r.date) === date &&
      shifts.normaliseShift(r.shift) === letter &&
      plant.WORKED_STATUSES.indexOf(r.status) !== -1
  ) || null;
}

function nightConsentBlockers(person, shift) {
  if (shifts.normaliseShift(shift) !== 'C') return [];
  if (!person || !person.nightShiftConsentRequired) return [];
  const blockers = [];
  if (!person.nightShiftConsent) blockers.push('their night-shift consent is not on file');
  if (!person.companyTransport) blockers.push('company transport is not arranged for them');
  return blockers;
}

function consentBlockers(person, shift, needsOvertime) {
  if (!person) return [];
  const blockers = [];
  if (needsOvertime && !person.overtimeConsent) {
    blockers.push('they have no overtime consent on file, and covering this would be overtime');
  }
  return blockers.concat(nightConsentBlockers(person, shift));
}

function restBlocker(roster, employeeId, shiftDate, shift, lim) {
  const rest = restHoursBefore(roster, employeeId, shiftDate, shift);
  if (rest === null || rest >= lim.restHours) return null;
  return `they would get only ${Math.round(rest)} hours off since their last shift, and the rest rule needs ${lim.restHours}`;
}

function weeklyBlocker(roster, employeeId, shiftDate, onShift, lim) {
  if (onShift) return null;
  const worked = hoursInSevenDays(roster, employeeId, shiftDate);
  if (worked + lim.dailyHours <= lim.weeklyHours) return null;
  return `they are already on ${worked} hours in 7 days, and adding this shift would pass the ${lim.weeklyHours}-hour limit`;
}

function nightsBlocker(nights, shift, lim) {
  if (shifts.normaliseShift(shift) !== 'C' || nights <= lim.consecutiveNights) return null;
  return `this would be their night number ${nights} in a row, and the limit is ${lim.consecutiveNights}`;
}

// Returns one candidate assessment: can they cover, and if not, why not, in
// words a supervisor can repeat to the person without translating anything.
function assess(ctx, employeeId, options) {
  const opts = options || {};
  const shiftDate = opts.shiftDate || ctx.shiftDate;
  const shift = opts.shift || ctx.shift;
  const lim = limits(ctx.staticData);
  const person = ctxlib.personBy(ctx.people, employeeId);
  const name = person ? person.name : `the worker with ID ${employeeId}`;
  const onShift = alreadyOnThisShift(ctx, employeeId, shiftDate, shift);
  const nights = plant.consecutiveNights(ctx.roster, employeeId, shiftDate);
  const rest = restHoursBefore(ctx.roster, employeeId, shiftDate, shift);
  const worked = hoursInSevenDays(ctx.roster, employeeId, shiftDate);

  const blockers = [
    isOnLeaveOrAbsent(ctx, employeeId, shiftDate, shift),
    restBlocker(ctx.roster, employeeId, shiftDate, shift, lim),
    weeklyBlocker(ctx.roster, employeeId, shiftDate, onShift, lim),
    nightsBlocker(nights, shift, lim)
  ]
    .filter(Boolean)
    .concat(consentBlockers(person, shift, !onShift));

  return buildAssessment({ employeeId, name, onShift, nights, rest, worked, blockers });
}

function buildAssessment(parts) {
  const { employeeId, name, onShift, nights, rest, worked, blockers } = parts;
  const blocked = blockers.length > 0;
  return {
    employee_id: employeeId,
    name,
    can_cover: !blocked,
    already_on_shift: Boolean(onShift),
    already_on_line: onShift ? onShift.line : null,
    hours_in_7_days: worked,
    rest_hours: rest === null ? null : Math.round(rest),
    consecutive_nights: nights,
    reason: blocked ? `${name} cannot cover because ${blockers.join('; and ')}.` : `${name} can cover.`,
    blockers
  };
}

// Ranked the way a planner would: someone already at work whose own line stays
// covered costs nothing, then whoever is most rested, then whoever has worked least.
function rankCandidates(ctx, employeeIds, options) {
  const assessments = employeeIds.map((id) => assess(ctx, id, options));
  const eligible = assessments.filter((a) => a.can_cover);
  const blocked = assessments.filter((a) => !a.can_cover);

  eligible.sort((a, b) => {
    if (a.already_on_shift !== b.already_on_shift) return a.already_on_shift ? -1 : 1;
    const restA = a.rest_hours === null ? 999 : a.rest_hours;
    const restB = b.rest_hours === null ? 999 : b.rest_hours;
    if (restA !== restB) return restB - restA;
    return a.hours_in_7_days - b.hours_in_7_days;
  });

  return { eligible, blocked, all: eligible.concat(blocked) };
}

exports = {
  limits,
  restHoursBefore,
  hoursInSevenDays,
  isOnLeaveOrAbsent,
  alreadyOnThisShift,
  consentBlockers,
  nightConsentBlockers,
  assess,
  rankCandidates
};
