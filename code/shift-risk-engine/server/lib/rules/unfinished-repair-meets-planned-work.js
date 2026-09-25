'use strict';

const shifts = require('../shifts');
const ctxlib = require('../context');
const u = require('../util');

const RULE_NAME = 'Unfinished repair meets planned work';
const PRIORITY = 4;

// The repair descriptions carry a "Current state" line. That sentence is what a
// supervisor actually needs to read, so it is lifted out rather than summarised.
function currentState(ticket) {
  const text = String(ticket.description_text || ticket.description || '').replace(/<[^>]+>/g, ' ');
  const match = text.match(/Current state[:\s-]*([^.]*\.)/i);
  if (match) return match[1].trim();
  return 'The repair ticket does not record what is still undone.';
}

function mechanismFor(circuit) {
  return (
    `Both jobs touch power circuit ${circuit}. The repair has left the equipment part-fitted, and the ` +
    'planned work cuts power to that circuit and brings it back. A safety device that is only half ' +
    'installed does not announce itself when power returns: it simply reports healthy while ' +
    'protecting nobody. People would then work next to a guard that looks live and is not.'
  );
}

function buildRisk(ctx, repair, change) {
  const repairFields = ctxlib.cf(repair);
  const changeFields = ctxlib.cf(change);
  const circuit = repairFields.power_circuit_id;
  const owner = ctxlib.personLabel(ctx.people, repairFields.owner_employee_id, 'nobody named');
  const lead = ctxlib.personLabel(ctx.people, changeFields.lead_employee_id, 'nobody named');
  const maintenanceLead = ctxlib.personBy(ctx.people, ctx.roles.maintenanceLead);
  const leadName = u.nameOf(maintenanceLead, 'The Maintenance Lead');
  const startText = shifts.toIstText(change.planned_start_date);
  const clock = shifts.toIstClock(change.planned_start_date);
  const repairDate = String(repairFields.shift_date || '').slice(0, 10);

  return {
    key: `RISK-REPAIR-PLAN-${repairFields.record_id}-${changeFields.record_id}`,
    ruleName: RULE_NAME,
    priority: PRIORITY,
    line: ctx.line,
    shift: ctx.shift,
    shiftDate: ctx.shiftDate,
    powerCircuitId: circuit,
    machineId: u.or(repairFields.machine_id, null),
    ownerEmployeeId: ctx.roles.maintenanceLead,
    requesterEmail: u.emailOf(maintenanceLead),
    headline: `${repair.subject.replace(/^\[[^\]]*\]\s*/, '')} is still open when the ${clock} planned work restarts the same power circuit`,
    oneLine:
      `An unfinished repair on power circuit ${circuit} is still open, and planned work at ` +
      `${clock} switches that same circuit off and on again.`,
    factOne: {
      kind: 'ticket',
      id: repair.id,
      recordId: repairFields.record_id,
      what: `${repair.subject}. ${currentState(repair)}`,
      who: `${owner} (${u.or(repairFields.owner_employee_id, 'no employee ID on the ticket')}) owns this repair`,
      when: `Raised on ${shifts.shiftDateLabel(repairDate)}, Shift ${u.or(repairFields.shift, 'unknown')}, and still open`
    },
    factTwo: {
      kind: 'change',
      id: change.id,
      recordId: changeFields.record_id,
      what: `${change.subject}. This work is recorded as "${u.or(changeFields.risk_type, 'planned work')}" on power circuit ${circuit}.`,
      who: `${lead} (${u.or(changeFields.lead_employee_id, 'no employee ID on the change')}) leads it`,
      when: `Planned to start ${startText}`
    },
    mechanism: mechanismFor(circuit),
    whoMustAct: `${leadName} (${ctx.roles.maintenanceLead}), Maintenance Lead, before ${startText}.`,
    options: [
      `Finish and function-test the repair, and sign it off, before ${clock}.`,
      'Move the planned work to after the repair is signed off, so the circuit is only touched once.',
      'If neither is possible, physically lock out the affected station for the whole shift and staff the line without it.'
    ]
  };
}

function collidingChanges(ctx, circuit) {
  return ctx.changes
    .filter((c) => ctxlib.cf(c).power_circuit_id === circuit)
    .filter((c) => ctxlib.cf(c).line === ctx.line)
    .filter((c) => shifts.isWithin(c.planned_start_date, ctx.window.startUtc, ctx.window.endUtc));
}

function detect(ctx) {
  const repairs = ctxlib
    .categorised(ctx.tickets, 'Maintenance', 'Repair job')
    .filter((t) => ctxlib.cf(t).power_circuit_id);

  const risks = [];
  repairs.forEach((repair) => {
    collidingChanges(ctx, ctxlib.cf(repair).power_circuit_id).forEach((change) => {
      risks.push(buildRisk(ctx, repair, change));
    });
  });
  return risks;
}

module.exports = { RULE_NAME, PRIORITY, detect };
