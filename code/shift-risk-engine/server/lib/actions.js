'use strict';

const fs = require('./freshservice');
const plant = require('./plant');
const shifts = require('./shifts');
const ctxlib = require('./context');
const rules = require('./rules/index');
const riskTicket = require('./risk-ticket');
const availability = require('./availability');
const u = require('./util');

const REPEAT_WINDOW_DAYS = 14;

function iparamsOf(args) {
  return args.iparams || args.iparam || {};
}

function plural(count, one, many) {
  return `${count} ${count === 1 ? one : many}`;
}

async function scanShiftRisks(args) {
  const { line, shift_date, from_shift } = args;
  const ctx = await ctxlib.buildScanContext(args, line, shift_date, from_shift);
  const found = rules.runAll(ctx);
  const scope = { line: ctx.line, shift: ctx.shift, shiftDate: ctx.shiftDate };
  const { written, resolved } = await riskTicket.writeRisks(ctx.domain, found, scope);

  const created = written.filter((w) => w.outcome === 'created').length;
  const updated = written.filter((w) => w.outcome === 'updated' || w.outcome === 'reopened').length;

  return {
    line: ctx.line,
    shift_at_risk: ctx.shift,
    shift_date: ctx.shiftDate,
    boundary: `Shift ${ctx.fromShift} to Shift ${ctx.shift}`,
    risks: written,
    resolved,
    counts: { total: written.length, created, updated, unchanged: written.length - created - updated, resolved: resolved.length },
    human_summary:
      written.length === 0
        ? `No shift risks for ${ctx.line} on Shift ${ctx.shift}, ${shifts.shiftDateLabel(ctx.shiftDate)}.` +
          (resolved.length ? ` ${plural(resolved.length, 'risk was', 'risks were')} resolved because the facts changed.` : '')
        : `${plural(written.length, 'shift risk', 'shift risks')} for ${ctx.line} on Shift ${ctx.shift}, ` +
          `${shifts.shiftDateLabel(ctx.shiftDate)}: ` +
          written.map((w) => `${w.type} - ${w.headline}`).join('. ') +
          `. ${created} newly raised, ${updated} updated.` +
          (resolved.length ? ` ${plural(resolved.length, 'older risk was', 'older risks were')} resolved.` : '')
  };
}

function groupStops(tickets) {
  const stops = ctxlib.categorised(tickets, 'Production', 'Machine stop');
  const byMachine = {};
  stops.forEach((t) => {
    const f = ctxlib.cf(t);
    const key = f.machine_id || f.station || 'unrecorded machine';
    if (!byMachine[key]) byMachine[key] = { machine: key, count: 0, minutes_lost: 0, subjects: [] };
    byMachine[key].count += 1;
    byMachine[key].minutes_lost += plant.toNumber(f.minutes_lost, 0);
    byMachine[key].subjects.push(t.subject);
  });
  return Object.keys(byMachine).map((k) => byMachine[k]);
}

