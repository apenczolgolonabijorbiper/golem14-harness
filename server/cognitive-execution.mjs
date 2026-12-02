// Optional CEP 1.0.0 validators. These functions grant no host capabilities.
import {isDeepStrictEqual as equal} from 'node:util';
import {schemaErrors} from './memory-model.mjs';
import {validateTask,validateResult,validateLearning} from './cognitive-task.mjs';
import {cepHash,cepRequire as require,cepUtf8,parseCepJson} from './cep-json.mjs';
import common from '../schemas/cep-common.schema.json' with {type:'json'};
import descriptor from '../schemas/cep-descriptor.schema.json' with {type:'json'};
import orientation from '../schemas/cep-orientation.schema.json' with {type:'json'};
import milestone from '../schemas/cep-milestone.schema.json' with {type:'json'};
import intent from '../schemas/cep-intent.schema.json' with {type:'json'};
import candidate from '../schemas/cep-candidate.schema.json' with {type:'json'};
import report from '../schemas/cep-report.schema.json' with {type:'json'};
import receipt from '../schemas/cep-receipt.schema.json' with {type:'json'};
import request from '../schemas/cep-request.schema.json' with {type:'json'};
import status from '../schemas/cep-status.schema.json' with {type:'json'};
import negotiation from '../schemas/cep-negotiation.schema.json' with {type:'json'};
import retention from '../schemas/cep-retention.schema.json' with {type:'json'};
import transitions from '../cognition/cep/transitions.json' with {type:'json'};
import contract from '../cognition/cep/contract.json' with {type:'json'};

const schemas={descriptor,orientation,milestone,intent,candidate,report,receipt,request,status,negotiation,retention};
function local(value) {
  if(Array.isArray(value))return value.map(local);
  if(!value||typeof value!=='object')return value;
  if(value.$ref){require(/^cep-common\.schema\.json#\/\$defs\/[a-z_]+$/.test(value.$ref),'invalid_shape');return {$ref:value.$ref.replace('cep-common.schema.json','')};}
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,local(v)]));
}
const bundles=Object.fromEntries(Object.entries(schemas).map(([k,s])=>[k,{...local(s),$defs:local(common.$defs)}]));
export function checkCepShape(kind,value) {
  require(Object.hasOwn(bundles,kind),'invalid_shape','Unknown CEP schema');
  const errors=schemaErrors(value,bundles[kind]);require(!errors.length,'invalid_shape',errors.join('\n'));return value;
}
export function readCepArtifact(kind,bytes,cap) {return checkCepShape(kind,parseCepJson(bytes,cap));}
const scope=(a,b)=>require(equal(a,b),'binding_mismatch');
const unique=(rows,key,code='reference_invalid')=>require(new Set(rows.map(r=>r[key])).size===rows.length,code,'Duplicate '+key);
export const cepReference=(kind,id,bytes)=>({kind,id,sha256:cepHash(bytes)});

// records is an authenticated, already delivered, bounded host inventory, NEVER
// executor data. Record bytes and ownership remain authoritative outside CEP.
export function resolveCepReference(ref,records,instanceId,kinds) {
  require(!schemaErrors(ref,{$ref:'#/$defs/reference',$defs:local(common.$defs)}).length,'reference_invalid');
  const record=records.find(r=>r.kind===ref.kind&&r.id===ref.id&&cepHash(r.utf8)===ref.sha256&&r.instance_id===instanceId&&r.delivered===true);
  require(record&&(!kinds||kinds.includes(ref.kind)),'reference_invalid','Undelivered/wrong-kind reference: '+ref.id);
  return record;
}
function refs(rows,env,kinds) {for(const r of rows)resolveCepReference(r,env.records,env.descriptor.scope.binding.instance_id,kinds);}

