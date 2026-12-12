global.renderData = vi.fn();

const server = require('../server/server.js');
const actions = require('../actions.json');
const manifest = require('../manifest.json');

const common = manifest.modules.common;

describe('server.js matches what Freshservice is told about the app', () => {
  test('actions.json and the manifest list the same 9 functions, and each has a server handler', () => {
    const declared = Object.keys(actions).sort();
    const functions = Object.keys(common.functions).sort();
    expect(functions).toEqual(declared);
    expect(functions).toHaveLength(9);
    functions.forEach((name) => {
      expect(typeof server[name]).toBe('function');
    });
  });

  test('every event in the manifest points at an exported handler', () => {
    const events = Object.values(manifest.modules).flatMap((m) => Object.values(m.events || {}));
    expect(events.length).toBeGreaterThan(0);
    events.forEach((event) => {
      expect(typeof server[event.handler]).toBe('function');
    });
  });
});
