'use strict';

const shifts = require('../shifts');
const plant = require('../plant');
const ctxlib = require('../context');
const availability = require('../availability');
const u = require('../util');

const RULE_NAME = 'Missing skill for planned work';
const PRIORITY = 3;
const PRODUCTION_PLANNER = 'EMP-004';

// The people judged are the crew actually on the floor when the work starts,
// not the crew of the shift the window opens with. A job planned for 10:00 is
// Shift A's job even when it falls inside Shift C's 24-hour lookahead.
function peopleOnShift(ctx, shiftDate, shift) {
  return plant
    .rosterRowsFor(ctx.roster, ctx.line, shiftDate, shift)
    .filter((r) => ['Planned', 'Worked', 'Backfilled'].indexOf(r.status) !== -1)
    .filter((r) => !availability.isOnLeaveOrAbsent(ctx, r.employee_id, shiftDate, shift))
    .map((r) => r.employee_id);
}

function whoIsOnShiftText(ctx, onShift) {
  if (!onShift.length) return 'Nobody is rostered and available';
  return onShift.map((id) => `${ctxlib.personLabel(ctx.people, id)} (${id})`).join(', ');
}

function checkedText(whyNot) {
  if (!whyNot.length) return 'No other worker in the plant holds this certification at all.';
  return `Every other certified worker in the plant has been checked: ${whyNot.join(' ')}`;
}

function supervisorPhrase(supervisor) {
  if (!supervisor) return 'The incoming shift supervisor';
  return `${supervisor.name} (${supervisor.employeeId})`;
}

function plannerPhrase(planner) {
  if (!planner) return '';
  return ` ${planner.name} (${PRODUCTION_PLANNER}), production planner, needs to know because moving the work is their call.`;
}

function optionsFor(bestHope) {
  if (bestHope) {
    return [
      `Call ${bestHope.name} (${bestHope.employee_id}) in to cover - they are the one certified person who clears every work rule.`,
      'Move the planned work to a shift that already has a certified person on the roster.',
      'Ask the production planner to drop this work from tonight and re-plan it.'
    ];
  }
  return [
    'Move the planned work to a shift that has a certified person rostered.',
    'Ask the production planner to drop this work from tonight and re-plan it.',
    'If it truly cannot move, HR must approve a named exception in writing before anyone starts.'
  ];
}

function buildRisk(ctx, change, facts) {
  const fields = ctxlib.cf(change);
  const { skillCode, level, skillName, onShift, ranked, workShift } = facts;
  const crewShift = workShift.shift;
  const crewDate = workShift.shiftDate;
  const supervisor = ctx.supervisor;
  const planner = ctxlib.personBy(ctx.people, PRODUCTION_PLANNER);
  const startText = shifts.toIstText(change.planned_start_date);
  const clock = shifts.toIstClock(change.planned_start_date);
  const bestHope = ranked.eligible.length ? ranked.eligible[0] : null;
  const leadLabel = ctxlib.personLabel(ctx.people, fields.lead_employee_id, 'nobody named');

  return {
    key: `RISK-MISSING-SKILL-${fields.record_id}-${skillCode}`,
    ruleName: RULE_NAME,
    priority: PRIORITY,
    line: ctx.line,
    shift: ctx.shift,
    shiftDate: ctx.shiftDate,
    powerCircuitId: u.or(fields.power_circuit_id, null),
    ownerEmployeeId: u.employeeIdOf(supervisor),
    requesterEmail: u.emailOf(supervisor),
    headline: `nobody on Shift ${crewShift} is certified for ${skillName} and the ${clock} planned work needs it`,
    oneLine:
      `Planned work at ${clock} needs ${skillName} at level ${level} or above, and not one person ` +
      `rostered on Shift ${crewShift} holds it.`,
    factOne: {
      kind: 'change',
      id: change.id,
      recordId: fields.record_id,
      what: `${change.subject}. It requires ${skillName} (${skillCode}) at level ${level} or above.`,
      who: `${leadLabel} (${u.or(fields.lead_employee_id, 'no employee ID')}) is recorded as the lead`,
      when: `Planned to start ${startText}`
    },
    factTwo: {
      kind: 'roster',
      id: null,
      recordId: `ROSTER-${ctx.line}-${crewDate}-${crewShift}`,
      what:
        `${onShift.length} people are available on ${ctx.line} for Shift ${crewShift}, and none of them ` +
        `holds ${skillName} at the level this work needs.`,
      who: whoIsOnShiftText(ctx, onShift),
      when: `Shift ${crewShift} on ${shifts.shiftDateLabel(crewDate)}`
    },
    mechanism:
      `${skillName} is a certified skill because doing it wrong damages equipment or hurts somebody. ` +
      'With nobody certified on shift, the work either does not happen, which stops the line, or it ' +
      'happens anyway with an uncertified person, which is how people get hurt. The second is the ' +
      'likelier outcome at two in the morning with a production target to hit. ' +
      checkedText(ranked.all.map((a) => a.reason)),
    whoMustAct:
      `${supervisorPhrase(supervisor)}, incoming Shift ${ctx.shift} supervisor, before ${startText}. The work falls in Shift ${crewShift}.` +
      plannerPhrase(planner),
    options: optionsFor(bestHope)
  };
}

function assessChange(ctx, change) {
  const fields = ctxlib.cf(change);
  const when = shifts.shiftContaining(change.planned_start_date);
  if (!when) return null;

  const onShift = peopleOnShift(ctx, when.shiftDate, when.shift);
  const skillCode = fields.skill_code_needed;
  const level = plant.toNumber(fields.skill_level_needed, 0);
  const covered = onShift.some((id) => plant.holdsSkill(ctx.staticData.workerSkills, id, skillCode, level));
  if (covered) return null;

  const certified = plant.certifiedFor(ctx.staticData.workerSkills, skillCode, level);
  const others = certified.map((s) => s.employee_id).filter((id) => onShift.indexOf(id) === -1);
  return {
    skillCode,
    level,
    skillName: certified.length ? certified[0].skill : skillCode,
    onShift,
    workShift: when,
    ranked: availability.rankCandidates(ctx, others, { shiftDate: when.shiftDate, shift: when.shift })
  };
}

function detect(ctx) {
  const risks = [];

  ctx.changes
    .filter((c) => ctxlib.cf(c).line === ctx.line)
    .filter((c) => ctxlib.cf(c).skill_code_needed)
    .filter((c) => shifts.isWithin(c.planned_start_date, ctx.window.startUtc, ctx.window.endUtc))
    .forEach((change) => {
      const facts = assessChange(ctx, change);
      if (facts) risks.push(buildRisk(ctx, change, facts));
    });

  return risks;
}

module.exports = { RULE_NAME, PRIORITY, detect };
