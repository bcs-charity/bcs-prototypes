import assert from 'node:assert/strict';
import { HANDBOOK_CHAPTERS, HANDBOOK_SCENARIOS, handbookForRole, validateHandbookCompletion } from '../src/handbook.js';
assert.equal(HANDBOOK_SCENARIOS.length,8);
assert.ok(HANDBOOK_CHAPTERS.length>=9);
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
assert.equal(handbookForRole('admin').scenarios.length,8);
const text=JSON.stringify(handbookForRole('admin')).toLowerCase();
for(const phrase of ['do not investigate','never use a child','making safeguarding personal','are you thinking about suicide','designated safeguarding lead'])assert.ok(text.includes(phrase),phrase);
console.log('handbook tests passed',HANDBOOK_SCENARIOS.length,'scenarios',HANDBOOK_CHAPTERS.length,'chapters');