async function getShiftPicture(args) {
  const { line, shift_date, shift } = args;
  const ctx = await ctxlib.buildScanContext(args, line, shift_date, shift);
  const date = shifts.parseShiftDate(shift_date);
  const letter = shifts.normaliseShift(shift);

  const thisShift = ctx.allTickets.filter((t) => {
    const f = ctxlib.cf(t);
    return String(f.shift_date || '').slice(0, 10) === date && shifts.normaliseShift(f.shift) === letter;
  });

  const since = shifts.addDays(date, -REPEAT_WINDOW_DAYS);
  const recent = ctx.allTickets.filter((t) => {
    const d = String(ctxlib.cf(t).shift_date || '').slice(0, 10);
    return d >= since && d <= date;
  });

  const stops = groupStops(thisShift).map((g) => {
    const repeats = groupStops(recent).find((r) => r.machine === g.machine);
    return Object.assign({}, g, { times_in_14_days: repeats ? repeats.count : g.count });
  });

  const openRepairs = ctxlib.categorised(ctx.tickets, 'Maintenance', 'Repair job');
  const monitoring = ctxlib.categorised(ctx.tickets, 'Maintenance', 'Monitoring');
  const qualityHolds = ctxlib.categorised(ctx.tickets, 'Quality', 'Quality hold');
  const absences = ctxlib.absencesFor(ctx.allTickets, date, letter);
  const leave = ctxlib.categorised(ctx.tickets, 'Workforce', 'Leave');
  const plannedWork = ctx.changes
    .filter((c) => ctxlib.cf(c).line === line)
    .filter((c) => shifts.isWithin(c.planned_start_date, ctx.window.startUtc, ctx.window.endUtc));
  const nextRoster = plant.rosterRowsFor(ctx.roster, line, ctx.shiftDate, ctx.shift);
  const openRisks = await riskTicket.openRisksForShift({ line, shift: ctx.shift, shiftDate: ctx.shiftDate });

  const quiet =
    stops.length === 0 && openRepairs.length === 0 && plannedWork.length === 0 && openRisks.length === 0;
  const stopCount = stops.reduce((sum, g) => sum + g.count, 0);

  return {
    line,
    shift_date: date,
    shift: letter,
    stops_this_shift: stops,
    open_repairs: openRepairs.map((t) => ({ ticket_id: t.id, record_id: ctxlib.cf(t).record_id, subject: t.subject, owner_employee_id: ctxlib.cf(t).owner_employee_id })),
    monitoring: monitoring.map((t) => ({ ticket_id: t.id, record_id: ctxlib.cf(t).record_id, subject: t.subject })),
    quality_holds: qualityHolds.map((t) => ({ ticket_id: t.id, record_id: ctxlib.cf(t).record_id, subject: t.subject, parts_batch: ctxlib.cf(t).parts_batch })),
    absences: absences.map((t) => ({ ticket_id: t.id, employee_id: ctxlib.cf(t).owner_employee_id, subject: t.subject })),
    leave: leave.map((t) => ({ ticket_id: t.id, employee_id: ctxlib.cf(t).owner_employee_id, subject: t.subject })),
    planned_work_next_shift: plannedWork.map((c) => ({ change_id: c.id, record_id: ctxlib.cf(c).record_id, subject: c.subject, planned_start: shifts.toIstText(c.planned_start_date), risk_type: ctxlib.cf(c).risk_type })),
    next_shift_roster: nextRoster.map((r) => ({ employee_id: r.employee_id, worker: r.worker, role: r.role, status: r.status, planned_hours: r.planned_hours })),
    open_shift_risks: openRisks,
    quiet_shift_claim_valid: quiet,
    human_summary:
      `${line}, Shift ${letter} on ${shifts.shiftDateLabel(date)}: ` +
      `${plural(stopCount, 'machine stop', 'machine stops')}` +
      (stops.length ? ` (${stops.map((g) => `${g.machine}: ${g.count} this shift, ${g.times_in_14_days} in 14 days`).join('; ')})` : '') +
      `, ${plural(openRepairs.length, 'open repair', 'open repairs')}, ` +
      `${plural(qualityHolds.length, 'quality hold', 'quality holds')}, ` +
      `${plural(absences.length, 'absence', 'absences')}, ` +
      `${plural(plannedWork.length, 'planned job', 'planned jobs')} in the next shift, and ` +
      `${plural(openRisks.length, 'open shift risk', 'open shift risks')}. ` +
      (quiet
        ? 'A quiet shift claim would stand up.'
        : 'A quiet shift claim would not stand up, because there is open work carrying into the next shift.')
  };
}

