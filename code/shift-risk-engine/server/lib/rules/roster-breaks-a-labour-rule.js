'use strict';

const shifts = require('../shifts');
const plant = require('../plant');
const ctxlib = require('../context');
const availability = require('../availability');
const u = require('../util');

const RULE_NAME = 'Roster breaks a labour rule';
const PRIORITY = 3;

function weeklyBreach(ctx, row, lim) {
  const worked = availability.hoursInSevenDays(ctx.roster, row.employee_id, ctx.shiftDate);
  if (worked <= lim.weeklyHours) return null;
  return {
    ruleId: 'RULE-02',
    summary: `${worked} rostered hours in 7 days, above the ${lim.weeklyHours}-hour limit`,
    detail: `Counting only shifts marked Worked, Planned or Backfilled, they reach ${worked} hours across the 7 days ending ${shifts.shiftDateLabel(ctx.shiftDate)}.`
  };
}

function restBreach(ctx, row, lim) {
  const rest = availability.restHoursBefore(ctx.roster, row.employee_id, ctx.shiftDate, ctx.shift);
  if (rest === null || rest >= lim.restHours) return null;
  return {
    ruleId: 'RULE-03',
    summary: `only ${Math.round(rest)} hours of rest before this shift, against a ${lim.restHours}-hour minimum`,
    detail: `Their previous rostered shift ends less than ${lim.restHours} hours before Shift ${ctx.shift} starts.`
  };
}

function overtimeBreach(ctx, row, lim) {
  const hours = plant.toNumber(row.planned_hours, 0);
  if (hours <= lim.dailyHours) return null;
  const person = ctxlib.personBy(ctx.people, row.employee_id);
  if (person && person.overtimeConsent) return null;
  return {
    ruleId: 'RULE-04',
    summary: `${hours} planned hours without overtime consent on file`,
    detail: `Anything past ${lim.dailyHours} hours is overtime, and overtime can only be offered to workers whose consent is recorded.`
  };
}

function nightConsentBreach(ctx, row) {
  if (shifts.normaliseShift(ctx.shift) !== 'C') return null;
  const person = ctxlib.personBy(ctx.people, row.employee_id);
  if (!person || !person.nightShiftConsentRequired) return null;
  const missing = [];
  if (!person.nightShiftConsent) missing.push('night-shift consent is not on file');
  if (!person.companyTransport) missing.push('company transport is not arranged');
  if (!missing.length) return null;
  return {
    ruleId: 'RULE-05',
    summary: `rostered on nights while ${missing.join(' and ')}`,
    detail: 'The plant requires both a recorded consent and arranged transport before this worker is put on Shift C.'
  };
}

function detect(ctx) {
  const lim = availability.limits(ctx.staticData);
  const rows = plant
    .rosterRowsFor(ctx.roster, ctx.line, ctx.shiftDate, ctx.shift)
    .filter((r) => plant.WORKED_STATUSES.indexOf(r.status) !== -1);

  const hr = ctxlib.personBy(ctx.people, ctx.roles.hrManager);
  const risks = [];

  rows.forEach((row) => {
    const breaches = [
      weeklyBreach(ctx, row, lim),
      restBreach(ctx, row, lim),
      overtimeBreach(ctx, row, lim),
      nightConsentBreach(ctx, row)
    ].filter(Boolean);

    breaches.forEach((breach) => risks.push(buildRisk(ctx, row, breach, hr)));
  });

  return risks;
}

function secondOption(breach, name) {
  if (breach.ruleId === 'RULE-05') {
    return `Record the missing consent and arrange company transport before the shift starts, if ${name} agrees.`;
  }
  return 'Reduce the rostered hours so the limit is not passed.';
}

function ruleFactText(rule, breachRuleId) {
  if (!rule) return `Plant rule ${breachRuleId} applies here.`;
  return `${rule.rule}. ${rule.explanation}`;
}

function buildRisk(ctx, row, breach, hr) {
  const person = ctxlib.personBy(ctx.people, row.employee_id);
  const name = u.nameOf(person, u.or(row.worker, `the worker with ID ${row.employee_id}`));
  const rule = plant.ruleText(ctx.staticData.workRules, breach.ruleId);
  const hrName = u.nameOf(hr, 'The HR and Time Office Manager');
  const ruleLabel = rule ? rule.rule.toLowerCase() : breach.ruleId;
  const startClock = shifts.toIstClock(shifts.shiftStartUtc(ctx.shiftDate, ctx.shift));

  return {
        key: `RISK-LABOUR-RULE-${breach.ruleId}-${row.employee_id}-${ctx.shiftDate}-${ctx.shift}`,
        ruleName: RULE_NAME,
        priority: PRIORITY,
        line: ctx.line,
        shift: ctx.shift,
        shiftDate: ctx.shiftDate,
        ownerEmployeeId: ctx.roles.hrManager,
        requesterEmail: u.emailOf(hr),
        headline: `${name} is ${breach.summary}`,
        oneLine: `The roster for Shift ${ctx.shift} puts ${name} in breach of ${ruleLabel}.`,
        factOne: {
          kind: 'roster',
          id: null,
          recordId: row.roster_id,
          what: `${name} is rostered as ${u.or(row.role, 'a worker')} for ${u.or(row.planned_hours, 'an unrecorded number of')} hours, status ${row.status}.`,
          who: `${name} (${row.employee_id})`,
          when: `Shift ${ctx.shift} on ${shifts.shiftDateLabel(ctx.shiftDate)}`
        },
        factTwo: {
          kind: 'rule',
          id: null,
          recordId: breach.ruleId,
          what: ruleFactText(rule, breach.ruleId),
          who: 'Applies to every worker on site',
          when: breach.detail
        },
        mechanism:
          'These limits are not paperwork. They exist because tired people on a moving line get hurt, and ' +
          'because a consent that was never recorded cannot be produced afterwards when someone asks who ' +
          'agreed to this. Rostering through the limit means the plant is out of compliance from the moment ' +
          'the shift starts, and the person carrying the consequence is the worker, not the roster.',
        whoMustAct:
          `${hrName} (${ctx.roles.hrManager}), HR and Time Office Manager, before Shift ${ctx.shift} ` +
          `starts at ${startClock} IST.`,
        options: [
          `Take ${name} off this shift and backfill the role with someone who clears the rule.`,
          secondOption(breach, name),
          'If the shift genuinely cannot be covered otherwise, HR records a written exception naming who approved it.'
        ]
  };
}

module.exports = { RULE_NAME, PRIORITY, detect };