export const CEP_PROTOCOL_PATHS=Object.freeze([
  'cognition/cep/CONSTITUTION.sudo.md','cognition/cep/EXECUTION.sudo.md','cognition/cep/FOUNDATIONS.md',
  'cognition/cep/transitions.json','docs/COGNITIVE_EXECUTION.md','integration/COGNITIVE_TASK.sudo.md',
  ...['task','context','result','learning'].map(n=>`schemas/cognitive-${n}.schema.json`),
  'schemas/cep-common.schema.json',...Object.keys(schemas).map(n=>`schemas/cep-${n}.schema.json`),
]);

export function validateCepNegotiation(value) {
  checkCepShape('negotiation',value);
  if(value.selected==='base')require(value.requirement==='optional'&&value.allow_base_fallback&&value.authorization_reference,'downgrade_not_authorized');
  return value;
}

export function validateCepInputs({descriptorUtf8,orientationUtf8,task,records,protocolFiles,selectedGuidancePaths=[]}) {
  const d=readCepArtifact('descriptor',descriptorUtf8),o=readCepArtifact('orientation',orientationUtf8);
  require(!validateTask(task).length,'invalid_shape','Invalid base task');
  require(d.contract_version==='1.0.0','protocol_mismatch');scope(d.scope.binding,task.binding);scope(o.scope,d.scope);
  require(d.scope.task_id===task.task_id&&d.mode===task.mode&&d.cognitive_system_id===d.scope.binding.instance_id,'binding_mismatch');
  require(o.descriptor_sha256===cepHash(descriptorUtf8),'payload_hash_mismatch');
  require(equal(d.required_stages,transitions.stages)&&equal([...d.operations].sort(),['cep-milestone','cep-status']),'protocol_mismatch');
  require(o.current_capabilities.includes('cognitive-execution-v1'),'unsupported_cep');
  require(Date.parse(d.deadline)>Date.parse(d.created_at)&&Date.parse(d.deadline)-Date.parse(d.created_at)<=d.limits.elapsed_ms,'invalid_shape','Invalid deadline');
  unique(d.protocol_files,'path');unique(d.issued_slots,'path','slot_invalid');unique(d.issued_slots,'slot_id','slot_invalid');
  for(const path of [...CEP_PROTOCOL_PATHS,...selectedGuidancePaths])require(d.protocol_files.some(f=>f.path===path),'protocol_mismatch','Missing protocol input '+path);
  for(const f of d.protocol_files){
    require(Object.hasOwn(protocolFiles,f.path),'protocol_mismatch','Missing protocol bytes');
    const bytes=protocolFiles[f.path];require(bytes!==undefined&&cepHash(bytes)===f.sha256&&Buffer.byteLength(bytes)===f.byte_length,'protocol_mismatch','Changed protocol input '+f.path);
    const pinned=contract.files[f.path]??contract.base_schema_sha256[f.path];
    if(pinned)require(f.sha256===pinned,'protocol_mismatch','Unsupported normative bytes '+f.path);
  }
  for(const path of ['result.json','execution.json'])require(d.issued_slots.some(s=>s.path===path&&s.required),'slot_invalid');
  const learningSlot=d.issued_slots.find(s=>s.path==='learning.json');
  require(d.mode==='propose_learning'||!learningSlot,'unauthorized');if(learningSlot)require(!learningSlot.required,'slot_invalid');
  const env={descriptor:d,records};refs([d.negotiation],env,['negotiation']);
  const n=validateCepNegotiation(parseCepJson(resolveCepReference(d.negotiation,records,d.scope.binding.instance_id,['negotiation']).utf8));
  require(n.selected==='cognitive-execution-v1','unsupported_cep');
  refs(o.profile_references,env,['profile','guidance']);
  const roles={semantic:['claim','source'],episodic:['episode','execution_report','host_receipt'],reflective:['candidate','evaluation'],objective:['intent','message']};
  for(const row of o.records)refs([row.reference],env,roles[row.role]);
  require(o.records.length<=d.limits.orientation_records&&Buffer.byteLength(orientationUtf8)<=d.limits.orientation_bytes,'budget_exceeded');
  require(!o.memory_required||o.memory_state!=='unavailable','memory_unavailable');
  return {descriptor:d,orientation:o,descriptor_sha256:cepHash(descriptorUtf8),orientation_sha256:cepHash(orientationUtf8)};
}