async function checkShiftReadiness(args) {
  const { line, shift_date, shift } = args;
  const ctx = await ctxlib.buildScanContext(args, line, shift_date, shift);
  const date = shifts.parseShiftDate(shift_date);
  const letter = shifts.normaliseShift(shift);

  const rows = plant
    .rosterRowsFor(ctx.roster, line, date, letter)
    .filter((r) => plant.WORKED_STATUSES.indexOf(r.status) !== -1)
    .filter((r) => !availability.isOnLeaveOrAbsent(ctx, r.employee_id, date, letter));

  const requirements = (ctx.staticData.stationRequirements || []).filter(
    (r) => r.line === line || r.line === 'ALL'
  );

  const filled = [];
  const unfilled = [];
  requirements.forEach((req) => {
    const need = plant.toNumber(req.people_per_shift, 1);
    const qualified = rows.filter((row) =>
      req.skill_code
        ? plant.holdsSkill(ctx.staticData.workerSkills, row.employee_id, req.skill_code, req.minimum_level)
        : String(row.role || '').toLowerCase().indexOf(String(req.role || '').toLowerCase()) !== -1
    );
    const entry = {
      requirement_id: req.requirement_id,
      role: req.role,
      skill_needed: req.skill_needed,
      minimum_level: req.minimum_level,
      people_needed: need,
      people_available: qualified.length,
      people: qualified.map((q) => ({ employee_id: q.employee_id, worker: q.worker }))
    };
    if (qualified.length >= need) filled.push(entry); else unfilled.push(entry);
  });

  const openRisks = await riskTicket.openRisksForShift({ line, shift: letter, shiftDate: date });

  return {
    line,
    shift_date: date,
    shift: letter,
    filled_roles: filled,
    unfilled_roles: unfilled,
    open_shift_risks: openRisks,
    ready: unfilled.length === 0,
    human_summary:
      unfilled.length === 0
        ? `${line} is fully staffed for Shift ${letter} on ${shifts.shiftDateLabel(date)}, with ${plural(openRisks.length, 'open shift risk', 'open shift risks')}.`
        : `${line} is short for Shift ${letter} on ${shifts.shiftDateLabel(date)}: ` +
          unfilled.map((u) => `${u.role} needs ${u.people_needed} and has ${u.people_available}`).join('; ') +
          `. There ${openRisks.length === 1 ? 'is' : 'are'} ${plural(openRisks.length, 'open shift risk', 'open shift risks')}.`
  };
}

async function findBackfill(args) {
  const { line, shift_date, shift, skill_code, minimum_level } = args;
  const ctx = await ctxlib.buildScanContext(args, line, shift_date, shift);
  const date = shifts.parseShiftDate(shift_date);
  const letter = shifts.normaliseShift(shift);
  const level = plant.toNumber(minimum_level, 0);

  const certified = plant.certifiedFor(ctx.staticData.workerSkills, skill_code, level);
  const ids = [];
  certified.forEach((s) => { if (ids.indexOf(s.employee_id) === -1) ids.push(s.employee_id); });

  const ranked = availability.rankCandidates(ctx, ids, { shiftDate: date, shift: letter });
  const best = ranked.eligible.length ? ranked.eligible[0] : null;

  return {
    line,
    shift_date: date,
    shift: letter,
    skill_code,
    minimum_level: level,
    certified_in_plant: ids.length,
    ranked: ranked.all.map((a, i) => ({
      rank: a.can_cover ? i + 1 : null,
      employee_id: a.employee_id,
      name: a.name,
      can_cover: a.can_cover,
      already_on_shift: a.already_on_shift,
      hours_in_7_days: a.hours_in_7_days,
      rest_hours: a.rest_hours,
      consecutive_nights: a.consecutive_nights,
      reason: a.reason
    })),
    recommended: best ? { employee_id: best.employee_id, name: best.name, reason: best.reason } : null,
    human_summary: best
      ? `${best.name} (${best.employee_id}) is the best cover for ${skill_code} on Shift ${letter}. ` +
        ranked.blocked.map((b) => b.reason).join(' ')
      : `Nobody in the plant can cover ${skill_code} at level ${level} on Shift ${letter}. ` +
        ranked.blocked.map((b) => b.reason).join(' ')
  };
}

const PREVIOUS_SHIFT = { A: 'C', B: 'A', C: 'B' };

// A boundary is named by the shift handing over, so Shift A's boundary belongs
// to the previous calendar day.
function boundaryFor(date, letter) {
  return {
    from_shift: PREVIOUS_SHIFT[letter],
    shift_date: letter === 'A' ? shifts.addDays(date, -1) : date
  };
}

