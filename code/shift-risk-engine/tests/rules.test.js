const { LINE, SHIFT_DATE, TWO_AM, person, rosterRow, ticket, change, makeContext } = require('./test-plant');

const ctxlib = require('../server/lib/context');
const rules = require('../server/lib/rules/index');
const unfinishedRepair = require('../server/lib/rules/unfinished-repair-meets-planned-work');
const qualityHold = require('../server/lib/rules/quality-hold-meets-production-plan');
const absentOwner = require('../server/lib/rules/absent-owner-of-unfinished-job');
const tiredWorker = require('../server/lib/rules/tired-worker-on-risky-task');
const labourRule = require('../server/lib/rules/roster-breaks-a-labour-rule');
const missingSkill = require('../server/lib/rules/missing-skill-for-planned-work');

const doorRepair = ticket(66, 'Maintenance', 'Repair job', '[L3] Station 4 safety door sensor repair', {
  record_id: 'MNT-0925-04',
  power_circuit_id: 'PC-L3-04',
  owner_employee_id: 'EMP-010',
  shift_date: SHIFT_DATE,
  shift: 'B'
});

describe('Unfinished repair meets planned work', () => {
  const changeover = change(101, TWO_AM, {
    record_id: 'CHG-0925-02',
    line: LINE,
    power_circuit_id: 'PC-L3-04',
    lead_employee_id: 'EMP-012',
    risk_type: 'Changeover'
  });

  test('raises a risk when planned work in the window cycles the circuit of an open repair', () => {
    const risks = unfinishedRepair.detect(makeContext({ tickets: [doorRepair], changes: [changeover] }));
    expect(risks).toHaveLength(1);
    expect(risks[0].key).toBe('RISK-REPAIR-PLAN-MNT-0925-04-CHG-0925-02');
    expect(risks[0].priority).toBe(4);
    expect(risks[0].ownerEmployeeId).toBe('EMP-007');
    expect(risks[0].oneLine).toContain('02:00');
  });

  test('ignores planned work on a different circuit', () => {
    const other = change(102, TWO_AM, Object.assign({}, changeover.custom_fields, { power_circuit_id: 'PC-L3-09' }));
    expect(unfinishedRepair.detect(makeContext({ tickets: [doorRepair], changes: [other] }))).toHaveLength(0);
  });

  test('ignores planned work after the 24-hour window', () => {
    const later = change(103, '2026-09-27T04:30:00Z', changeover.custom_fields);
    expect(unfinishedRepair.detect(makeContext({ tickets: [doorRepair], changes: [later] }))).toHaveLength(0);
  });

  test('the scan context hands the rules only open and pending tickets', () => {
    expect([2, 3, 4, 5].map((status) => ctxlib.isOpen({ status }))).toEqual([true, true, false, false]);
  });
});

describe('Quality hold meets production plan', () => {
  const hold = ticket(70, 'Quality', 'Quality hold', 'Parts batch MC-17 on hold for porosity', {
    record_id: 'QH-0925-01',
    shift_date: SHIFT_DATE,
    shift: 'B'
  });

  test('reads the batch from the subject and matches it to a production run within two days', () => {
    const run = change(104, '2026-09-26T01:00:00Z', { record_id: 'CHG-0926-01', parts_batch: 'MC-17' });
    const risks = qualityHold.detect(makeContext({ tickets: [hold], changes: [run] }));
    expect(risks).toHaveLength(1);
    expect(risks[0].key).toBe('RISK-QUALITY-PLAN-QH-0925-01-CHG-0926-01');
    expect(risks[0].ownerEmployeeId).toBe('EMP-024');
    expect(risks[0].headline).toContain('MC-17');
  });

  test('ignores a run that uses another batch or falls outside the lookahead', () => {
    const otherBatch = change(105, '2026-09-26T01:00:00Z', { record_id: 'CHG-1', parts_batch: 'MC-18' });
    const tooLate = change(106, '2026-09-28T01:00:00Z', { record_id: 'CHG-2', parts_batch: 'MC-17' });
    expect(qualityHold.detect(makeContext({ tickets: [hold], changes: [otherBatch, tooLate] }))).toHaveLength(0);
  });
});

