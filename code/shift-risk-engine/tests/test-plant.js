'use strict';

const shifts = require('../server/lib/shifts');
const ctxlib = require('../server/lib/context');

// The demo boundary: Line 3, Shift B handing over to Shift C on Fri 25 Sep 2026.
const LINE = 'CBE-L3';
const SHIFT_DATE = '2026-09-25';
const FROM_SHIFT = 'B';

// 02:00 IST on Sat 26 Sep, inside Shift C of the 25th.
const TWO_AM = '2026-09-25T20:30:00Z';

function person(employeeId, name, extra) {
  return Object.assign(
    {
      employeeId,
      name,
      email: `${employeeId.toLowerCase()}@kestrel.example`,
      overtimeConsent: false,
      nightShiftConsent: true,
      companyTransport: true,
      nightShiftConsentRequired: false
    },
    extra || {}
  );
}

const PEOPLE = [
  person('EMP-003', 'Lakshmi Venkatesan'),
  person('EMP-004', 'Arun Prakash'),
  person('EMP-006', 'Vikram Pillai'),
  person('EMP-007', 'Deepak Nair'),
  person('EMP-024', 'Sangeetha Mohan')
];

function rosterRow(employeeId, date, shift, extra) {
  return Object.assign(
    {
      roster_id: `R-${employeeId}-${date}-${shift}`,
      employee_id: employeeId,
      worker: employeeId,
      line: LINE,
      date,
      shift,
      status: 'Planned',
      planned_hours: 8,
      role: 'Operator'
    },
    extra || {}
  );
}

function ticket(id, category, subCategory, subject, fields) {
  return { id, category, sub_category: subCategory, subject, status: 2, custom_fields: fields };
}

function change(id, plannedStart, fields) {
  return { id, subject: `Planned work ${id}`, status: 1, planned_start_date: plannedStart, custom_fields: fields };
}

function makeContext(parts) {
  const p = parts || {};
  const window = shifts.nextShiftWindow(SHIFT_DATE, FROM_SHIFT);
  const tickets = p.tickets || [];
  const people = PEOPLE.concat(p.people || []);
  const roster = p.roster || [];
  return {
    line: LINE,
    boundaryShiftDate: SHIFT_DATE,
    fromShift: FROM_SHIFT,
    window,
    shiftDate: window.shiftDate,
    shift: window.shift,
    staticData: Object.assign({ workRules: [], workerSkills: [] }, p.staticData || {}),
    roster,
    people,
    tickets: tickets.filter(ctxlib.isOpen),
    allTickets: tickets,
    changes: p.changes || [],
    supervisor: p.supervisor || PEOPLE[2],
    roles: ctxlib.ROLES
  };
}

module.exports = { LINE, SHIFT_DATE, TWO_AM, person, rosterRow, ticket, change, makeContext };
