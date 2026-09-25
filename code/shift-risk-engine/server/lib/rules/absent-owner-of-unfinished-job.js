'use strict';

const shifts = require('../shifts');
const plant = require('../plant');
const ctxlib = require('../context');
const u = require('../util');

const RULE_NAME = 'Absent owner of unfinished job';
const PRIORITY = 3;
const CONTINUES_FOR_DAYS = 2;

function offDutyDates(ctx, employeeId, fromDate, toDate) {
  const reasons = [];

  ctxlib.approvedLeaveFor(ctx.tickets, employeeId).forEach((leave) => {
    const date = String(ctxlib.cf(leave).shift_date || '').slice(0, 10);
    if (date >= fromDate && date <= toDate) {
      reasons.push({ date, why: 'approved leave', ticketId: leave.id, recordId: ctxlib.cf(leave).record_id });
    }
  });

  (ctx.roster || [])
    .filter((r) => r.employee_id === employeeId)
    .filter((r) => ['On leave', 'Absent'].indexOf(r.status) !== -1)
    .forEach((r) => {
      const date = shifts.parseShiftDate(r.date);
      if (date >= fromDate && date <= toDate) {
        reasons.push({ date, why: `the roster marks them ${String(r.status).toLowerCase()}`, ticketId: null, recordId: r.roster_id });
      }
    });

  return reasons.sort((a, b) => a.date.localeCompare(b.date));
}

function skillsClause(ctx, employeeId, ownerName) {
  const skills = plant.skillsFor(ctx.staticData.workerSkills, employeeId).map((s) => s.skill).filter(Boolean);
  if (!skills.length) return 'Nobody else has been named against the work.';
  return `${ownerName} is the person carrying ${skills.join(' and ')}, so the work does not simply pass to whoever is free.`;
}

function buildRisk(ctx, repair, reasons) {
  const fields = ctxlib.cf(repair);
  const employeeId = fields.owner_employee_id;
  const from = String(u.or(fields.shift_date, ctx.shiftDate)).slice(0, 10);
  const first = reasons[0];
  const owner = ctxlib.personBy(ctx.people, employeeId);
  const ownerName = u.nameOf(owner, `the worker with ID ${employeeId}`);
  const maintenanceLead = ctxlib.personBy(ctx.people, ctx.roles.maintenanceLead);
  const leadName = u.nameOf(maintenanceLead, 'The Maintenance Lead');

  return {
      key: `RISK-ABSENT-OWNER-${fields.record_id}-${employeeId}`,
      ruleName: RULE_NAME,
      priority: PRIORITY,
      line: ctx.line,
      shift: ctx.shift,
      shiftDate: ctx.shiftDate,
      powerCircuitId: u.or(fields.power_circuit_id, null),
      machineId: u.or(fields.machine_id, null),
      ownerEmployeeId: ctx.roles.maintenanceLead,
      requesterEmail: u.emailOf(maintenanceLead),
      headline: `${ownerName} owns an unfinished repair and is not at work on ${shifts.shiftDateLabel(first.date)}`,
      oneLine:
        `The only person named on an open repair is away on the day that repair is due to continue, ` +
        `so nobody is scheduled to finish it.`,
      factOne: {
        kind: 'ticket',
        id: repair.id,
        recordId: fields.record_id,
        what: `${repair.subject}. This repair is still open and is owned by one named person.`,
        who: `${ownerName} (${employeeId})`,
        when: `Raised on ${shifts.shiftDateLabel(from)}, Shift ${u.or(fields.shift, 'unknown')}`
      },
      factTwo: {
        kind: 'ticket',
        id: first.ticketId,
        recordId: first.recordId,
        what: `${ownerName} is not available on ${shifts.shiftDateLabel(first.date)} because of ${first.why}.`,
        who: `${ownerName} (${employeeId})`,
        when: reasons.map((r) => `${shifts.shiftDateLabel(r.date)} (${r.why})`).join('; ')
      },
      mechanism:
        'A repair with one owner and no cover does not pause politely. The job stays open, the equipment ' +
        'stays part-finished, and the next shift assumes someone else is on it. ' +
        skillsClause(ctx, employeeId, ownerName),
      whoMustAct:
        `${leadName} (${ctx.roles.maintenanceLead}), Maintenance Lead, before the start of Shift ` +
        `${ctx.shift} on ${shifts.shiftDateLabel(ctx.shiftDate)}.`,
      options: [
        `Get the repair finished and signed off before ${ownerName} goes off duty.`,
        'Name a second owner with the same skills and hand the job over in writing on the ticket.',
        `Accept the equipment stays out of service, and lock it out until ${ownerName} is back.`
      ]
  };
}

function detect(ctx) {
  const repairs = ctxlib
    .categorised(ctx.tickets, 'Maintenance', 'Repair job')
    .filter((t) => ctxlib.cf(t).owner_employee_id);

  const risks = [];
  repairs.forEach((repair) => {
    const fields = ctxlib.cf(repair);
    const from = String(u.or(fields.shift_date, ctx.shiftDate)).slice(0, 10);
    const to = shifts.addDays(from, CONTINUES_FOR_DAYS);
    const reasons = offDutyDates(ctx, fields.owner_employee_id, from, to);
    if (reasons.length) risks.push(buildRisk(ctx, repair, reasons));
  });
  return risks;
}

module.exports = { RULE_NAME, PRIORITY, detect };
