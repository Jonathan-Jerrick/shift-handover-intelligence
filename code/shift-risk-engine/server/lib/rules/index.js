'use strict';

const unfinishedRepair = require('./unfinished-repair-meets-planned-work');
const missingSkill = require('./missing-skill-for-planned-work');
const absentOwner = require('./absent-owner-of-unfinished-job');
const tiredWorker = require('./tired-worker-on-risky-task');
const labourRule = require('./roster-breaks-a-labour-rule');
const qualityHold = require('./quality-hold-meets-production-plan');

const ALL = [unfinishedRepair, missingSkill, absentOwner, tiredWorker, labourRule, qualityHold];

function runAll(ctx) {
  const risks = [];
  ALL.forEach((rule) => {
    try {
      rule.detect(ctx).forEach((risk) => risks.push(risk));
    } catch (error) {
      console.error(`[rules] ${rule.RULE_NAME} failed:`, error && error.message);
    }
  });
  return risks;
}

module.exports = { ALL, runAll };
