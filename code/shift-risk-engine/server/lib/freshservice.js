'use strict';

const PAGE_LIMIT = 100;
const MAX_PAGES = 20;

const STATUS = { OPEN: 2, PENDING: 3, RESOLVED: 4, CLOSED: 5 };
const PRIORITY = { LOW: 1, MEDIUM: 2, HIGH: 3, URGENT: 4 };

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

function listChanges() {
  return pageThrough('listChanges', 'changes', (page) => ({ page: String(page) }));
}

function listRequesters() {
  return pageThrough('listRequesters', 'requesters', (page) => ({ page: String(page) }));
}

// Freshservice ticket filters address custom fields by their bare API name,
// with no cf_ prefix, and reject workspace_id as an unexpected field.
function filterTickets(query) {
  return pageThrough('filterTickets', 'tickets', (page) => ({
    query: `"${query}"`,
    page: String(page)
  }));
}

async function getTicket(ticketId) {
  const body = await invoke('getTicket', { context: { ticket_id: String(ticketId) } });
  return body.ticket || null;
}

async function createTicket(payload) {
  const body = await invoke('createTicket', { body: JSON.stringify(payload) });
  return body.ticket || null;
}

async function updateTicket(ticketId, payload) {
  const body = await invoke('updateTicket', {
    context: { ticket_id: String(ticketId) },
    body: JSON.stringify(payload)
  });
  return body.ticket || null;
}

async function addTicketNote(ticketId, bodyHtml, isPrivate) {
  const payload = { body: bodyHtml, private: isPrivate !== false };
  const body = await invoke('addTicketNote', {
    context: { ticket_id: String(ticketId) },
    body: JSON.stringify(payload)
  });
  return body.conversation || null;
}

async function updateObjectRecord(objectId, displayId, data) {
  const body = await invoke('updateObjectRecord', {
    context: { object_id: String(objectId), record_display_id: String(displayId) },
    body: JSON.stringify({ data })
  });
  return body.record || null;
}

async function createObjectRecord(objectId, data) {
  const body = await invoke('createObjectRecord', {
    context: { object_id: String(objectId) },
    body: JSON.stringify({ data })
  });
  return body.record || null;
}

module.exports = {
  STATUS,
  PRIORITY,
  listObjectRecords,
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
