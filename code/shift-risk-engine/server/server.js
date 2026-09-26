'use strict';

const actions = require('./lib/actions');
const shifts = require('./lib/shifts');

const TRIGGER_CATEGORIES = {
  Workforce: ['Absence', 'Leave'],
  Maintenance: ['Repair job'],
  Quality: ['Quality hold']
};

function fieldErrors(value) {
  if (!Array.isArray(value.errors)) return '';
  const parts = value.errors.map((e) => `${e.field || 'request'}: ${e.message || e.code || 'invalid'}`);
  return parts.length ? ` (${parts.join('; ')})` : '';
}

function messageFromObject(value) {
  if (typeof value.message === 'string') return value.message;
  if (typeof value.description === 'string') return value.description + fieldErrors(value);
  return String(value);
}

function textOf(value) {
  if (value === null || value === undefined || value === '') return 'Unknown error';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') return messageFromObject(value);
  return String(value);
}

// Freshservice error payloads can carry internal URLs, so they are stripped
// before anything reaches the agent.
function sanitize(value) {
  const text = textOf(value).replace(/https?:\/\/[^\s"'<>]+/gi, '[redacted]');
  return text.length > 400 ? `${text.slice(0, 400)}…` : text;
}

function fail(error, name) {
  console.error(`[${name}] failed:`, error && error.message);
  let message;
  try {
    message = error.response ? JSON.parse(error.response) : error.message;
  } catch {
    message = error.response || error.message;
  }
  return { status: (error && error.status) || 500, message: sanitize(message) };
}

async function run(name, handler, args) {
  try {
    renderData(null, await handler(args));
  } catch (error) {
    renderData(fail(error, name), null);
  }
}

// The previous shift is the one that just handed over, so a change arriving mid
// shift is checked against the boundary that is about to happen.
function boundaryFor(shiftDate, shift) {
  const letter = shifts.normaliseShift(shift) || 'B';
  const previous = { A: 'C', B: 'A', C: 'B' }[letter];
  return {
    from_shift: previous,
    shift_date: letter === 'A' ? shifts.addDays(shiftDate, -1) : shifts.parseShiftDate(shiftDate)
  };
}

function shouldTrigger(ticket) {
  if (!ticket) return false;
  if (ticket.category === 'Shift Risk') return false;
  const subs = TRIGGER_CATEGORIES[ticket.category];
  return Boolean(subs && subs.indexOf(ticket.sub_category) !== -1);
}

function triggerFieldsFor(args) {
  const ticket = args && args.data && args.data.ticket;
  if (!shouldTrigger(ticket)) return null;
  const fields = ticket.custom_fields || {};
  return fields.line ? fields : null;
}

async function rescanFor(args, fields, eventName) {
  const date = String(fields.shift_date || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
  const boundary = boundaryFor(date, fields.shift || 'B');
  const iparams = args.iparams || args.iparam || {};
  const result = await actions.scanShiftRisks({
    iparams,
    iparam: iparams,
    line: fields.line,
    shift_date: boundary.shift_date,
    from_shift: boundary.from_shift
  });
  console.info(`[${eventName}] ${result.human_summary}`);
}

async function handleTicketEvent(args, eventName) {
  const fields = triggerFieldsFor(args);
  if (!fields) {
    console.info(`[${eventName}] ignored: not a ticket the engine reacts to`);
    return renderData();
  }
  try {
    await rescanFor(args, fields, eventName);
  } catch (error) {
    console.error(`[${eventName}] scan failed:`, error && error.message);
  }
  return renderData();
}

exports = {
  scan_shift_risks: function (args) { return run('scan_shift_risks', actions.scanShiftRisks, args); },
  get_shift_picture: function (args) { return run('get_shift_picture', actions.getShiftPicture, args); },
  check_shift_readiness: function (args) { return run('check_shift_readiness', actions.checkShiftReadiness, args); },
  find_backfill: function (args) { return run('find_backfill', actions.findBackfill, args); },
  record_absence: function (args) { return run('record_absence', actions.recordAbsence, args); },
  confirm_shift_risks: function (args) { return run('confirm_shift_risks', actions.confirmShiftRisks, args); },
  assign_backfill: function (args) { return run('assign_backfill', actions.assignBackfill, args); },
  plant_brief: function (args) { return run('plant_brief', actions.plantBrief, args); },
  commit_handover: function (args) { return run('commit_handover', actions.commitHandover, args); },

  onTicketCreateHandler: function (args) { return handleTicketEvent(args, 'onTicketCreate'); },
  onTicketUpdateHandler: function (args) { return handleTicketEvent(args, 'onTicketUpdate'); }
};
