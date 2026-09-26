'use strict';

const PAGE_LIMIT = 100;
const MAX_PAGES = 20;

const STATUS = { OPEN: 2, PENDING: 3, RESOLVED: 4, CLOSED: 5 };
const PRIORITY = { LOW: 1, MEDIUM: 2, HIGH: 3, URGENT: 4 };

// The instance runs a priority matrix: on create, priority is recomputed from
// urgency and impact (both default to Low), so those have to carry the level.
const MATRIX = {
  [PRIORITY.LOW]: { urgency: 1, impact: 1 },
  [PRIORITY.MEDIUM]: { urgency: 2, impact: 2 },
  [PRIORITY.HIGH]: { urgency: 3, impact: 2 },
  [PRIORITY.URGENT]: { urgency: 3, impact: 3 }
};

function parse(response) {
  if (!response || !response.response) return {};
  try {
    return JSON.parse(response.response);
  } catch {
    return {};
  }
}

async function invoke(template, options) {
  const response = await $request.invokeTemplate(template, options || {});
  return parse(response);
}

// The platform runs request bodies through its template engine, so any "<%= %>"
// in worker-supplied text would be evaluated as code. Writing "<" as its JSON
// unicode escape is decoded back by Freshservice, but the engine never sees a delimiter.
function jsonBody(payload) {
  return JSON.stringify(payload).replace(/</g, '\\u003c');
}

// Tickets, changes and requesters paginate normally: ?page=N advances and a
// short page means the end.
async function pageThrough(template, key, contextBuilder) {
  const collected = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const body = await invoke(template, { context: contextBuilder(page) });
    const batch = Array.isArray(body[key]) ? body[key] : [];
    collected.push(...batch);
    if (batch.length < PAGE_LIMIT) break;
  }
  return collected;
}

// Custom-object records do NOT honour ?page: every page returns the same first
// 100 rows and next_page_link stays null. Paging it like the other endpoints
// silently multiplies every row, so read it once and trust meta.total_records.
async function listObjectRecords(objectId) {
  const body = await invoke('listObjectRecords', {
    context: { object_id: String(objectId), page: '1' }
  });
  const records = Array.isArray(body.records) ? body.records : [];
  const total = body.meta && body.meta.total_records;

  if (typeof total === 'number' && records.length < total) {
    console.error(
      `[freshservice] custom object ${objectId} holds ${total} records but the API returned only ` +
        `${records.length}. Rules that count hours or shifts will be wrong until this object is split ` +
        'or the API gains working pagination.'
    );
  }

  return records.map((r) => Object.assign({ __version: r.version }, r.data));
}

// Custom-object records can be filtered with a single "field : 'value'" query, and a
// filtered read is not capped the way the plain list is. Callers split large objects
// into queries that each stay under 100 rows.
async function queryObjectRecords(objectId, query) {
  const body = await invoke('queryObjectRecords', {
    context: { object_id: String(objectId), query }
  });
  const records = Array.isArray(body.records) ? body.records : [];
  if (records.length >= 100) {
    console.error(`[freshservice] query "${query}" on object ${objectId} returned 100 rows; split it further.`);
  }
  return records.map((r) => Object.assign({ __version: r.version }, r.data));
}

function listChanges() {
  return pageThrough('listChanges', 'changes', (page) => ({ page: String(page) }));
}

function listRequesters() {
  return pageThrough('listRequesters', 'requesters', (page) => ({ page: String(page) }));
}

// Freshservice ticket filters address custom fields by their bare API name,
// with no cf_ prefix, and reject workspace_id as an unexpected field.
// The template wraps the query in double quotes itself: FDK splices context
// values into the template's JSON unescaped, so a " or \ here breaks substitution.
function filterTickets(query) {
  if (/["\\]/.test(query)) {
    return Promise.reject({ status: 400, message: 'Filter values cannot contain double quotes or backslashes.' });
  }
  return pageThrough('filterTickets', 'tickets', (page) => ({ query, page: String(page) }));
}

async function getTicket(ticketId) {
  const body = await invoke('getTicket', { context: { ticket_id: String(ticketId) } });
  return body.ticket || null;
}

async function createTicket(payload) {
  const withMatrix = Object.assign({}, MATRIX[payload.priority] || {}, payload);
  const body = await invoke('createTicket', { body: jsonBody(withMatrix) });
  return body.ticket || null;
}

async function updateTicket(ticketId, payload) {
  const body = await invoke('updateTicket', {
    context: { ticket_id: String(ticketId) },
    body: jsonBody(payload)
  });
  return body.ticket || null;
}

async function addTicketNote(ticketId, bodyHtml, isPrivate) {
  const payload = { body: bodyHtml, private: isPrivate !== false };
  const body = await invoke('addTicketNote', {
    context: { ticket_id: String(ticketId) },
    body: jsonBody(payload)
  });
  return body.conversation || null;
}

async function updateObjectRecord(objectId, displayId, data) {
  const body = await invoke('updateObjectRecord', {
    context: { object_id: String(objectId), record_display_id: String(displayId) },
    body: jsonBody({ data })
  });
  return body.record || null;
}

async function createObjectRecord(objectId, data) {
  const body = await invoke('createObjectRecord', {
    context: { object_id: String(objectId) },
    body: jsonBody({ data })
  });
  return body.record || null;
}

exports = {
  STATUS,
  PRIORITY,
  listObjectRecords,
  queryObjectRecords,
  listChanges,
  listRequesters,
  filterTickets,
  getTicket,
  createTicket,
  updateTicket,
  addTicketNote,
  updateObjectRecord,
  createObjectRecord
};