export function validateCepCandidate(value,env) {
  checkCepShape('candidate',value);scope(value.scope,env.descriptor.scope);
  require(env.descriptor.mode==='propose_learning','unauthorized');
  require(!env.records.some(r=>r.kind==='candidate'&&r.id===value.candidate_id),'reference_invalid','Candidate ID already retained');
  refs(value.origin_episodes,env,['episode']);refs(value.evidence,env);refs(value.counterevidence,env);
  refs(value.evaluation_references,env,['evaluation']);if(value.supersedes){refs([value.supersedes],env,['candidate']);require(value.supersedes.id!==value.candidate_id,'reference_invalid');}
  require((value.kind==='experiment')===(value.experiment!==null),'invalid_shape','Experiment metadata/kind mismatch');
  if(value.experiment)require(env.budgetReferences?.includes(value.experiment.budget_reference),'reference_invalid','Undelivered experiment budget');
  if(value.learning_proposal_id!==null)require(env.learning&&value.learning_proposal_id===env.learning.proposal_id,'reference_invalid','No corresponding base learning proposal');
  return value;
}

function followUps(rows,env) {
  const messages=new Set([...env.task.messages.map(m=>m.id),...(env.result?.questions??[]).map(q=>q.id)]);
  for(const row of rows)for(const id of row.message_ids)require(messages.has(id),'reference_invalid','Unknown follow-up message');
  // Free prose cannot be certified safe by a keyword filter. In read-only mode
  // the host MUST positively classify each exact follow-up as operational.
  if(env.descriptor.mode==='read_only')for(const row of rows)require(env.operationalFollowUps?.includes(cepHash(JSON.stringify(row))),'unauthorized','Follow-up needs host operational review');
}
function lessons(rows,env) {for(const row of rows){
  refs([row.candidate],env,['candidate']);
  const record=resolveCepReference(row.candidate,env.records,env.descriptor.scope.binding.instance_id,['candidate']);
  const c=checkCepShape('candidate',parseCepJson(record.utf8));
  require(c.candidate_id===record.id&&c.scope.binding.instance_id===env.descriptor.scope.binding.instance_id,'reference_invalid');
  refs(c.origin_episodes,env,['episode']);refs(c.evaluation_references,env,['evaluation']);
}}
function assessments(details,intentValue,env) {
  unique(details.assessments,'criterion_id','intent_invalid');
  require(equal(details.assessments.map(a=>a.criterion_id).sort(),intentValue.criteria.map(c=>c.id).sort()),'intent_invalid','Assess every current criterion exactly once');
  for(const a of details.assessments)refs(a.evidence,env);
  require(details.fulfillment!=='fulfilled'||details.assessments.every(a=>a.verdict==='met'),'intent_invalid','Fulfillment exceeds criterion verdicts');
}

// history is a host-owned sequence of {payload_utf8,receipt_utf8}, not a report's
// claimed stage list. Check every link and exact byte hash before using it.
export function inspectCepHistory(history,env) {
  let prior=null,currentIntent=null;const accepted=[],invalidated=[],ids=new Set();let stage=null;
  for(const [index,event] of history.entries()){
    const m=readCepArtifact('milestone',event.payload_utf8),r=readCepArtifact('receipt',event.receipt_utf8);
    scope(m.scope,env.descriptor.scope);scope(r.scope,m.scope);
    require(r.kind==='milestone'&&r.revision===index+1&&r.stage===m.stage&&r.intent_revision===m.intent_revision&&r.descriptor_sha256===env.descriptor_sha256,'reference_invalid','Invalid host receipt');
    require(r.payload_sha256===cepHash(event.payload_utf8)&&r.milestone_sha256===r.payload_sha256,'payload_hash_mismatch');
    require(equal(m.prior_receipt,prior)&&equal(r.previous_receipt,prior),'reference_invalid','Broken receipt chain');
    const ref=cepReference('host_receipt',r.receipt_id,event.receipt_utf8);refs([ref],env,['host_receipt']);
    require(!ids.has(m.milestone_id),'transition_invalid');ids.add(m.milestone_id);
    require(transitions.rows.find(row=>row.from===stage)?.to.includes(m.stage),'transition_invalid');
    if(m.stage==='IntentFormation'){
      currentIntent=m.details.intent;
      for(const old of accepted)if(old.stage!=='Orientation'&&!invalidated.some(x=>equal(x,old.reference)))invalidated.push(old.reference);
    }
    accepted.push({stage:m.stage,milestone:m,reference:ref});prior=ref;stage=m.stage;
  }
  return {prior,stage,currentIntent,accepted,invalidated};
}

