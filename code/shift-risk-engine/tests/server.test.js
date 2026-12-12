global.renderData = vi.fn();

const server = require('../server/server.js');
const actions = require('../actions.json');
const manifest = require('../manifest.json');

const common = manifest.modules.common;

describe('server.js matches what Freshservice is told about the app', () => {
  test('every AI action in actions.json has a server function and a manifest entry', () => {
    const names = Object.keys(actions);
    expect(names).toHaveLength(9);
    names.forEach((name) => {
      expect(typeof server[name]).toBe('function');
      expect(common.functions[name]).toBeDefined();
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
