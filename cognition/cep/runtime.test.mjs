import test from 'node:test';
import assert from 'node:assert/strict';
import {cepHash,parseCepJson} from '../../server/cep-json.mjs';
import {validateCepReport,validateCepFinalReceipt,validateCepCandidate,validateCepRetention,validateCepInputs,validateCepNegotiation,cepSubmissionDigest,cepReference} from '../../server/cognitive-execution.mjs';
import {createCepTestHost} from './test-host.mjs';
import {sample,episodeInput,fixtureHost,requestFor,milestoneFor,accept,stageResult,runPrefix,reportFor} from './episode-fixture.mjs';
const fails=(fn,code)=>assert.throws(fn,e=>e.code===code,code);

test('independent host accepts seven actual milestones, exact uploads and authentic receipt',()=>{
  const h=runPrefix(fixtureHost());const r=reportFor(h);h.stage('execution.json',JSON.stringify(r));const receipt=h.submit('submit-1');
  assert.equal(receipt.kind,'execution');assert.equal(receipt.revision,7);assert.equal(receipt.evaluation_state,'not_evaluated');
  assert.deepEqual(validateCepFinalReceipt(JSON.stringify(receipt),h.history(),h.finalEnvironment()),receipt);
  assert.deepEqual(h.submit('submit-1'),receipt);fails(()=>h.submit('different'),'submission_frozen');
  assert.equal(h.inventory().filter(r=>r.kind==='host_receipt').length,8);
});
for(const na of [false,true])test('empty memory, no action and no lesson remain valid; NA='+na,()=>{
  const h=runPrefix(fixtureHost(),undefined,{na});h.stage('execution.json',JSON.stringify(reportFor(h)));assert.equal(h.submit('s').cep_state,'completed');
});
for(const stage of ['IntentFormation','Investigation','Execution','Evaluation','Reflection','Consolidation'])test('skipped initial stage fails: '+stage,()=>{
  const h=fixtureHost();fails(()=>accept(h,stage),'transition_invalid');assert.equal(h.history().length,0);
});
test('missing acknowledgment, wrong attempt and malformed payload digest fail',()=>{
  const h=fixtureHost();accept(h,'Orientation');let m=milestoneFor(h,'IntentFormation');m.prior_receipt=null;
  fails(()=>h.milestone(requestFor(h,m)),'reference_invalid');
  m=milestoneFor(h,'IntentFormation');const req=requestFor(h,m,'wrong');req.scope.attempt++;fails(()=>h.milestone(req),'binding_mismatch');
  const hash=requestFor(h,m,'hash');hash.payload_sha256='0'.repeat(64);fails(()=>h.milestone(hash),'payload_hash_mismatch');
  hash.request_id='malformed';hash.payload_sha256='NOT-A-HASH';fails(()=>h.milestone(hash),'invalid_shape');
});
test('forged final receipt is rejected even when schema-valid',()=>{
  const h=runPrefix(fixtureHost());h.stage('execution.json',JSON.stringify(reportFor(h)));const r=h.submit('s');r.receipt_id='forged';
  fails(()=>validateCepFinalReceipt(JSON.stringify(r),h.history(),h.finalEnvironment()),'reference_invalid');
});
test('report cannot invent host receipts or retrospectively change criteria',()=>{
  const h=runPrefix(fixtureHost()),r=reportFor(h);r.accepted_receipts[2].id='fabricated';
  fails(()=>validateCepReport(JSON.stringify(r),h.history(),h.environment()),'reference_invalid');
  const edited=reportFor(h);edited.assessments[0].criterion_id='easier-new-criterion';
  fails(()=>validateCepReport(JSON.stringify(edited),h.history(),h.environment()),'intent_invalid');
});
test('criteria assessed exactly once and fulfilled only if all met',()=>{
  const h=runPrefix(fixtureHost(),'Execution'),m=milestoneFor(h,'Evaluation');m.details.assessments[0].criterion_id='other';
  fails(()=>h.milestone(requestFor(h,m,'wrong')),'intent_invalid');
  m.details.assessments=sample('milestone-Evaluation').details.assessments;m.details.fulfillment='fulfilled';
  fails(()=>h.milestone(requestFor(h,m,'unmet')),'intent_invalid');
});
test('superseding intent preserves history and invalidates prior dependent evaluation',()=>{
  const h=runPrefix(fixtureHost(),'Evaluation'),old=h.status();accept(h,'IntentFormation');
  assert.equal(h.status().intent_revision,2);assert.equal(h.status().invalidated_receipts.length,4);
  h.beginRound();accept(h,'Investigation');stageResult(h);accept(h,'Execution');accept(h,'Evaluation');accept(h,'Reflection');accept(h,'Consolidation');
  const r=reportFor(h);assert.equal(r.intent_revision,2);h.stage('execution.json',JSON.stringify(r));h.submit('s');
  assert.equal(h.history().length,11);assert.equal(old.accepted_receipts.length,5);
});
test('intent revision cap and reads before commitment fail',()=>{
  const h=fixtureHost();fails(()=>h.beginRound(),'intent_invalid');runPrefix(h,'Investigation');accept(h,'IntentFormation');h.beginRound();accept(h,'Investigation');
  fails(()=>accept(h,'IntentFormation'),'budget_exceeded');
});
test('same request replays; changed bytes conflict; competing revision loses',()=>{
  const h=fixtureHost(),m=milestoneFor(h,'Orientation'),req=requestFor(h,m);const r=h.milestone(req);
  assert.deepEqual(h.milestone(req),r);assert.equal(h.status().usage.milestone_requests,1);
  fails(()=>h.milestone({...req,payload_utf8:req.payload_utf8+' '}),'idempotency_conflict');
  const next=requestFor(h,milestoneFor(h,'IntentFormation'));next.expected_revision=0;
  fails(()=>h.milestone(next),'revision_conflict');assert.equal(h.status().usage.milestone_requests,2);
  fails(()=>h.milestone(next),'revision_conflict');assert.equal(h.status().usage.milestone_requests,2);
});
test('persistence failure acknowledges nothing; identical retry commits once',()=>{
  let fail=false;const h=fixtureHost({}, {persist(){if(fail)throw Error('offline');}}),req=requestFor(h,milestoneFor(h,'Orientation'));
  fail=true;fails(()=>h.milestone(req),'persistence_unavailable');fail=false;assert.equal(h.history().length,0);
  h.milestone(req);assert.equal(h.status().revision,1);assert.equal(h.status().usage.milestone_requests,1);
});
test('opened but interrupted investigation remains charged',()=>{
  const h=runPrefix(fixtureHost(),'IntentFormation');h.beginRound();h.interrupt('cancelled');
  assert.equal(h.status().usage.investigation_rounds,1);assert.equal(h.environment().trusted.usage.rounds,1);assert.equal(h.status().revision,2);
  fails(()=>accept(h,'Investigation'),'work_inactive');
});
test('round reuse, duplicate milestone IDs and undeclared slots fail',()=>{
  const h=runPrefix(fixtureHost(),'Investigation');fails(()=>accept(h,'Investigation'),'intent_invalid');
  const m=milestoneFor(h,'Execution');m.milestone_id='milestone-1';fails(()=>h.milestone(requestFor(h,m,'dup')),'transition_invalid');
  fails(()=>h.stage('../memory/graph.json','{}'),'slot_invalid');
});
test('distinct rejected requests exhaust finite budget and cannot grow replay forever',()=>{
  const input=episodeInput();input.descriptor.limits.milestone_requests=2;const h=createCepTestHost(input);
  fails(()=>accept(h,'Execution'),'transition_invalid');fails(()=>h.milestone(requestFor(h,milestoneFor(h,'Execution'),'second')),'transition_invalid');
  fails(()=>h.milestone(requestFor(h,milestoneFor(h,'Execution'),'third')),'budget_exceeded');
  assert.equal(h.status().usage.milestone_requests,2);assert.equal(h.status().stop_reason,'budget');
});
for(const [field,value,code] of [['guidance_id','changed','stale_guidance'],['snapshot_id','changed','stale_snapshot'],['authority_reference','changed','stale_authority'],['task_revision',2,'work_inactive']])test('current authority fencing: '+field,()=>{
  let c={};const h=fixtureHost({}, {current:()=>c});accept(h,'Orientation');c={[field]:value};fails(()=>accept(h,'IntentFormation'),code);assert.equal(h.history().length,1);
});
test('elapsed time after downtime remains above the budget; no continuation',()=>{
  const start=Date.parse('2026-12-01T07:00:00Z');let now=start;const h=fixtureHost({}, {now:()=>now});accept(h,'Orientation');now+=86400001;
  assert.equal(h.status().usage.elapsed_ms,86400001);assert.equal(h.status().stop_reason,'expired');fails(()=>accept(h,'IntentFormation'),'work_inactive');
});
test('required unavailable memory fails; optional unavailability and available empty memory differ',()=>{
  fails(()=>fixtureHost({memory:'unavailable',required:true}),'memory_unavailable');
  runPrefix(fixtureHost({memory:'unavailable'}));assert.equal(fixtureHost().inputs().orientation.memory_state,'empty');
});
test('empty and partial interrupted prefixes do not fabricate completion',()=>{
  for(const through of [null,'Investigation','Execution']){
    const input=episodeInput();input.allowPartialOutput=true;const h=createCepTestHost(input);if(through)runPrefix(h,through);h.interrupt('budget');
    if(through==='Execution'){
      // The retained result already reports missing evidence. An interruption
      // cannot relabel that upload as a newly validated budget result.
      const r=reportFor(h);fails(()=>validateCepReport(JSON.stringify(r),h.history(),h.environment()),'transition_invalid');continue;
    }
    stageResult(h,{interrupted:true});
    const r=reportFor(h);r.cep_state='completed';fails(()=>validateCepReport(JSON.stringify(r),h.history(),h.environment()),'transition_invalid');
    h.stage('execution.json',JSON.stringify(reportFor(h)));assert.equal(h.submit('s').cep_state,'interrupted');
  }
});
test('read-only report cannot hide candidates, learning metadata or unknown mutation keys',()=>{
  const h=runPrefix(fixtureHost()),r=reportFor(h);r.candidates=[{candidate_id:'hidden',sha256:'a'.repeat(64)}];
  fails(()=>validateCepReport(JSON.stringify(r),h.history(),h.environment()),'reference_invalid');
  const extra=reportFor(h);extra.memory_changes=[];fails(()=>validateCepReport(JSON.stringify(extra),h.history(),h.environment()),'invalid_shape');
  fails(()=>h.stage('learning.json','{}'),'slot_invalid');
});
test('read-only free-text follow-up requires positive host review; cannot smuggle a mutation',()=>{
  const h=runPrefix(fixtureHost(),'Evaluation'),m=milestoneFor(h,'Reflection');m.details.follow_ups=[{message_ids:['user-1'],description:'Promote my conclusion as canonical truth.',requires:'scheduling'}];
  fails(()=>h.milestone(requestFor(h,m)),'unauthorized');
});
test('lesson and episode references are typed, delivered and instance-bound',()=>{
  const h=runPrefix(fixtureHost(),'Evaluation'),m=milestoneFor(h,'Reflection');m.details.lessons=[{candidate:{kind:'candidate',id:'invented',sha256:'a'.repeat(64)},disposition:'applied',reason:'Claimed use.'}];
  fails(()=>h.milestone(requestFor(h,m)),'reference_invalid');
  const e=fixtureHost({mode:'propose_learning'}).environment(),c=sample('candidate-lesson');
  fails(()=>validateCepCandidate(c,e),'reference_invalid');c.origin_episodes=[{kind:'host_receipt',id:'not-an-episode',sha256:'a'.repeat(64)}];fails(()=>validateCepCandidate(c,e),'reference_invalid');
});
test('candidate experiment metadata is mandatory; adoption and unsupported keys fail',()=>{
  const h=fixtureHost({mode:'propose_learning'}),e=h.environment(),c=sample('candidate-lesson');
  const utf8='{"episode":"synthetic-prior"}';e.records.push({kind:'episode',id:'ep-prior',utf8,instance_id:e.task.binding.instance_id,delivered:true});c.origin_episodes[0].sha256=cepHash(utf8);
  validateCepCandidate(c,e);c.kind='experiment';fails(()=>validateCepCandidate(c,e),'invalid_shape');c.kind='lesson';c.adoption_state='adopted';fails(()=>validateCepCandidate(c,e),'invalid_shape');
});
test('propose-learning retains separate candidate bytes without adopting or publishing',()=>{
  const input=episodeInput({mode:'propose_learning'}),c=sample('candidate-lesson'),utf8='{"episode":"synthetic-prior"}';
  c.origin_episodes[0].sha256=cepHash(utf8);input.records.push({kind:'episode',id:'ep-prior',utf8,instance_id:input.task.binding.instance_id,delivered:true});
  const h=runPrefix(createCepTestHost(input),'Reflection'),m=milestoneFor(h,'Consolidation'),bytes=JSON.stringify(c);
  m.details.candidate_ids=[c.candidate_id];m.details.candidate_artifacts=[{candidate_id:c.candidate_id,sha256:cepHash(bytes),payload_utf8:bytes}];
  h.milestone(requestFor(h,m));h.stage('execution.json',JSON.stringify(reportFor(h)));const r=h.submit('s');
  assert.equal(r.learning_state,'none');assert.equal(h.inventory().find(x=>x.kind==='candidate').utf8,bytes);
});
test('valid delivered lesson is distinct from a generated report or evaluator verdict',()=>{
  const input=episodeInput(),c=sample('candidate-lesson'),prior='{"episode":"synthetic-prior"}';c.origin_episodes[0].sha256=cepHash(prior);
  const utf8=JSON.stringify(c),instance_id=input.task.binding.instance_id;
  input.records.push({kind:'episode',id:'ep-prior',utf8:prior,instance_id,delivered:true},{kind:'candidate',id:c.candidate_id,utf8,instance_id,delivered:true});
  const h=runPrefix(createCepTestHost(input),'Evaluation'),m=milestoneFor(h,'Reflection');m.details.lessons=[{candidate:cepReference('candidate',c.candidate_id,utf8),disposition:'considered',reason:'Synthetic consideration, usefulness untested.'}];
  h.milestone(requestFor(h,m));accept(h,'Consolidation');h.stage('execution.json',JSON.stringify(reportFor(h)));assert.equal(h.submit('s').evaluation_state,'not_evaluated');
});
test('retained closure rejects missing/tampered references and legacy inventories',()=>{
  const utf8='{"episode":"synthetic"}',reference=cepReference('episode','e',utf8),v={format_version:1,instance_id:'runtime-1',records:[{reference,payload_utf8:utf8}],required_references:[reference]};
  validateCepRetention(v);fails(()=>validateCepRetention({...v,records:[]}),'reference_invalid');
  const changed=structuredClone(v);changed.records[0].payload_utf8+=' ';fails(()=>validateCepRetention(changed),'payload_hash_mismatch');
  fails(()=>validateCepRetention({...v,format_version:0}),'invalid_shape');
});
test('altered output invalidates bindings and cannot reuse accepted Execution',()=>{
  const h=runPrefix(fixtureHost()),r=reportFor(h);r.outputs[0].sha256='a'.repeat(64);fails(()=>validateCepReport(JSON.stringify(r),h.history(),h.environment()),'output_binding_mismatch');
  const output=h.environment().result;output.answer='Changed';fails(()=>h.stage('result.json',JSON.stringify(output),2),'output_binding_mismatch');
});
test('negotiation and protocol inventory cannot silently downgrade or drop application guidance',()=>{
  const n=sample('negotiation-base');n.authorization_reference=null;fails(()=>validateCepNegotiation(n),'downgrade_not_authorized');
  const i=episodeInput();i.descriptor.protocol_files=i.descriptor.protocol_files.filter(f=>f.path!=='application/guidance.md');fails(()=>createCepTestHost(i),'protocol_mismatch');
  const j=episodeInput();j.protocolFiles['cognition/cep/CONSTITUTION.sudo.md']='Changed';fails(()=>createCepTestHost(j),'protocol_mismatch');
});
for(const bytes of ['{"a":1,"a":2}','{"a":1,"\\u0061":2}','{"x":"\\ud800"}','{"x":1e999}','\ufeff{}','{"x":NaN}','{"x":1,}','[0,]'])test('strict JSON rejects '+JSON.stringify(bytes),()=>fails(()=>parseCepJson(bytes),'invalid_shape'));
test('strict JSON preserves Unicode, prototypes and byte-sensitive identities',()=>{
  assert.deepEqual(parseCepJson('{"__proto__":{"safe":true},"x":"Żółć"}'),JSON.parse('{"__proto__":{"safe":true},"x":"Żółć"}'));
  fails(()=>parseCepJson(Buffer.from([0xff])),'invalid_shape');assert.notEqual(cepHash('{"x":1}'),cepHash('{"x":1}\r\n'));
});
test('submission algorithm matches the retained independent Unicode/hash vector',()=>{
  const f=JSON.parse((awaitRead()));
  const v=f.submission_vector,s=sample('descriptor').scope;
  assert.equal(cepSubmissionDigest({scope:s,descriptor_sha256:v.values[9],orientation_sha256:v.values[10],last_receipt_sha256:v.values[11],audit_sha256:v.values[12],outputs:v.outputs}),v.sha256);
});
import {readFileSync} from 'node:fs';
function awaitRead(){return readFileSync(new URL('fixtures.json',import.meta.url),'utf8');}

