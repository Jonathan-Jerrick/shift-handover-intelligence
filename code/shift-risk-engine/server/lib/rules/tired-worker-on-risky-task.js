'use strict';

const shifts = require('../shifts');
const plant = require('../plant');
const ctxlib = require('../context');
const availability = require('../availability');

const RULE_NAME = 'Tired worker on risky task';
const PRIORITY = 3;
const LONG_DAY_HOURS = 10;

const RISKY_PHRASES = ['power shutdown', 'lock-out', 'lockout'];

function isRisky(riskType) {
  const text = String(riskType || '').toLowerCase();
  return RISKY_PHRASES.some((phrase) => text.indexOf(phrase) !== -1);
}

function hoursThatDay(roster, employeeId, shiftDate) {
  return plant.hoursInWindow(roster, employeeId, shiftDate, shiftDate);
}

const MECHANISM =
  'Power shutdown and lock-out work is a sequence with no forgiving steps: isolate, prove dead, lock, ' +
  'tag, and only then touch it. Missing one step leaves a circuit that looks dead and is not. ' +
  'Consecutive night shifts erode exactly the attention that sequence depends on, which is why the ' +
  'plant wrote a limit down rather than leaving it to judgement. The limit is now being passed ' +
  'on the one task it was written for.';

function groundsFor(nights, dayHours, tooManyNights, tooLongDay) {
  const grounds = [];
  if (tooManyNights) grounds.push(`this is night number ${nights} in a row for them`);
  if (tooLongDay) grounds.push(`they are rostered ${dayHours} hours that day`);
  return grounds;
}

function rosterFactText(name, nights, dayHours, tooLongDay, rule07) {
  const plural = nights === 1 ? '' : 's';
  const dayClause = tooLongDay ? `, and ${dayHours} rostered hours on the day itself` : '';
  const ruleClause = rule07 ? `${rule07.rule}: ${rule07.explanation}` : '';
  return `The roster shows ${name} on ${nights} night shift${plural} in a row ending with this one${dayClause}. ${ruleClause}`;
}

function supervisorPhrase(supervisor) {
  if (!supervisor) return 'The incoming shift supervisor';
  return `${supervisor.name} (${supervisor.employeeId})`;
}

function buildRisk(ctx, change, facts) {
  const fields = ctxlib.cf(change);
  const { employeeId, name, nights, dayHours, tooLongDay, grounds } = facts;
  const supervisor = ctx.supervisor;
  const rule07 = plant.ruleText(ctx.staticData.workRules, 'RULE-07');
  const startText = shifts.toIstText(change.planned_start_date);
  const clock = shifts.toIstClock(change.planned_start_date);
  const taskName = String(fields.risk_type || 'high-risk task').toLowerCase();

  return {
    key: `RISK-TIRED-WORKER-${fields.record_id}-${employeeId}`,
    ruleName: RULE_NAME,
    priority: PRIORITY,
    line: ctx.line,
    shift: ctx.shift,
    shiftDate: ctx.shiftDate,
    powerCircuitId: fields.power_circuit_id || null,
    ownerEmployeeId: supervisor ? supervisor.employeeId : null,
    requesterEmail: supervisor ? supervisor.email : null,
    headline: `${name} has the ${clock} ${taskName} and ${grounds[0]}`,
    oneLine:
      `The person given tonight's ${taskName} at ${clock} is past the plant's own fatigue limit, ` +
      `because ${grounds.join(' and ')}.`,
    factOne: {
      kind: 'change',
      id: change.id,
      recordId: fields.record_id,
      what: `${change.subject}. The task is recorded as "${fields.risk_type}", which is the kind of work the plant restricts by fatigue.`,
      who: `${name} (${employeeId}) is the task owner`,
      when: `Planned to start ${startText}`
    },
    factTwo: {
      kind: 'roster',
      id: null,
      recordId: `ROSTER-${employeeId}-${ctx.shiftDate}`,
      what: rosterFactText(name, nights, dayHours, tooLongDay, rule07),
      who: `${name} (${employeeId})`,
      when: `Shift ${ctx.shift} on ${shifts.shiftDateLabel(ctx.shiftDate)}`
    },
    mechanism: MECHANISM,
    whoMustAct: `${supervisorPhrase(supervisor)}, incoming Shift ${ctx.shift} supervisor, before ${startText}.`,
    options: [
      `Give the shutdown to a rested certified electrician and leave ${name} on normal duties.`,
      'Move the work to a shift where a rested certified person is already rostered.',
      'If neither is possible, HR must approve a written exception naming who accepted the risk.'
    ]
  };
}

function assessChange(ctx, change, lim) {
  const fields = ctxlib.cf(change);
  const employeeId = fields.task_owner_employee_id;
  const nights = plant.consecutiveNights(ctx.roster, employeeId, ctx.shiftDate);
  const dayHours = hoursThatDay(ctx.roster, employeeId, ctx.shiftDate);
  const tooManyNights = nights >= lim.consecutiveNights + 1;
  const tooLongDay = dayHours > LONG_DAY_HOURS;
  if (!tooManyNights && !tooLongDay) return null;

  const person = ctxlib.personBy(ctx.people, employeeId);
  return {
    employeeId,
    name: person ? person.name : `the worker with ID ${employeeId}`,
    nights,
    dayHours,
    tooLongDay,
    grounds: groundsFor(nights, dayHours, tooManyNights, tooLongDay)
  };
}

function detect(ctx) {
  const lim = availability.limits(ctx.staticData);
  const risks = [];

  ctx.changes
    .filter((c) => ctxlib.cf(c).line === ctx.line)
    .filter((c) => isRisky(ctxlib.cf(c).risk_type))
    .filter((c) => ctxlib.cf(c).task_owner_employee_id)
    .filter((c) => shifts.isWithin(c.planned_start_date, ctx.window.startUtc, ctx.window.endUtc))
    .forEach((change) => {
      const facts = assessChange(ctx, change, lim);
      if (facts) risks.push(buildRisk(ctx, change, facts));
    });

  return risks;
}

module.exports = { RULE_NAME, PRIORITY, detect };