function rescan(iparams, line, date, letter) {
  const boundary = boundaryFor(date, letter);
  return scanShiftRisks({
    iparams,
    iparam: iparams,
    line,
    shift_date: boundary.shift_date,
    from_shift: boundary.from_shift
  });
}

function absenceDescription(parts) {
  const { name, employeeId, letter, date, reason, reportedVia, language } = parts;
  const languageClause = language ? ` in ${riskTicket.escapeHtml(language)}` : '';
  return [
    `<p>${riskTicket.escapeHtml(name)} (${riskTicket.escapeHtml(employeeId)}) will not come to work for Shift ${letter} on ${shifts.shiftDateLabel(date)}.</p>`,
    `<p><strong>Reason given.</strong> ${riskTicket.escapeHtml(u.or(reason, 'No reason was given.'))}</p>`,
    `<p><strong>How it was reported.</strong> ${riskTicket.escapeHtml(u.or(reportedVia, 'Not recorded'))}${languageClause}.</p>`,
    `<p>Recorded by the Kestrel Shift Risk Engine at ${riskTicket.escapeHtml(shifts.nowIstText())}.</p>`
  ].join('\n');
}

function absencePayload(parts) {
  const { name, employeeId, line, letter, date, recordId, person } = parts;
  return {
    subject: `[${riskTicket.lineLabel(line)} | ${shifts.shiftDateLabel(date)} | Shift ${letter}] Absence - ${name} will not come to work`,
    description: absenceDescription(parts),
    email: u.emailOf(person),
    priority: 2,
    status: fs.STATUS.OPEN,
    type: 'Incident',
    category: 'Workforce',
    sub_category: 'Absence',
    tags: ['kestrel', 'kind-absence', `line-${riskTicket.slug(line)}`, `shift-${String(letter).toLowerCase()}`, `date-${date}`],
    custom_fields: {
      record_id: recordId,
      line,
      shift: letter,
      shift_date: date,
      owner_employee_id: employeeId,
      reported_by_employee_id: employeeId
    }
  };
}

function findRosterRow(roster, employeeId, date, letter) {
  return roster.find(
    (r) =>
      r.employee_id === employeeId &&
      shifts.parseShiftDate(r.date) === date &&
      shifts.normaliseShift(r.shift) === letter
  );
}

async function markRosterAbsent(employeeId, date, letter) {
  const ids = await plant.objectIds();
  const roster = await plant.loadRoster();
  const row = findRosterRow(roster, employeeId, date, letter);
  if (!row || !row.bo_display_id) return false;
  await fs.updateObjectRecord(ids.roster, row.bo_display_id, { status: 'Absent' });
  return true;
}

async function keepOriginalWords(ticketId, name, language, originalWords) {
  if (!originalWords) return;
  const languageClause = language ? `, in ${riskTicket.escapeHtml(language)}` : '';
  await fs.addTicketNote(
    ticketId,
    `<p><strong>What ${riskTicket.escapeHtml(name)} actually said${languageClause}:</strong></p>` +
      `<blockquote>${riskTicket.escapeHtml(originalWords)}</blockquote>`,
    true
  );
}