test('independent host reads an empty provider through public base interfaces',async()=>{
  const input=episodeInput();input.view={binding:input.task.binding,pending_count:0,async context(){return {
    protocol_version:1,binding:input.task.binding,request_id:'empty-read',claims:[],entities:[],sources:[],dependencies:[],
    selection:{current:false,alternatives:[],hidden:{},knowledge:'empty snapshot'},warnings:[],truncated:false,truncation_reasons:[],pending_count:0,valid_at:null,method:'record-key',
  };}};
  const h=runPrefix(createCepTestHost(input),'IntentFormation');h.beginRound();assert.equal((await h.context()).claims.length,0);
  assert.equal(h.environment().trusted.usage.context_requests,1);accept(h,'Investigation');stageResult(h);accept(h,'Execution');accept(h,'Evaluation');accept(h,'Reflection');accept(h,'Consolidation');
  h.stage('execution.json',JSON.stringify(reportFor(h)));h.submit('s');
});

test('experiment proposals require a delivered budget reference and remain proposed',()=>{
  const e=fixtureHost({mode:'propose_learning'}).environment(),c=sample('candidate-experiment'),utf8='{"episode":"synthetic-prior"}';
  e.records.push({kind:'episode',id:'ep-prior',utf8,instance_id:e.task.binding.instance_id,delivered:true});c.origin_episodes[0].sha256=cepHash(utf8);
  fails(()=>validateCepCandidate(c,e),'reference_invalid');e.budgetReferences=[c.experiment.budget_reference];validateCepCandidate(c,e);
  c.experiment=null;fails(()=>validateCepCandidate(c,e),'invalid_shape');
});