export function validateCepMilestone(bytes,history,env) {
  const m=readCepArtifact('milestone',bytes,env.descriptor.limits.milestone_bytes),h=inspectCepHistory(history,env);
  scope(m.scope,env.descriptor.scope);
  require(equal(m.prior_receipt,h.prior),'reference_invalid','Missing/forged acknowledgment');
  require(transitions.rows.find(row=>row.from===h.stage)?.to.includes(m.stage),'transition_invalid','Invalid stage order');
  require(!h.accepted.some(a=>a.milestone.milestone_id===m.milestone_id),'transition_invalid','Duplicate milestone');refs(m.inputs,env);
  if(m.stage==='Orientation'){
    require(m.intent_revision===0,'intent_invalid');
    require(equal(m.details.orientation,cepReference('orientation',env.orientation.orientation_id,env.orientationUtf8)),'reference_invalid');
  }else if(m.stage==='IntentFormation'){
    const i=m.details.intent;scope(i.scope,m.scope);unique(i.criteria,'id','intent_invalid');
    require(i.intent_revision===(h.currentIntent?.intent_revision??0)+1&&m.intent_revision===i.intent_revision,'intent_invalid');
    require(i.original_message_ids.every(id=>env.task.messages.some(x=>x.id===id)),'reference_invalid');
    if(h.currentIntent){
      require(i.intent_id!==h.currentIntent.intent_id&&i.change_reason&&equal(i.supersedes,cepReference('intent',h.currentIntent.intent_id,JSON.stringify(h.currentIntent))),'intent_invalid','Invalid intent supersession');
    }else require(i.supersedes===null&&i.change_reason===null,'intent_invalid');
    require(i.intent_revision<=env.descriptor.limits.intent_revisions,'budget_exceeded');
  }else{
    require(h.currentIntent&&m.intent_revision===h.currentIntent.intent_revision,'intent_invalid');
    switch(m.stage){
      case 'Investigation':
        require(env.openRound===m.details.round,'intent_invalid','Investigation requires actual opened base round');refs(m.details.evidence,env,['claim','source']);break;
      case 'Execution':
        require(env.result,'output_binding_mismatch','Stage result before Execution for exact finding binding');
        if(m.disposition==='performed')require(m.details.result_findings.every(id=>env.result?.findings.some(f=>f.id===id)),'reference_invalid');break;
      case 'Evaluation':assessments(m.details,h.currentIntent,env);break;
      case 'Reflection':lessons(m.details.lessons,env);followUps(m.details.follow_ups,env);break;
      case 'Consolidation':{
        const d=m.details;unique(d.candidate_artifacts,'candidate_id');
        require(equal([...d.candidate_ids].sort(),d.candidate_artifacts.map(a=>a.candidate_id).sort()),'reference_invalid');
        require(env.descriptor.mode!=='read_only'||(!d.candidate_ids.length&&d.learning_sha256===null),'unauthorized');
        let size=0;
        for(const a of d.candidate_artifacts){
          require(cepHash(a.payload_utf8)===a.sha256,'payload_hash_mismatch');size+=Buffer.byteLength(a.payload_utf8);
          const c=validateCepCandidate(readCepArtifact('candidate',a.payload_utf8,env.descriptor.limits.candidate_bytes),env);
          require(c.candidate_id===a.candidate_id,'reference_invalid');
        }
        require(size<=env.descriptor.limits.candidate_bytes,'budget_exceeded');
        require(d.learning_sha256===(env.learningUtf8?cepHash(env.learningUtf8):null),'output_binding_mismatch');break;
      }
    }
  }
  return m;
}