async function recordAbsence(args) {
  const iparams = iparamsOf(args);
  const { employee_id, shift_date, shift, reason, reported_via, language, original_words } = args;
  const date = shifts.parseShiftDate(shift_date);
  const letter = shifts.normaliseShift(shift);

  const people = await plant.loadPeople();
  const person = people.find((p) => p.employeeId === employee_id);
  const name = u.nameOf(person, `the worker with ID ${employee_id}`);
  const line = u.or(person && person.homeLine, args.line);
  const recordId = `ABS-${employee_id}-${date.slice(5, 7)}${date.slice(8, 10)}-${letter}`;

  const existing = (await fs.filterTickets(`record_id:'${recordId}'`)).find(
    (t) => t.status === fs.STATUS.OPEN || t.status === fs.STATUS.PENDING
  );
  if (existing) {
    const scanAgain = await rescan(iparams, line, date, letter);
    return {
      absence_ticket_id: existing.id,
      record_id: recordId,
      employee_id,
      name,
      line,
      shift: letter,
      shift_date: date,
      already_recorded: true,
      roster_row_updated: false,
      new_risks: [],
      all_risks: scanAgain.risks,
      human_summary:
        `${name} (${employee_id}) is already recorded as absent for Shift ${letter} on ${shifts.shiftDateLabel(date)} ` +
        `as ticket ${existing.id}. Nothing new was created. ${scanAgain.human_summary}`
    };
  }

  const created = await fs.createTicket(
    absencePayload({
      name, employeeId: employee_id, line, letter, date, recordId, person,
      reason, reportedVia: reported_via, language
    })
  );
  if (!created || !created.id) throw new Error('Freshservice did not return a ticket id for the absence');

  await keepOriginalWords(created.id, name, language, original_words);
  const rosterUpdated = await markRosterAbsent(employee_id, date, letter);
  const scan = await rescan(iparams, line, date, letter);
  const rosterNote = rosterUpdated
    ? 'The roster row is now marked Absent. '
    : 'The roster row could not be found, so it was not changed. ';

  return {
    absence_ticket_id: created.id,
    record_id: recordId,
    employee_id,
    name,
    line,
    shift: letter,
    shift_date: date,
    roster_row_updated: rosterUpdated,
    new_risks: scan.risks.filter((r) => r.outcome === 'created'),
    all_risks: scan.risks,
    human_summary:
      `Recorded ${name} (${employee_id}) as absent for Shift ${letter} on ${shifts.shiftDateLabel(date)} ` +
      `as ticket ${created.id}. ${rosterNote}${scan.human_summary}`
  };
}

async function confirmShiftRisks(args) {
  const iparams = iparamsOf(args);
  const { line, shift_date, shift, confirmed_by_employee_id } = args;
  const date = shifts.parseShiftDate(shift_date);
  const letter = shifts.normaliseShift(shift);

  const people = await plant.loadPeople();
  const person = people.find((p) => p.employeeId === confirmed_by_employee_id);
  const confirmedBy = {
    employeeId: confirmed_by_employee_id,
    name: person ? person.name : `the worker with ID ${confirmed_by_employee_id}`
  };

  const confirmed = await riskTicket.confirmRisksForShift(
    iparams.freshservice_domain,
    { line, shift: letter, shiftDate: date },
    confirmedBy
  );

  return {
    line,
    shift_date: date,
    shift: letter,
    confirmed_by: confirmedBy,
    confirmed,
    human_summary:
      confirmed.length === 0
        ? `There were no open shift risks left to confirm for ${line} on Shift ${letter}, ${shifts.shiftDateLabel(date)}.`
        : `${confirmedBy.name} (${confirmedBy.employeeId}) confirmed ${plural(confirmed.length, 'shift risk', 'shift risks')} ` +
          `for ${line} on Shift ${letter}, ${shifts.shiftDateLabel(date)}. They are now Pending, which means known about, not fixed.`
  };
}

async function markReplaced(ids, roster, replacesEmployeeId, date, letter) {
  if (!replacesEmployeeId) return null;
  const row = findRosterRow(roster, replacesEmployeeId, date, letter);
  if (row && row.bo_display_id) {
    // 'Replaced', not 'Backfilled': the replaced worker is not on the floor, so their row
    // must not count toward hours, skills or staffing. The new row carries the cover.
    await fs.updateObjectRecord(ids.roster, row.bo_display_id, { status: 'Replaced' });
  }
  return row || null;
}

// A worker can stand in one place per shift. When the cover is already rostered on
// another line for the same shift, that row becomes 'Reassigned' so the worker is not
// counted twice (hours, staffing, the 48-hour rule). 'Reassigned' is not a worked status
// and is deliberately not an absence, so the new row still counts as present.
async function releaseOtherRows(ids, roster, employeeId, date, letter, line) {
  const others = roster.filter(
    (r) =>
      r.employee_id === employeeId &&
      shifts.parseShiftDate(r.date) === date &&
      shifts.normaliseShift(r.shift) === letter &&
      r.line !== line &&
      plant.WORKED_STATUSES.indexOf(r.status) !== -1
  );
  for (const row of others) {
    if (row.bo_display_id) {
      await fs.updateObjectRecord(ids.roster, row.bo_display_id, { status: 'Reassigned' });
    }
  }
  return others;
}