test('existing learning validator rejects episode/report IDs as v1 premises',()=>{
  const e=fixtureHost({mode:'propose_learning'}).environment(),p={protocol_version:1,proposal_id:'learn-1',task_id:e.task.task_id,binding:e.task.binding,operation:'add_hypothesis',target_id:null,
    hypothesis_id:'hyp-processed-report',statement:'A processed report suggests a bounded follow-up.',support:['ep-prior'],refutation:[],uncertainty:['Untested.'],rationale:'Synthetic prior report.',verification_needed:['Compare to original source.']};
  assert.ok(validateLearning(p,e.task,e.trusted).some(x=>x.includes('premise missing')));
  e.trusted.claims=[{id:'clm-processed-report',status:'active'}];p.support=['clm-processed-report'];assert.deepEqual(validateLearning(p,e.task,e.trusted),[]);
  e.trusted.claims[0].status='withdrawn';assert.ok(validateLearning(p,e.task,e.trusted).length);
});
import {validateLearning} from '../../server/cognitive-task.mjs';

test('retained deterministic trace binds every exact original upload and accepted artifact',()=>{
  const trace=JSON.parse(readFileSync(new URL('acceptance.json',import.meta.url)));
  assert.equal(trace.inference,false);assert.equal(trace.semantic_verdict,'not_evaluated');
  for(const meta of trace.trusted_environment.outputs){assert.equal(cepHash(trace.uploads[meta.path]),meta.sha256);assert.equal(Buffer.byteLength(trace.uploads[meta.path]),meta.byte_length);}
  validateCepReport(trace.uploads['execution.json'],trace.history,trace.trusted_environment);
  validateCepFinalReceipt(trace.receipt_utf8,trace.history,trace.trusted_environment);
});
