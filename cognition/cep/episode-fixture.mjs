// Synthetic driver shared by deterministic portable acceptance tests only.
import {readFileSync} from 'node:fs';
import {createCepTestHost} from './test-host.mjs';
import {CEP_PROTOCOL_PATHS,cepReference,inspectCepHistory} from '../../server/cognitive-execution.mjs';
import {cepHash} from '../../server/cep-json.mjs';
const root=new URL('../../',import.meta.url);
const fixtures=JSON.parse(readFileSync(new URL('fixtures.json',import.meta.url)));
export const sample=id=>structuredClone(fixtures.valid_shapes.find(s=>s.id===id).value);
export function episodeInput({mode='read_only',memory='empty',required=false}={}){
  const descriptor=sample('descriptor'),orientation=sample('orientation');descriptor.mode=mode;
  descriptor.limits.elapsed_ms=10000;descriptor.deadline='2026-12-01T07:00:10Z';
  const task={protocol_version:1,task_id:'task-1',conversation_id:'conversation-1',binding:descriptor.scope.binding,mode,
    messages:[{id:'user-1',kind:'user_question',author:'user',text:'What capacity is supported?',reply_to:[],intent:{category:'ask',origin:'user',basis:'explicit',description:'Ask about capacity.',uncertainty:[]}}],
    scope:{subject_ids:[],valid_at:null},limits:{rounds:4,context_requests:8,claims:10,source_bytes:4000,expansion_budget:100,elapsed_ms:10000}};
  const protocolFiles=Object.fromEntries(CEP_PROTOCOL_PATHS.map(path=>[path,readFileSync(new URL(path,root),'utf8')]));
  // Explicitly composed application guidance retains its own exact identity.
  protocolFiles['application/guidance.md']='Answer the authorized capacity question.\n';
  descriptor.protocol_files=Object.entries(protocolFiles).map(([path,bytes])=>({path,sha256:cepHash(bytes),byte_length:Buffer.byteLength(bytes)}));
  const negotiation=JSON.stringify(sample('negotiation-cognitive-execution-v1'));
  descriptor.negotiation=cepReference('negotiation','negotiation-1',negotiation);
  if(mode==='propose_learning')descriptor.issued_slots.push({slot_id:'slot-learning',path:'learning.json',required:false});
  orientation.memory_state=memory;orientation.memory_required=required;
  return {descriptor,orientation,task,records:[{kind:'negotiation',id:'negotiation-1',utf8:negotiation,instance_id:task.binding.instance_id,delivered:true}],
    protocolFiles,selectedGuidancePaths:['application/guidance.md']};
}
export function fixtureHost(options={},hooks={}){return createCepTestHost(episodeInput(options),hooks);}
export function requestFor(host,m,id){return {protocol_version:1,operation:'cep-milestone',scope:host.inputs().descriptor.scope,
  request_id:id??'request-'+m.milestone_id,expected_revision:host.history().length,payload_utf8:JSON.stringify(m),payload_sha256:cepHash(JSON.stringify(m))};}
export function milestoneFor(host,stage,{na=false}={}){
  const m=sample('milestone-'+(na?'na-':'')+stage),s=host.status();m.scope=s.scope;m.prior_receipt=s.accepted_receipts.at(-1)??null;
  m.milestone_id='milestone-'+(host.history().length+1);m.intent_revision=stage==='Orientation'?0:s.intent_revision+(stage==='IntentFormation'?1:0);
  if(stage==='Orientation')m.details.orientation=cepReference('orientation',host.inputs().orientation.orientation_id,host.inputs().orientationUtf8);
  if(stage==='IntentFormation'){
    const i=m.details.intent;i.intent_revision=m.intent_revision;i.intent_id='intent-'+i.intent_revision;
    i.supersedes=s.current_intent;i.change_reason=i.supersedes?'Synthetic authorized clarification.':null;
  }
  if(stage==='Reflection')m.details.follow_ups=[];
  if(stage==='Investigation')m.details.round=Math.max(1,s.usage.investigation_rounds);
  return m;
}
export function accept(host,stage,options){const m=milestoneFor(host,stage,options);return host.milestone(requestFor(host,m));}
export function stageResult(host,{interrupted=false}={}){
  const e=host.environment(),result={protocol_version:1,task_id:e.task.task_id,binding:e.task.binding,outcome:'insufficient',answer:'No capacity evidence is available.',findings:[],questions:[],
    uncertainty:['Empty delivery does not establish capacity.'],stop_reason:interrupted?'budget':'missing_evidence',coverage:e.trusted.coverage,usage:e.trusted.usage,
    model:{requested:null,observed:null,configuration:'synthetic deterministic fixture; no inference',cost:null}};
  const revision=(e.outputs.find(o=>o.path==='result.json')?.revision??0)+1;
  host.stage('result.json',JSON.stringify(result),revision);return result;
}
export function runPrefix(host,through='Consolidation',{na=false}={}){
  const stages=['Orientation','IntentFormation','Investigation','Execution','Evaluation','Reflection','Consolidation'];
  for(const stage of stages){if(stage==='Investigation')host.beginRound();if(stage==='Execution')stageResult(host);accept(host,stage,{na:na&&['Execution','Consolidation'].includes(stage)});if(stage===through)break;}
  return host;
}
export function reportFor(host){
  const e=host.environment(),h=inspectCepHistory(host.history(),e),r=sample('report');r.scope=e.descriptor.scope;
  r.descriptor_sha256=e.descriptor_sha256;r.orientation_sha256=e.orientation_sha256;r.accepted_receipts=h.accepted.map(a=>a.reference);
  r.current_intent=h.currentIntent?cepReference('intent',h.currentIntent.intent_id,JSON.stringify(h.currentIntent)):null;r.intent_revision=h.currentIntent?.intent_revision??0;
  r.cep_state=e.cep_state;r.stop_reason=e.stop_reason;
  const current=h.accepted.filter(a=>!h.invalidated.some(ref=>ref.sha256===a.reference.sha256));
  const evaluation=current.find(a=>a.stage==='Evaluation')?.milestone.details,reflection=current.find(a=>a.stage==='Reflection')?.milestone.details,consolidation=current.find(a=>a.stage==='Consolidation')?.milestone.details;
  r.assessments=evaluation?.assessments??[];r.fulfillment=evaluation?.fulfillment??'unknown';r.reflection=reflection?.method??null;
  r.lesson_use=reflection?.lessons??[];r.follow_ups=reflection?.follow_ups??[];r.candidates=(consolidation?.candidate_artifacts??[]).map(a=>({candidate_id:a.candidate_id,sha256:a.sha256}));
  r.outputs=e.outputs.filter(o=>o.path!=='execution.json');return r;
}