function existingRowOnLine(roster, employeeId, date, letter, line) {
  return roster.find(
    (r) =>
      r.employee_id === employeeId &&
      shifts.parseShiftDate(r.date) === date &&
      shifts.normaliseShift(r.shift) === letter &&
      r.line === line &&
      plant.WORKED_STATUSES.indexOf(r.status) !== -1
  ) || null;
}

function backfillRow(parts) {
  const { date, letter, line, employeeId, name, role, replacedRow } = parts;
  return {
    roster_id: `RST-${date.slice(5, 7)}${date.slice(8, 10)}-${letter}-${employeeId}`,
    date,
    shift: letter,
    line,
    employee_id: employeeId,
    worker: name,
    role: u.or(role, replacedRow ? replacedRow.role : 'Backfill'),
    planned_hours: replacedRow ? replacedRow.planned_hours : '8',
    status: 'Planned'
  };
}

async function assignBackfill(args) {
  const iparams = iparamsOf(args);
  const { roster_date, shift, line, role, employee_id, replaces_employee_id } = args;
  const date = shifts.parseShiftDate(roster_date);
  const letter = shifts.normaliseShift(shift);

  const ids = await plant.objectIds();
  const roster = await plant.loadRoster();
  const people = await plant.loadPeople();
  const person = people.find((p) => p.employeeId === employee_id);
  const name = u.nameOf(person, `the worker with ID ${employee_id}`);

  const replacedRow = await markReplaced(ids, roster, replaces_employee_id, date, letter);
  const released = await releaseOtherRows(ids, roster, employee_id, date, letter, line);
  const newRow = backfillRow({ date, letter, line, employeeId: employee_id, name, role, replacedRow });
  const already = existingRowOnLine(roster, employee_id, date, letter, line);
  const createdRow = already ? null : await fs.createObjectRecord(ids.roster, newRow);
  const scan = await rescan(iparams, line, date, letter);
  const replacedNote = replacedRow
    ? `, replacing ${replacedRow.worker} (${replaces_employee_id}), whose row is marked Replaced. `
    : '. ';
  const releasedNote = released.length
    ? `${name} was rostered on ${released.map((r) => r.line).join(', ')} for this shift; that row is marked Reassigned, ` +
      `so ${released.map((r) => r.line).join(', ')} is now one ${released[0].role || 'worker'} short on Shift ${letter}. ` +
      'Run a readiness check there before the shift starts. '
    : '';

  return {
    line,
    roster_date: date,
    shift: letter,
    assigned: { employee_id, name, role: newRow.role },
    replaced: replacedRow ? { employee_id: replaces_employee_id, marked: 'Replaced' } : null,
    roster_record_created: Boolean(createdRow),
    reassigned_from: released.map((r) => ({ line: r.line, role: r.role, marked: 'Reassigned' })),
    risks_after: scan.risks,
    human_summary:
      `${name} (${employee_id}) is now rostered as ${newRow.role} on ${line} for Shift ${letter}, ` +
      `${shifts.shiftDateLabel(date)}${replacedNote}${releasedNote}${scan.human_summary}`
  };
}

function countBy(list, predicate) {
  return list.filter(predicate).length;
}