describe('Absent owner of unfinished job', () => {
  test('raises a risk when the repair owner is marked absent while the job continues', () => {
    const roster = [rosterRow('EMP-010', '2026-09-26', 'A', { status: 'Absent' })];
    const risks = absentOwner.detect(makeContext({ tickets: [doorRepair], roster }));
    expect(risks).toHaveLength(1);
    expect(risks[0].key).toBe('RISK-ABSENT-OWNER-MNT-0925-04-EMP-010');
    expect(risks[0].headline).toContain('Sat 26 Sep');
  });

  test('counts approved leave as off duty', () => {
    const leave = ticket(52, 'Workforce', 'Leave', 'Leave approved for EMP-010', {
      record_id: 'LV-0927-01',
      owner_employee_id: 'EMP-010',
      shift_date: '2026-09-27'
    });
    const risks = absentOwner.detect(makeContext({ tickets: [doorRepair, leave] }));
    expect(risks).toHaveLength(1);
    expect(risks[0].factTwo.what).toContain('approved leave');
  });

  test('ignores leave that is still waiting for approval, and absence after the job window', () => {
    const waiting = ticket(53, 'Workforce', 'Leave', 'Leave waiting for approval', {
      owner_employee_id: 'EMP-010',
      shift_date: '2026-09-26'
    });
    const roster = [rosterRow('EMP-010', '2026-09-30', 'A', { status: 'On leave' })];
    expect(absentOwner.detect(makeContext({ tickets: [doorRepair, waiting], roster }))).toHaveLength(0);
  });
});

describe('Tired worker on risky task', () => {
  const shutdown = change(107, TWO_AM, {
    record_id: 'CHG-0925-03',
    line: LINE,
    risk_type: 'Power shutdown and lock-out',
    task_owner_employee_id: 'EMP-015'
  });
  const nights = (dates) => dates.map((d) => rosterRow('EMP-015', d, 'C'));

  test('raises a risk on the fourth night in a row against a three-night limit', () => {
    const roster = nights(['2026-09-22', '2026-09-23', '2026-09-24', SHIFT_DATE]);
    const risks = tiredWorker.detect(makeContext({ changes: [shutdown], roster }));
    expect(risks).toHaveLength(1);
    expect(risks[0].headline).toContain('night number 4');
    expect(risks[0].ownerEmployeeId).toBe('EMP-006');
  });

  test('raises a risk for a rostered day longer than ten hours', () => {
    const roster = [rosterRow('EMP-015', SHIFT_DATE, 'C', { planned_hours: 12 })];
    const risks = tiredWorker.detect(makeContext({ changes: [shutdown], roster }));
    expect(risks).toHaveLength(1);
    expect(risks[0].oneLine).toContain('12 hours');
  });

  test('stays quiet at the limit, and for work that is not a shutdown', () => {
    const roster = nights(['2026-09-23', '2026-09-24', SHIFT_DATE]);
    const inspection = change(108, TWO_AM, Object.assign({}, shutdown.custom_fields, { risk_type: 'Visual inspection' }));
    expect(tiredWorker.detect(makeContext({ changes: [shutdown, inspection], roster }))).toHaveLength(0);
  });
});