export function cepOutput(slot,revision,utf8) {
  const output={slot_id:slot.slot_id,path:slot.path,revision,sha256:cepHash(utf8),byte_length:Buffer.byteLength(utf8)};
  require(!schemaErrors(output,{$ref:'#/$defs/output',$defs:local(common.$defs)}).length,'slot_invalid');return output;
}
export function cepSubmissionDigest({scope:s,descriptor_sha256,orientation_sha256,last_receipt_sha256='',audit_sha256,outputs}) {
  const values=['CEP-SUBMIT-1',s.episode_id,s.task_id,String(s.task_revision),s.work_id,String(s.attempt),s.binding.instance_id,s.binding.snapshot_id,s.binding.guidance_id,descriptor_sha256,orientation_sha256,last_receipt_sha256,audit_sha256,String(outputs.length),
    ...[...outputs].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0).flatMap(o=>[o.slot_id,o.path,String(o.revision),o.sha256,String(o.byte_length)])];
  return cepHash(values.map(v=>`${Buffer.byteLength(v)}:${v},`).join(''));
}

export function validateCepReport(bytes,history,env) {
  const r=readCepArtifact('report',bytes,env.descriptor.limits.report_bytes),h=inspectCepHistory(history,env);
  scope(r.scope,env.descriptor.scope);
  require(r.descriptor_sha256===env.descriptor_sha256&&r.orientation_sha256===env.orientation_sha256,'output_binding_mismatch');
  require(equal(r.accepted_receipts,h.accepted.map(a=>a.reference)),'reference_invalid','Report must name actual accepted sequence');
  require(r.intent_revision===(h.currentIntent?.intent_revision??0)&&equal(r.current_intent,h.currentIntent?cepReference('intent',h.currentIntent.intent_id,JSON.stringify(h.currentIntent)):null),'intent_invalid');
  require(r.cep_state===env.cep_state&&r.stop_reason===env.stop_reason,'transition_invalid','Invented terminal state');
  const current=h.accepted.filter(a=>!h.invalidated.some(ref=>equal(ref,a.reference)));
  if(r.cep_state==='completed')require(equal(current.map(a=>a.stage).filter((s,i,a)=>s!=='Investigation'||a.indexOf(s)===i),transitions.stages),'transition_invalid','Missing required stage');
  else require(!['complete'].includes(r.stop_reason)&&!(env.result.outcome==='answer'&&env.result.stop_reason==='complete'),'transition_invalid');
  const evaluation=current.find(a=>a.stage==='Evaluation')?.milestone.details;
  if(evaluation)require(equal(r.assessments,evaluation.assessments)&&r.fulfillment===evaluation.fulfillment,'intent_invalid','Retrospective assessment edit');
  else require(!r.assessments.length&&r.fulfillment==='unknown','intent_invalid');
  const reflection=current.find(a=>a.stage==='Reflection')?.milestone.details;
  require(equal(r.lesson_use,reflection?.lessons??[])&&equal(r.follow_ups,reflection?.follow_ups??[])&&r.reflection===(reflection?.method??null),'reference_invalid','Report must preserve accepted reflection');
  lessons(r.lesson_use,env);followUps(r.follow_ups,env);
  const consolidation=current.find(a=>a.stage==='Consolidation')?.milestone.details;
  require(equal(r.candidates,(consolidation?.candidate_artifacts??[]).map(a=>({candidate_id:a.candidate_id,sha256:a.sha256}))),'reference_invalid');
  require(env.descriptor.mode!=='read_only'||(!r.candidates.length&&!env.learningUtf8),'unauthorized');
  require(equal(r.outputs,env.outputs.filter(o=>o.path!=='execution.json')),'output_binding_mismatch');
  const mapped={expired:'cancelled',cancelled:'cancelled',budget:'budget',stale_authority:'cancelled',stale_guidance:'stale_guidance',stale_snapshot:'stale_snapshot',memory_unavailable:'missing_evidence',missing_evidence:'missing_evidence',complete:'complete'};
  if(r.cep_state==='interrupted')require(env.result.stop_reason===mapped[r.stop_reason],'transition_invalid','Base result stop does not match interrupted episode');
  require(!validateResult(env.result,env.task,env.trusted).length,'reference_invalid','Base result validation failed');
  if(env.learning)require(!validateLearning(env.learning,env.task,env.trusted).length,'reference_invalid','Base learning validation failed');
  const execution=current.find(a=>a.stage==='Execution')?.milestone;
  if(execution?.disposition==='performed')require(execution.details.result_findings.every(id=>env.result.findings.some(f=>f.id===id)),'reference_invalid');
  return r;
}