async function plantBrief(args) {
  const hours = plant.toNumber(args.hours, 24);
  // A plant thinks in shift dates, not in when a ticket row was written: history loaded
  // yesterday is still history. The window is every shift date from (today - days) in IST.
  const istToday = new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
  const days = Math.max(1, Math.ceil(hours / 24));
  const sinceDate = shifts.addDays(istToday, -days);
  const since = `${sinceDate}T00:00:00+05:30`;

  const tickets = await fs.filterTickets(`created_at:>'${shifts.addDays(sinceDate, -60)}'`);
  const recent = tickets.filter((t) => {
    const d = String(ctxlib.cf(t).shift_date || '').slice(0, 10);
    return d ? d >= sinceDate && d <= istToday : Date.parse(t.created_at) >= Date.parse(since);
  });

  const stops = ctxlib.categorised(recent, 'Production', 'Machine stop');
  const minutesLost = stops.reduce((sum, t) => sum + plant.toNumber(ctxlib.cf(t).minutes_lost, 0), 0);
  const repairsOpened = ctxlib.categorised(recent, 'Maintenance', 'Repair job');
  const repairsClosed = countBy(repairsOpened, (t) => t.status === fs.STATUS.RESOLVED || t.status === fs.STATUS.CLOSED);
  const risks = ctxlib.categorised(recent, riskTicket.CATEGORY);
  const absences = ctxlib.categorised(recent, 'Workforce', 'Absence');
  const labourBreaks = risks.filter((t) => t.sub_category === 'Roster breaks a labour rule');

  const confirmTimes = risks
    .filter((t) => t.status === fs.STATUS.PENDING)
    .map((t) => (Date.parse(t.updated_at) - Date.parse(t.created_at)) / 60000)
    .filter((m) => Number.isFinite(m) && m >= 0);
  const medianConfirm = confirmTimes.length
    ? Math.round(confirmTimes.sort((a, b) => a - b)[Math.floor(confirmTimes.length / 2)])
    : null;

  const byLine = {};
  recent.forEach((t) => {
    const l = ctxlib.cf(t).line || 'unrecorded';
    byLine[l] = (byLine[l] || 0) + 1;
  });

  const topThree = [];
  if (risks.filter((t) => t.status === fs.STATUS.OPEN).length) {
    topThree.push(`${countBy(risks, (t) => t.status === fs.STATUS.OPEN)} shift risks are still unconfirmed. Somebody has to own each one by name.`);
  }
  if (labourBreaks.length) topThree.push(`${labourBreaks.length} rosters break a labour rule and need HR before the shift starts.`);
  if (stops.length) topThree.push(`${stops.length} machine stops cost ${minutesLost} minutes. The repeat offenders are worth a standing fix, not another repair.`);
  if (!topThree.length) topThree.push('Nothing needs acting on today. The lines are quiet and every risk is closed.');

  return {
    hours,
    since_shift_date: sinceDate,
    stops: { count: stops.length, minutes_lost: minutesLost },
    repairs: { opened: repairsOpened.length, closed: repairsClosed },
    shift_risks: {
      raised: risks.length,
      confirmed: countBy(risks, (t) => t.status === fs.STATUS.PENDING),
      resolved: countBy(risks, (t) => t.status === fs.STATUS.RESOLVED || t.status === fs.STATUS.CLOSED),
      median_minutes_to_confirm: medianConfirm
    },
    absences: { count: absences.length },
    labour_rule_breaks: labourBreaks.length,
    by_line: byLine,
    top_three_to_act_on: topThree,
    human_summary:
      `In the last ${hours} hours across the plant: ${plural(stops.length, 'machine stop', 'machine stops')} costing ` +
      `${minutesLost} minutes, ${plural(repairsOpened.length, 'repair', 'repairs')} opened and ${repairsClosed} closed, ` +
      `${plural(risks.length, 'shift risk', 'shift risks')} raised, and ${plural(absences.length, 'absence', 'absences')}. ` +
      topThree.join(' ')
  };
}

// Commit handover: the outgoing supervisor's carryover list becomes a Shift Handover
// ticket, linked to every shift risk the incoming shift inherits. Re-committing the
// same boundary adds a note to the existing handover ticket instead of a duplicate.
function handoverDescription(parts) {
  const { summary, byName, byId, letter, next, openRisks, domain } = parts;
  const lines = String(summary || '').split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const items = lines.length
    ? `<ol>${lines.map((l) => `<li>${riskTicket.escapeHtml(l)}</li>`).join('')}</ol>`
    : '<p>No carryover items were given.</p>';
  const risks = openRisks.length
    ? `<ul>${openRisks
        .map((r) => `<li><a href="${riskTicket.recordLink(domain, 'ticket', r.ticket_id)}">Ticket ${r.ticket_id}</a> - ${riskTicket.escapeHtml(r.type)}</li>`)
        .join('')}</ul>`
    : '<p>No open shift risks for the incoming shift.</p>';
  return [
    `<p><strong>Handed over by</strong> ${riskTicket.escapeHtml(byName)} (${riskTicket.escapeHtml(byId || 'ID not given')}), Shift ${letter} to Shift ${next.shift}.</p>`,
    `<p><strong>Carryover items, most dangerous first</strong></p>`,
    items,
    `<p><strong>Shift risks the incoming shift inherits</strong> (each must be confirmed by the incoming supervisor; confirming is not fixing)</p>`,
    risks,
    `<p>Committed through the Kestrel Handover Agent at ${riskTicket.escapeHtml(shifts.nowIstText())}.</p>`
  ].join('\n');
}

