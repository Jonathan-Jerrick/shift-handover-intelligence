'use strict';

const fs = require('./freshservice');
const plant = require('./plant');
const shifts = require('./shifts');

const ROLES = {
  maintenanceLead: 'EMP-007',
  hrManager: 'EMP-003',
  qualityEngineer: 'EMP-024'
};

const OPEN_STATES = [fs.STATUS.OPEN, fs.STATUS.PENDING];

function isOpen(ticket) {
  return OPEN_STATES.indexOf(ticket.status) !== -1;
}

function cf(record) {
  return record.custom_fields || {};
}

function categorised(tickets, category, subCategory) {
  return tickets.filter(
    (t) => t.category === category && (!subCategory || t.sub_category === subCategory)
  );
}

// A change counts as "not closed" for collision purposes unless Freshservice
// reports it closed. Change status 5 is Closed in Freshservice.
function changeIsOpen(change) {
  return change.status !== 5;
}

function personLabel(people, employeeId, fallback) {
  const person = (people || []).find((p) => p.employeeId === employeeId);
  if (!person) return fallback || `the worker with ID ${employeeId}`;
  return person.name;
}

function personBy(people, employeeId) {
  return (people || []).find((p) => p.employeeId === employeeId) || null;
}

function supervisorFor(roster, people, line, shiftDate, shift) {
  const rows = plant.rosterRowsFor(roster, line, shiftDate, shift);
  const row = rows.find((r) => String(r.role || '').toLowerCase().indexOf('supervisor') !== -1);
  if (!row) return null;
  const person = personBy(people, row.employee_id);
  return person || { employeeId: row.employee_id, name: row.worker, email: null };
}

function absencesFor(tickets, shiftDate, shift) {
  const letter = shifts.normaliseShift(shift);
  return categorised(tickets, 'Workforce', 'Absence').filter((t) => {
    const f = cf(t);
    return (
      String(f.shift_date || '').slice(0, 10) === shifts.parseShiftDate(shiftDate) &&
      shifts.normaliseShift(f.shift) === letter
    );
  });
}

function approvedLeaveFor(tickets, employeeId) {
  return categorised(tickets, 'Workforce', 'Leave').filter((t) => {
    const f = cf(t);
    const approved = String(t.subject || '').toLowerCase().indexOf('approved') !== -1 &&
      String(t.subject || '').toLowerCase().indexOf('waiting') === -1;
    return f.owner_employee_id === employeeId && approved;
  });
}

async function buildScanContext(args, line, shiftDate, fromShift) {
  const iparams = args.iparams || args.iparam || {};
  const domain = iparams.freshservice_domain;
  const window = shifts.nextShiftWindow(shiftDate, fromShift);

  const [staticData, roster, people, tickets, changes] = await Promise.all([
    plant.loadStatic(),
    plant.loadRoster(),
    plant.loadPeople(),
    // Every status: closed stops and approved leave still matter for the shift picture
    // and for repeat counts. The rules only ever read ctx.tickets, which stays open-only.
    fs.filterTickets(`line:'${line}'`),
    fs.listChanges()
  ]);

  const openChanges = changes.filter(changeIsOpen);
  const supervisor = supervisorFor(roster, people, line, window.shiftDate, window.shift);

  return {
    domain,
    line,
    boundaryShiftDate: shifts.parseShiftDate(shiftDate),
    fromShift: shifts.normaliseShift(fromShift),
    window,
    shiftDate: window.shiftDate,
    shift: window.shift,
    staticData,
    roster,
    people,
    tickets: tickets.filter(isOpen),
    allTickets: tickets,
    changes: openChanges,
    supervisor,
    roles: ROLES,
    helpers: {
      cf,
      categorised,
      personLabel,
      personBy,
      absencesFor,
      approvedLeaveFor,
      isOpen
    }
  };
}

exports = {
  ROLES,
  OPEN_STATES,
  isOpen,
  cf,
  categorised,
  changeIsOpen,
  personLabel,
  personBy,
  supervisorFor,
  absencesFor,
  approvedLeaveFor,
  buildScanContext
};
