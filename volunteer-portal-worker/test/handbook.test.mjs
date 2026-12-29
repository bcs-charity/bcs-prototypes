import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import { HANDBOOK_CHAPTERS, HANDBOOK_SCENARIOS, handbookForRole, validateHandbookCompletion } from '../src/handbook.js';
assert.equal(HANDBOOK_SCENARIOS.length,14);
assert.equal(HANDBOOK_CHAPTERS.length,17);
for(const scenario of HANDBOOK_SCENARIOS){
 assert.ok(scenario.steps.length>=3,scenario.id);
 for(const step of scenario.steps){
  assert.equal(step.choices.filter(c=>c.level==='best').length,1,scenario.id);
  assert.ok(step.choices.every(c=>c.feedback.length>20),scenario.id);
 }
 const bestAnswers=scenario.steps.map(step=>step.choices.find(c=>c.level==='best').id);
 const result=validateHandbookCompletion({scenarioId:scenario.id,answers:bestAnswers});
 assert.equal(result.ok,true);assert.equal(result.best,scenario.steps.length);
}
assert.equal(validateHandbookCompletion({scenarioId:'nope',answers:[]}).ok,false);
assert.equal(validateHandbookCompletion({scenarioId:'child-secret',answers:['a']}).ok,false);
const listener=handbookForRole('listener');
assert.equal(listener.dummyData,true);assert.equal(listener.trainingOnly,true);
assert.ok(listener.warning.includes('999'));
assert.ok(listener.scenarios.some(s=>s.id==='adult-suicide'));
assert.ok(!listener.scenarios.some(s=>s.id==='volunteer-allegation'));
assert.equal(handbookForRole('admin').scenarios.length,14);
assert.equal(handbookForRole('admin').title,'Practice handbook');
assert.equal(handbookForRole('admin').noAI,true);
assert.ok(handbookForRole('admin').sourceRegister.length>=9);
assert.ok(handbookForRole('admin').externalShelf.length>=5);
assert.ok(handbookForRole('admin').microdrills.length>=12);
assert.ok(handbookForRole('admin').scenarios.every(s=>s.prepare&&s.notice.length===4&&s.recordLab&&s.debrief));
assert.ok(HANDBOOK_SCENARIOS.every(s=>s.theme&&s.tags.length&&s.reflection));
assert.ok(listener.scenarios.length>=10);
const text=JSON.stringify(handbookForRole('admin')).toLowerCase();
for(const phrase of ['do not investigate','never use a child','making safeguarding personal','are you thinking about suicide','designated safeguarding lead','trauma-informed','never ask for or view intimate images','group agreements'])assert.ok(text.includes(phrase),phrase);
console.log('handbook tests passed',HANDBOOK_SCENARIOS.length,'scenarios',HANDBOOK_CHAPTERS.length,'chapters');
const volunteers=readFileSync(new URL('../../mockup-prototype/volunteers.html',import.meta.url),'utf8');
const portalJs=readFileSync(new URL('../../mockup-prototype/assets/volunteer-portal.js',import.meta.url),'utf8');
assert.ok(volunteers.includes('<h2>Practice handbook</h2>'));
assert.ok(volunteers.includes('#practice-handbook'));
assert.ok(!volunteers.includes('I’m worried'));
assert.ok(portalJs.includes("'steady-support':'learn'"));
assert.ok(portalJs.includes("'practice-handbook':'learn'"));
assert.ok(portalJs.includes('handbookPhase'));
assert.ok(portalJs.includes('Micro-drills'));
assert.ok(portalJs.includes('Open-source register'));
assert.ok(portalJs.includes('data-handbook-filter'));
assert.ok(portalJs.includes('Take to supervision'));