async function commitHandover(args) {
  const iparams = iparamsOf(args);
  const { line, shift_date, outgoing_shift, carryover_summary, handed_over_by_employee_id } = args;
  const date = shifts.parseShiftDate(shift_date);
  const letter = shifts.normaliseShift(outgoing_shift);
  const next = shifts.nextShift(date, letter);

  const [people, roster] = await Promise.all([plant.loadPeople(), plant.loadRoster()]);
  let person = people.find((p) => p.employeeId === handed_over_by_employee_id) || null;
  if (!person) person = ctxlib.supervisorFor(roster, people, line, date, letter);
  const byName = u.nameOf(person, 'the outgoing supervisor');
  const byId = u.or(handed_over_by_employee_id, u.employeeIdOf(person));

  const openRisks = await riskTicket.openRisksForShift({ line, shift: next.shift, shiftDate: next.shiftDate });
  const recordId = `HND-${riskTicket.lineLabel(line)}-${date.slice(5, 7)}${date.slice(8, 10)}-${letter}${next.shift}`;
  const description = handoverDescription({
    summary: carryover_summary, byName, byId, letter, next, openRisks, domain: iparams.freshservice_domain
  });

  const existing = (await fs.filterTickets(`record_id:'${recordId}'`)).find(
    (t) => t.status === fs.STATUS.OPEN || t.status === fs.STATUS.PENDING
  );
  let ticketId;
  let outcome;
  if (existing) {
    await fs.addTicketNote(existing.id, `<p><strong>Handover updated.</strong></p>\n${description}`, false);
    ticketId = existing.id;
    outcome = 'updated';
  } else {
    const created = await fs.createTicket({
      subject: `[${riskTicket.lineLabel(line)} | ${shifts.shiftDateLabel(date)} | Shift ${letter} to ${next.shift}] Shift handover`,
      description,
      email: u.emailOf(person),
      priority: openRisks.length ? 3 : 2,
      status: fs.STATUS.OPEN,
      type: 'Incident',
      category: 'Shift Handover',
      sub_category: 'Handover',
      tags: ['kestrel', 'kind-handover', `line-${riskTicket.slug(line)}`, `shift-${letter.toLowerCase()}`, `date-${date}`, 'era-tonight', 'story-main'],
      custom_fields: {
        record_id: recordId,
        line,
        shift: letter,
        shift_date: date,
        owner_employee_id: byId,
        reported_by_employee_id: byId
      }
    });
    if (!created || !created.id) throw new Error('Freshservice did not return a ticket id for the handover');
    ticketId = created.id;
    outcome = 'created';
  }

  return {
    handover_ticket_id: ticketId,
    record_id: recordId,
    outcome,
    line,
    from_shift: letter,
    to_shift: next.shift,
    open_risks_carried: openRisks,
    human_summary:
      `Handover ${recordId} ${outcome} as ticket ${ticketId}, Shift ${letter} to Shift ${next.shift} on ${shifts.shiftDateLabel(date)}. ` +
      `${plural(openRisks.length, 'shift risk is', 'shift risks are')} carried to the incoming shift and must be confirmed by the incoming supervisor.`
  };
}

exports = {
  scanShiftRisks,
  getShiftPicture,
  checkShiftReadiness,
  findBackfill,
  recordAbsence,
  confirmShiftRisks,
  assignBackfill,
  plantBrief,
  commitHandover
};