// Validate a fetched final host receipt against host-retained bytes and uploads.
// Shape alone never authenticates an executor-created receipt.
export function validateCepFinalReceipt(bytes,history,env) {
  const r=readCepArtifact('receipt',bytes),h=inspectCepHistory(history,env);
  scope(r.scope,env.descriptor.scope);refs([cepReference('host_receipt',r.receipt_id,bytes)],env,['host_receipt']);
  require(r.kind==='execution'&&r.revision===history.length&&equal(r.previous_receipt,h.prior)&&r.descriptor_sha256===env.descriptor_sha256,'reference_invalid');
  require(equal(r.outputs,env.outputs)&&r.submission_digest===cepSubmissionDigest({...env,scope:r.scope,last_receipt_sha256:h.prior?.sha256??'',audit_sha256:cepHash(env.auditUtf8)}),'output_binding_mismatch');
  require(r.cep_state===env.cep_state&&r.stop_reason===env.stop_reason,'transition_invalid');refs(r.read_receipts,env);return r;
}

// Integrity-only closure check for a host's embedded immutable inventory. This
// is not a new disk path allowlist, authentication mechanism or runtime restore.
export function validateCepRetention(value) {
  checkCepShape('retention',value);
  unique(value.records.map(r=>({key:r.reference.kind+'\0'+r.reference.id})),'key');
  const required=[...value.required_references];
  function collect(v){
    if(!v||typeof v!=='object')return;
    if(typeof v.kind==='string'&&typeof v.id==='string'&&typeof v.sha256==='string'){required.push(v);return;}
    for(const child of Object.values(v))collect(child);
  }
  for(const row of value.records){
    cepUtf8(row.payload_utf8);
    require(cepHash(row.payload_utf8)===row.reference.sha256,'payload_hash_mismatch');
    const type={descriptor:'descriptor',orientation:'orientation',intent:'intent',milestone:'milestone',candidate:'candidate',execution_report:'report',host_receipt:'receipt',negotiation:'negotiation'}[row.reference.kind];
    if(type){
      const record=readCepArtifact(type,row.payload_utf8);collect(record);
      if(record.scope)require(record.scope.binding.instance_id===value.instance_id,'binding_mismatch');
      if(record.descriptor_sha256)require(value.records.some(r=>r.reference.kind==='descriptor'&&r.reference.sha256===record.descriptor_sha256),'reference_invalid','Missing descriptor');
      if(record.orientation_sha256)require(value.records.some(r=>r.reference.kind==='orientation'&&r.reference.sha256===record.orientation_sha256),'reference_invalid','Missing orientation');
      if(type==='report')for(const c of record.candidates)required.push({kind:'candidate',id:c.candidate_id,sha256:c.sha256});
      if(type==='milestone'&&record.stage==='IntentFormation')required.push(cepReference('intent',record.details.intent.intent_id,JSON.stringify(record.details.intent)));
    }
  }
  for(const ref of required)require(value.records.some(row=>equal(row.reference,ref)),'reference_invalid','Incomplete retained closure');
  return value;
}
