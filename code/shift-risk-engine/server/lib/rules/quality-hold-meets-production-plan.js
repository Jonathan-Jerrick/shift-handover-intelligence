'use strict';

const shifts = require('../shifts');
const ctxlib = require('../context');

const RULE_NAME = 'Quality hold meets production plan';
const PRIORITY = 3;
const LOOKAHEAD_DAYS = 2;

// The batch is a custom field, but older holds recorded it only in the subject
// as "batch MC-17", so fall back to reading it from there.
function batchOf(ticket) {
  const fields = ctxlib.cf(ticket);
  if (fields.parts_batch) return fields.parts_batch;
  const match = String(ticket.subject || '').match(/batch\s+([A-Z]{1,3}-?\d{1,4})/i);
  return match ? match[1].toUpperCase() : null;
}

function detect(ctx) {
  const holds = ctxlib.categorised(ctx.tickets, 'Quality', 'Quality hold');
  const horizonEnd = new Date(ctx.window.startUtc.getTime() + LOOKAHEAD_DAYS * shifts.DAY_MS);
  const quality = ctxlib.personBy(ctx.people, ctx.roles.qualityEngineer);
  const risks = [];

  holds.forEach((hold) => {
    const batch = batchOf(hold);
    if (!batch) return;

    ctx.changes
      .filter((c) => ctxlib.cf(c).parts_batch === batch)
      .filter((c) => shifts.isWithin(c.planned_start_date, ctx.window.startUtc, horizonEnd))
      .forEach((change) => {
        const holdFields = ctxlib.cf(hold);
        const changeFields = ctxlib.cf(change);
        const startText = shifts.toIstText(change.planned_start_date);
        const clock = shifts.toIstClock(change.planned_start_date);

        risks.push({
          key: `RISK-QUALITY-PLAN-${holdFields.record_id}-${changeFields.record_id}`,
          ruleName: RULE_NAME,
          priority: PRIORITY,
          line: ctx.line,
          shift: ctx.shift,
          shiftDate: ctx.shiftDate,
          ownerEmployeeId: ctx.roles.qualityEngineer,
          requesterEmail: quality ? quality.email : null,
          headline: `parts batch ${batch} is on quality hold and the ${clock} production run is planned to use it`,
          oneLine:
            `Parts batch ${batch} is on a quality hold that has not been lifted, and production planned for ` +
            `${clock} is scheduled to consume that same batch.`,
          factOne: {
            kind: 'ticket',
            id: hold.id,
            recordId: holdFields.record_id,
            what: `${hold.subject}. The hold on batch ${batch} is still open, so the batch has not been cleared for use.`,
            who: `Raised by ${ctxlib.personLabel(ctx.people, holdFields.reported_by_employee_id, 'the quality team')}`,
            when: `Raised on ${shifts.shiftDateLabel(String(holdFields.shift_date || '').slice(0, 10))}, Shift ${holdFields.shift || 'unknown'}, and still open`
          },
          factTwo: {
            kind: 'change',
            id: change.id,
            recordId: changeFields.record_id,
            what: `${change.subject}. This run is recorded against parts batch ${batch}.`,
            who: `${ctxlib.personLabel(ctx.people, changeFields.lead_employee_id, 'nobody named')} (${changeFields.lead_employee_id || 'no employee ID'}) leads it`,
            when: `Planned to start ${startText}`
          },
          mechanism:
            `A quality hold means nobody has yet decided whether batch ${batch} is good. Running it turns an ` +
            'open question into finished goods that have already left the line. The cost is not the batch, ' +
            'it is the recall: every unit built from it has to be found, quarantined and re-inspected, and ' +
            'some will already be with the customer. Holds are cheap to respect and expensive to discover late.',
          whoMustAct:
            `${quality ? quality.name : 'The Quality Engineer'} (${ctx.roles.qualityEngineer}), Quality ` +
            `Engineer, before ${startText}.`,
          options: [
            `Finish the inspection and either release batch ${batch} or reject it, before ${clock}.`,
            `Switch the production run to a batch that is not on hold.`,
            `Hold the run until the quality decision is signed off, and tell the planner the line will start late.`
          ]
        });
      });
  });

  return risks;
}

module.exports = { RULE_NAME, PRIORITY, detect };
