'use strict';

const fs = require('./freshservice');
const shifts = require('./shifts');

const CATEGORY = 'Shift Risk';
const TYPE = 'Incident';
const FOOTER =
  'Raised by the Kestrel Shift Risk Engine. Confirming this risk means you know about it - ' +
  'it stays open until the facts change.';

const INDEX_KEY = 'risk:index';
const RISK_TAG = 'kind-shift-risk';

function slug(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escapeHtml(text) {
  return String(text === null || text === undefined ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function lineLabel(line) {
  const text = String(line || '');
  const tail = text.split('-').pop();
  return tail ? tail.toUpperCase() : text;
}

function recordLink(domain, kind, id) {
  const path = kind === 'change' ? 'changes' : 'tickets';
  return `https://${domain}/a/${path}/${id}`;
}

async function readStoredIndex() {
  try {
    const stored = await $db.get(INDEX_KEY);
    return stored && stored.entries ? stored.entries : {};
  } catch {
    return {};
  }
}

function entryFromTicket(ticket) {
  const f = ticket.custom_fields || {};
  return {
    ticketId: ticket.id,
    fingerprint: null,
    line: f.line,
    shift: f.shift,
    shiftDate: String(f.shift_date || '').slice(0, 10),
    ruleName: ticket.sub_category,
    resolved: ticket.status === fs.STATUS.RESOLVED || ticket.status === fs.STATUS.CLOSED
  };
}

// $db is per installation, so a reinstall or a local test run starts with an empty
// index. The tickets themselves carry the key in record_id, so they fill any gap
// and a scan never raises a second ticket for a risk that already has one.
async function readIndex() {
  const stored = await readStoredIndex();
  const tickets = await fs.filterTickets(`tag:'${RISK_TAG}'`);
  const index = {};
  tickets.forEach((t) => {
    const key = t.custom_fields && t.custom_fields.record_id;
    if (key && !index[key]) index[key] = entryFromTicket(t);
  });
  return Object.assign(index, stored);
}

async function writeIndex(entries) {
  try {
    await $db.set(INDEX_KEY, { entries });
  } catch (error) {
    console.error('[risk-ticket] could not persist the dedupe index:', error && error.message);
  }
}

function buildSubject(risk) {
  const head = `[${lineLabel(risk.line)} | ${shifts.shiftDateLabel(risk.shiftDate)} | Shift ${risk.shift}]`;
  return `${head} Shift risk - ${risk.ruleName} - ${risk.headline}`;
}

function factBlock(domain, label, fact) {
  if (!fact) return '';
  const link = fact.id ? ` (<a href="${recordLink(domain, fact.kind, fact.id)}">open ${fact.kind === 'change' ? 'change' : 'ticket'}</a>)` : '';
  const recordId = fact.recordId ? `<strong>${escapeHtml(fact.recordId)}</strong>${link}` : 'No record id';
  return [
    `<p><strong>${escapeHtml(label)}</strong><br>`,
    `${escapeHtml(fact.what)}<br>`,
    `Record: ${recordId}<br>`,
    `Who: ${escapeHtml(fact.who || 'Nobody is named on this record')}<br>`,
    `When: ${escapeHtml(fact.when || 'No time recorded')}</p>`
  ].join('');
}

function optionsBlock(options) {
  const items = (options || []).map((o) => `<li>${escapeHtml(o)}</li>`).join('');
  return `<ol>${items}</ol>`;
}

function buildDescription(domain, risk) {
  return [
    `<p><strong>The risk in one sentence.</strong><br>${escapeHtml(risk.oneLine)}</p>`,
    factBlock(domain, 'Fact 1', risk.factOne),
    factBlock(domain, 'Fact 2', risk.factTwo),
    `<p><strong>Why these two together are dangerous</strong><br>${escapeHtml(risk.mechanism)}</p>`,
    `<p><strong>Who must act and by when</strong><br>${escapeHtml(risk.whoMustAct)}</p>`,
    `<p><strong>What would remove this risk</strong></p>${optionsBlock(risk.options)}`,
    `<p><em>${escapeHtml(FOOTER)}</em></p>`
  ].join('\n');
}

function buildTags(risk) {
  return [
    'kestrel',
    RISK_TAG,
    `risk-${slug(risk.ruleName)}`,
    `line-${slug(risk.line)}`,
    `shift-${String(risk.shift).toLowerCase()}`,
    `date-${risk.shiftDate}`
  ];
}

function buildCustomFields(risk) {
  const fields = {
    record_id: risk.key,
    line: risk.line,
    shift: risk.shift,
    shift_date: risk.shiftDate,
    owner_employee_id: risk.ownerEmployeeId || null
  };
  if (risk.machineId) fields.machine_id = risk.machineId;
  if (risk.powerCircuitId) fields.power_circuit_id = risk.powerCircuitId;
  return fields;
}

function buildPayload(domain, risk) {
  return {
    subject: buildSubject(risk),
    description: buildDescription(domain, risk),
    email: risk.requesterEmail,
    priority: risk.priority,
    status: fs.STATUS.OPEN,
    type: TYPE,
    category: CATEGORY,
    sub_category: risk.ruleName,
    tags: buildTags(risk),
    custom_fields: buildCustomFields(risk)
  };
}

// A risk is "the same risk" when its type and the records behind it are the same.
// Everything else about it may change without it becoming a new ticket.
function factsFingerprint(domain, risk) {
  return [risk.oneLine, risk.mechanism, risk.whoMustAct, (risk.options || []).join('|')].join('~~');
}

async function createRisk(domain, risk, index) {
  const created = await fs.createTicket(buildPayload(domain, risk));
  if (!created || !created.id) {
    throw new Error(`Freshservice did not return a ticket id for ${risk.key}`);
  }
  index[risk.key] = {
    ticketId: created.id,
    fingerprint: factsFingerprint(domain, risk),
    line: risk.line,
    shift: risk.shift,
    shiftDate: risk.shiftDate,
    ruleName: risk.ruleName,
    resolved: false
  };
  return { ticketId: created.id, outcome: 'created', status: 'Open' };
}

function statusWord(liveStatus) {
  return liveStatus === fs.STATUS.PENDING ? 'Pending' : 'Open';
}

function isClosedOut(entry, liveStatus) {
  if (entry.resolved) return true;
  return liveStatus === fs.STATUS.RESOLVED || liveStatus === fs.STATUS.CLOSED;
}

async function refreshRisk(domain, risk, entry) {
  const fingerprint = factsFingerprint(domain, risk);
  const live = await fs.getTicket(entry.ticketId);
  const liveStatus = live ? live.status : fs.STATUS.OPEN;

  if (isClosedOut(entry, liveStatus)) {
    await fs.updateTicket(entry.ticketId, { status: fs.STATUS.OPEN });
    await fs.addTicketNote(
      entry.ticketId,
      `<p>This risk is back. The facts behind it are true again as of ${escapeHtml(shifts.nowIstText())}.</p>`
    );
    entry.resolved = false;
    entry.fingerprint = fingerprint;
    return { ticketId: entry.ticketId, outcome: 'reopened', status: 'Open' };
  }

  // Rebuilt from the ticket, so there is no fingerprint to compare: refresh the
  // description quietly instead of claiming a fact changed.
  if (entry.fingerprint === null) {
    await fs.updateTicket(entry.ticketId, { description: buildDescription(domain, risk) });
    entry.fingerprint = fingerprint;
    return { ticketId: entry.ticketId, outcome: 'unchanged', status: statusWord(liveStatus) };
  }

  if (entry.fingerprint !== fingerprint) {
    await fs.updateTicket(entry.ticketId, { description: buildDescription(domain, risk) });
    await fs.addTicketNote(
      entry.ticketId,
      `<p>A fact behind this risk changed at ${escapeHtml(shifts.nowIstText())}. The description above is current.</p>`
    );
    entry.fingerprint = fingerprint;
    return { ticketId: entry.ticketId, outcome: 'updated', status: statusWord(liveStatus) };
  }

  return {
    ticketId: entry.ticketId,
    outcome: 'unchanged',
    status: statusWord(liveStatus)
  };
}

async function resolveVanished(domain, index, stillLiveKeys, scope) {
  const resolved = [];
  const keys = Object.keys(index).filter(
    (k) => inScopeOf(index[k], scope) && !index[k].resolved && stillLiveKeys.indexOf(k) === -1
  );
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i];
    const entry = index[key];

    await fs.updateTicket(entry.ticketId, { status: fs.STATUS.RESOLVED });
    await fs.addTicketNote(
      entry.ticketId,
      `<p>Resolved automatically at ${escapeHtml(shifts.nowIstText())}. The two facts behind this risk no ` +
        'longer hold together, so there is nothing left to collide.</p>'
    );
    entry.resolved = true;
    resolved.push({
      key,
      ticketId: entry.ticketId,
      ruleName: entry.ruleName,
      outcome: 'resolved',
      status: 'Resolved'
    });
  }
  return resolved;
}

async function writeRisks(domain, risks, scope) {
  const index = await readIndex();
  const written = [];

  for (let i = 0; i < risks.length; i += 1) {
    const risk = risks[i];
    const entry = index[risk.key];
    const result = entry && entry.ticketId
      ? await refreshRisk(domain, risk, entry)
      : await createRisk(domain, risk, index);
    written.push({
      key: risk.key,
      title: risk.ruleName,
      type: risk.ruleName,
      headline: risk.headline,
      who_must_act: risk.whoMustAct,
      ticket_id: result.ticketId,
      status: result.status,
      outcome: result.outcome
    });
  }

  const resolved = await resolveVanished(domain, index, risks.map((r) => r.key), scope);
  await writeIndex(index);
  return { written, resolved };
}

function inScopeOf(entry, scope) {
  return entry.line === scope.line && entry.shift === scope.shift && entry.shiftDate === scope.shiftDate;
}

async function confirmOne(entry, confirmedBy) {
  const live = await fs.getTicket(entry.ticketId);
  if (!live || live.status !== fs.STATUS.OPEN) return false;

  await fs.updateTicket(entry.ticketId, { status: fs.STATUS.PENDING });
  await fs.addTicketNote(
    entry.ticketId,
    `<p>Confirmed by ${escapeHtml(confirmedBy.name)} (${escapeHtml(confirmedBy.employeeId)}) at ` +
      `${escapeHtml(shifts.nowIstText())}.</p>`,
    false
  );
  return true;
}

async function confirmRisksForShift(domain, scope, confirmedBy) {
  const index = await readIndex();
  const confirmed = [];
  const keys = Object.keys(index).filter((k) => inScopeOf(index[k], scope) && !index[k].resolved);

  for (let i = 0; i < keys.length; i += 1) {
    const entry = index[keys[i]];
    const done = await confirmOne(entry, confirmedBy);
    if (done) {
      confirmed.push({ key: keys[i], ticket_id: entry.ticketId, type: entry.ruleName, status: 'Pending' });
    }
  }

  await writeIndex(index);
  return confirmed;
}

async function openRisksForShift(scope) {
  const index = await readIndex();
  return Object.keys(index)
    .map((key) => Object.assign({ key }, index[key]))
    .filter(
      (e) =>
        e.line === scope.line &&
        e.shift === scope.shift &&
        e.shiftDate === scope.shiftDate &&
        !e.resolved
    )
    .map((e) => ({ key: e.key, ticket_id: e.ticketId, type: e.ruleName }));
}

exports = {
  CATEGORY,
  FOOTER,
  slug,
  escapeHtml,
  lineLabel,
  recordLink,
  buildSubject,
  buildDescription,
  buildTags,
  writeRisks,
  confirmRisksForShift,
  openRisksForShift,
  readIndex
};