describe('Roster breaks a labour rule', () => {
  test('flags a night shift without recorded night consent', () => {
    const people = [person('EMP-018', 'Divya Shankar', { nightShiftConsentRequired: true, nightShiftConsent: false })];
    const roster = [rosterRow('EMP-018', SHIFT_DATE, 'C')];
    const risks = labourRule.detect(makeContext({ people, roster }));
    expect(risks.map((r) => r.key)).toEqual([`RISK-LABOUR-RULE-RULE-05-EMP-018-${SHIFT_DATE}-C`]);
    expect(risks[0].ownerEmployeeId).toBe('EMP-003');
  });

  test('flags too little rest between back-to-back shifts', () => {
    const roster = [rosterRow('EMP-019', SHIFT_DATE, 'B'), rosterRow('EMP-019', SHIFT_DATE, 'C')];
    const keys = labourRule.detect(makeContext({ roster })).map((r) => r.key);
    expect(keys).toContain(`RISK-LABOUR-RULE-RULE-03-EMP-019-${SHIFT_DATE}-C`);
  });

  test('flags overtime only when consent is missing', () => {
    const roster = [rosterRow('EMP-021', SHIFT_DATE, 'C', { planned_hours: 12 }), rosterRow('EMP-022', SHIFT_DATE, 'C', { planned_hours: 12 })];
    const people = [person('EMP-021', 'Ravi Kumar'), person('EMP-022', 'Anitha Krishnan', { overtimeConsent: true })];
    const keys = labourRule.detect(makeContext({ people, roster })).map((r) => r.key);
    expect(keys).toEqual([`RISK-LABOUR-RULE-RULE-04-EMP-021-${SHIFT_DATE}-C`]);
  });

  test('passes a compliant roster', () => {
    expect(labourRule.detect(makeContext({ roster: [rosterRow('EMP-023', SHIFT_DATE, 'C')] }))).toHaveLength(0);
  });
});

describe('Missing skill for planned work', () => {
  const changeover = change(109, TWO_AM, {
    record_id: 'CHG-0925-04',
    line: LINE,
    skill_code_needed: 'SK-CHG',
    skill_level_needed: 3,
    lead_employee_id: 'EMP-012'
  });
  const skills = [
    { employee_id: 'EMP-011', skill_code: 'SK-CHG', skill: 'Changeover setting', level: 3 },
    { employee_id: 'EMP-020', skill_code: 'SK-CHG', skill: 'Changeover setting', level: 2 }
  ];

  test('raises a risk when nobody on the crew holds the skill at the level needed', () => {
    const roster = [rosterRow('EMP-020', SHIFT_DATE, 'C')];
    const risks = missingSkill.detect(makeContext({ changes: [changeover], roster, staticData: { workerSkills: skills } }));
    expect(risks).toHaveLength(1);
    expect(risks[0].key).toBe('RISK-MISSING-SKILL-CHG-0925-04-SK-CHG');
    expect(risks[0].headline).toContain('Changeover setting');
    expect(risks[0].options[0]).toContain('EMP-011');
  });

  test('treats an absent certified worker as not on the crew', () => {
    const roster = [rosterRow('EMP-011', SHIFT_DATE, 'C', { status: 'Absent' }), rosterRow('EMP-020', SHIFT_DATE, 'C')];
    const risks = missingSkill.detect(makeContext({ changes: [changeover], roster, staticData: { workerSkills: skills } }));
    expect(risks).toHaveLength(1);
  });

  test('stays quiet when a certified worker is rostered and present', () => {
    const roster = [rosterRow('EMP-011', SHIFT_DATE, 'C')];
    expect(missingSkill.detect(makeContext({ changes: [changeover], roster, staticData: { workerSkills: skills } }))).toHaveLength(0);
  });
});

describe('runAll', () => {
  test('collects risks from every rule and keeps going when one rule throws', () => {
    const hold = ticket(71, 'Quality', 'Quality hold', 'Parts batch MC-17 on hold', { record_id: 'QH-9', shift_date: SHIFT_DATE, shift: 'B' });
    const ctx = makeContext({
      tickets: [doorRepair, hold],
      changes: [
        change(110, TWO_AM, { record_id: 'CHG-9', line: LINE, power_circuit_id: 'PC-L3-04' }),
        change(111, TWO_AM, { record_id: 'CHG-10', parts_batch: 'MC-17' })
      ]
    });
    const original = rules.ALL[1].detect;
    rules.ALL[1].detect = () => {
      throw new Error('boom');
    };
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const names = rules.runAll(ctx).map((r) => r.ruleName);
      expect(names).toContain('Unfinished repair meets planned work');
      expect(names).toContain('Quality hold meets production plan');
      expect(names).not.toContain('Missing skill for planned work');
      expect(spy).toHaveBeenCalled();
    } finally {
      rules.ALL[1].detect = original;
      spy.mockRestore();
    }
  });
});
