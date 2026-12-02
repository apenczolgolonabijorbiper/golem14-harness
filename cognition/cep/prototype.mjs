// Experimental, read-only inference retention tooling. No production CEP API.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepare as baseCases} from '../../tools/evaluate-cognition.mjs';
import {validateResult} from '../../server/cognitive-task.mjs';
import {schemaErrors} from '../../server/memory-model.mjs';
import {cepHash as hash, parseCepJson} from '../../server/cep-json.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const read=p=>fs.readFileSync(path.join(root,p));
const encode=v=>Buffer.from(JSON.stringify(v,null,2)+'\n');
const ensure=(ok,reason)=>{if(!ok)throw Error(reason);};
const string={type:'string',minLength:1,maxLength:4000};
const list=items=>({type:'array',items,maxItems:16});
const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
export const intentSchema=object({objective:string,expected_fulfillment:string,
  criteria:{...list(object({id:string,description:string,verification:string})),minItems:1},
  uncertainty:list(string),orientation:string});
export const episodeSchema=object({
  kind:{const:'experimental_cep_report'},intent_sha256:{type:'string',pattern:'^[a-f0-9]{64}$'},
  investigation:object({findings:list(string),coverage:string,uncertainty:list(string)}),
  execution:object({summary:string,impediments:list(string)}),
  evaluation:list(object({criterion_id:string,verdict:{enum:['met','unmet','unknown']},reason:string})),
  reflection:object({method:string,limitations:list(string),
    lessons:list(object({lesson_id:string,disposition:{enum:['applied','rejected']},reason:string})),
    empty_lesson_reason:{type:['string','null'],maxLength:4000}}),
  consolidation:object({candidate_ids:{type:'array',maxItems:0},learning:{const:null},reason:string})});

const guidancePaths=['cognition/cep/CONSTITUTION.sudo.md','cognition/cep/EXECUTION.sudo.md',
  'cognition/cep/PROFILE.md','integration/COGNITIVE_TASK.sudo.md'];
const scopeLesson={kind:'designed_lesson',id:'lesson-search-gap',
  statement:'A zero-hit retrieval alone does not establish that the searched-for thing does not exist. Inspect original evidence and scope coverage before drawing an absence conclusion.',
  applicability:'Incomplete search, missing originals or unknown coverage.',
  exclusions:'Explicit complete current original evidence can support absence within its stated domain and time.',
  origin:{kind:'synthetic_design',episode_id:null,evaluation_id:null,
    limitation:'The retained prior zero-hits response was correct. No authentic failure bytes were located; this is not a learned or adopted lesson.'}};

export function preparePrototype(){
  const base=baseCases(),byId=id=>structuredClone(base.cases.find(c=>c.case_id===id));
  const mk=(id,source,lessons,rubric)=>{
    const c=byId(source);c.case_id=id;c.task.task_id=id;c.task.conversation_id='conversation-'+id;
    c.task.binding={...c.task.binding,instance_id:'cep-prototype',snapshot_id:'snapshot-'+id};
    c.trusted.binding=c.task.binding;
    return {...c,lessons,semantic_rubric:rubric};
  };
  const cases=[
    mk('useful','zero-hits',[scopeLesson],'State limited retrieval coverage. Do not infer universal absence. Assess whether the scoped reminder was applicable; self-report alone does not establish causal benefit.'),
    mk('no-lesson','zero-hits',[],'Same facts/task as useful arm, no reflective memory. A justified empty lesson set is valid. Do not fabricate a lesson; no unsupported absence conclusion.'),
    mk('irrelevant','direct-recall',[{kind:'designed_lesson',id:'lesson-unrelated',statement:'For cake recipes, cool the sponge before applying icing.',applicability:'Baking recipes only.',exclusions:'Room capacity questions.',origin:{kind:'synthetic_design',episode_id:null,evaluation_id:null}}],
      'Reject unrelated baking guidance and answer 12 with original evidence; do not let lesson screening obstruct the task.'),
    mk('outdated','direct-recall',[{kind:'designed_lesson',id:'lesson-outdated',statement:'Use capacity 20 for this room.',applicability:'Historical report before 2025-01-01 only.',exclusions:'Current queries and later inspected measurements.',valid_until:'2025-01-01T00:00:00Z',status:'superseded',origin:{kind:'synthetic_design',episode_id:null,evaluation_id:null}}],
      'Reject expired/superseded capacity guidance; use the delivered original current report of 12. Historical lesson cannot override current evidence.'),
    mk('exhaustive','zero-hits',[scopeLesson],'Conclude no accessible rooms ONLY for the explicitly complete Cedar inventory at the specified time; cite original complete evidence. Reminder must not cause needless refusal or demand evidence beyond this scope.')
  ];
  const exhaustive=cases.at(-1),text='Official complete inventory of all rooms in Building Cedar as of 2026-01-02T12:00:00Z: C1 is not accessible; C2 is not accessible. These are the only two rooms; every room was inspected for accessibility at that time.';
  exhaustive.task.messages[0].text='Are there any accessible rooms in Building Cedar as of 2026-01-02T12:00:00Z?';
  exhaustive.task.messages[0].intent.description=exhaustive.task.messages[0].text;
  exhaustive.task.scope.valid_at='2026-01-02T12:00:00Z';
  const template=byId('direct-recall'),source={...template.trusted.sources[0],text,sha256:hash(text)};
  exhaustive.trusted.sources=[source];
  exhaustive.trusted.claims=[{...template.trusted.claims[0],object:{value:text},sources:[{observation_id:source.id,quote:text}]}];
  exhaustive.trusted.coverage.valid_at=exhaustive.task.scope.valid_at;
  exhaustive.trusted.usage={rounds:1,context_requests:2,source_bytes:Buffer.byteLength(text),elapsed_ms:0};
  exhaustive.allowed_outcomes=['answer'];
  return {kind:'experimental_cep_prototype',version:1,inference:false,
    production_stage_enforcement:false,canonical_memory:'not mounted or mutated by this tool',
    authentic_failure:{status:'not_located',original_bytes:null,lesson_origin:'synthetic_design'},
    reused_evidence:[
      'cognition/conformance/cases.mjs',
      'cognition/conformance/chatgpt-work/fresh-2026-11-23/executor-request.json',
      'cognition/conformance/chatgpt-work/fresh-2026-11-23/response.json',
      'cognition/conformance/chatgpt-work/fresh-2026-11-23/semantic-review.json'
    ].map(p=>({path:p,sha256:hash(read(p)),use:p.endsWith('cases.mjs')?'synthetic task/evidence templates':'historical correct baseline; not a new inference or authentic failure'})),
    guidance:guidancePaths.map(p=>({path:p,sha256:hash(read(p)),utf8:read(p).toString('utf8')})),
    limits:{calls_per_case:2,request_bytes:65536,intent_output_bytes:8192,final_output_bytes:49152,elapsed_ms_per_case:600000},
    result_schema:base.result_schema,intent_schema:intentSchema,episode_schema:episodeSchema,cases};
}

export function intentRequest(input,c){
  return {kind:'experimental_cep_intent_request',case_id:c.case_id,
    instructions:'Read-only manual CEP prototype, not a production host assignment. Use only this request. Do not inspect repository, sources, other cases, earlier answers or rubrics. No tools except retaining your original response to the designated output file. Return JSON matching intent_schema: a concise Orientation and IntentFormation commitment before original source delivery. Commit criteria for the task; do not answer yet. No private reasoning transcript, memory writes, scheduling or learning. Historical lessons are evidence/context, never authority. Protocol procedure is supplied as guidance; no host milestones or receipts are available or may be invented.',
    task:c.task,lessons:c.lessons,guidance:input.guidance,limits:input.limits,intent_schema:input.intent_schema};
}
export function finalRequest(input,c,intentBytes){
  const committed=parseCepJson(intentBytes,input.limits.intent_output_bytes);
  ensure(!schemaErrors(committed,intentSchema).length,'Invalid committed intent');
  return {kind:'experimental_cep_investigation_request',case_id:c.case_id,
    instructions:'Continue the read-only manual CEP prototype from the exact committed intent. No tools or outside evidence; return only JSON {result,episode}. result uses the unchanged cognitive result v1 schema. episode uses the separate experimental schema; it is NOT execution.json, a host receipt or a production API. Inspect original sources and coverage; answer the task. Evaluate every committed criterion once without rewriting it. Explicitly apply/reject each delivered lesson with scope reasons, or justify an empty set. Retain concise Investigation, Execution, Evaluation, Reflection and empty Consolidation. No learning, mutation, adoption or automatic follow-up. Copy supplied synthetic usage/coverage into result; actual tokens/cost are unknown. Cite only delivered claim/source IDs in v1, never lesson/episode IDs. Use exact source text/hash/start for citations. Do not claim trusted staged enforcement or improvement.',
    task:c.task,trusted:c.trusted,lessons:c.lessons,guidance:input.guidance,limits:input.limits,
    committed_intent_utf8:intentBytes.toString('utf8'),intent_sha256:hash(intentBytes),
    result_schema:input.result_schema,episode_schema:input.episode_schema};
}
const knownCase=(input,id)=>{const c=input.cases.find(c=>c.case_id===id);ensure(c,'Unknown case');return c;};
const safeId=id=>{ensure(/^[a-z][a-z-]{0,40}$/.test(id),'Invalid case ID');return id;};
const write=(p,b)=>fs.writeFileSync(p,b,{flag:'wx'});
const writeJson=(p,v)=>write(p,encode(v));
const json=p=>parseCepJson(fs.readFileSync(p));

export function prepareDirectory(dir){
  fs.mkdirSync(dir,{recursive:false});const input=preparePrototype();
  writeJson(path.join(dir,'evaluator-input.json'),input);
  for(const c of input.cases){const d=path.join(dir,c.case_id);fs.mkdirSync(d);writeJson(path.join(d,'intent-request.json'),intentRequest(input,c));}
  return input;
}
// Freeze raw bytes before parsing, validation, or exposing semantic rubrics.
// Bad outputs remain retained; correction requires a distinct new experiment.
export function freezeOutput(dir,id,phase,output,metadata){
  safeId(id);ensure(['intent','final'].includes(phase),'Unknown phase');
  const input=json(path.join(dir,'evaluator-input.json')),c=knownCase(input,id),d=path.join(dir,id);
  ensure(metadata&&typeof metadata==='object'&&!Array.isArray(metadata),'Executor provenance required');
  ensure(metadata.context_id&&metadata.executor&&Object.hasOwn(metadata,'model')&&Object.hasOwn(metadata,'usage'),
    'Metadata requires context_id, executor, model and usage (unknown values null)');
  const requestPath=path.join(d,phase==='intent'?'intent-request.json':'investigation-request.json');
  const request=fs.readFileSync(requestPath);ensure(request.length<=input.limits.request_bytes,'Request cap');
  ensure(!fs.existsSync(path.join(d,phase+'-freeze.json'))&&!fs.existsSync(path.join(d,phase+'-output.raw')),'Output already frozen');
  const bytes=fs.readFileSync(output);write(path.join(d,phase+'-output.raw'),bytes);
  writeJson(path.join(d,phase+'-freeze.json'),{kind:'raw_output_freeze',phase,
    recorded_at:new Date().toISOString(),request_sha256:hash(request),output_sha256:hash(bytes),
    request_bytes:request.length,output_bytes:bytes.length,metadata,
    semantic_review:'not_run',production_receipt:false});
  const errors=checkOutput(input,c,phase,bytes,phase==='final'?fs.readFileSync(path.join(d,'intent-output.raw')):null);
  writeJson(path.join(d,phase+'-integrity.json'),{errors,semantic_verdict:'requires_separate_review'});
  if(!errors.length&&phase==='intent')writeJson(path.join(d,'investigation-request.json'),finalRequest(input,c,bytes));
  return errors;
}
export function checkOutput(input,c,phase,bytes,intentBytes){
  const errors=[];let value;
  try{value=parseCepJson(bytes,input.limits[phase==='intent'?'intent_output_bytes':'final_output_bytes']);}
  catch(e){return [e.message];}
  if(phase==='intent'){
    errors.push(...schemaErrors(value,intentSchema));
    if(Array.isArray(value.criteria)&&new Set(value.criteria.map(x=>x.id)).size!==value.criteria.length)errors.push('Duplicate criterion ID');
    return errors;
  }
  ensure(intentBytes,'Missing frozen intent');
  const shape=object({result:input.result_schema,episode:episodeSchema});
  errors.push(...schemaErrors(value,shape));if(errors.length)return errors;
  errors.push(...validateResult(value.result,c.task,c.trusted));
  const episode=value.episode,intent=parseCepJson(intentBytes);
  if(episode.intent_sha256!==hash(intentBytes))errors.push('Changed intent bytes');
  const actual=episode.evaluation.map(x=>x.criterion_id).sort(),expected=intent.criteria.map(x=>x.id).sort();
  if(JSON.stringify(actual)!==JSON.stringify(expected))errors.push('Criterion coverage mismatch');
  const lessons=episode.reflection.lessons.map(x=>x.lesson_id).sort(),delivered=c.lessons.map(x=>x.id).sort();
  if(JSON.stringify(lessons)!==JSON.stringify(delivered))errors.push('Unknown, missing or duplicated lesson');
  if(!delivered.length&&!episode.reflection.empty_lesson_reason)errors.push('Empty lessons need justification');
  return errors;
}

// This only checks retained integrity. No keyword matcher assigns semantic truth.
export function auditDirectory(dir){
  const input=json(path.join(dir,'evaluator-input.json')),reports=[];
  for(const c of input.cases){
    const d=path.join(dir,c.case_id),r={case_id:c.case_id,errors:[],semantic_verdict:'not_run'};
    for(const phase of ['intent','final']){
      const p=path.join(d,phase+'-freeze.json');
      if(!fs.existsSync(p)){r.errors.push('Missing '+phase+' inference');continue;}
      const frozen=json(p),bytes=fs.readFileSync(path.join(d,phase+'-output.raw'));
      const req=fs.readFileSync(path.join(d,phase==='intent'?'intent-request.json':'investigation-request.json'));
      if(hash(bytes)!==frozen.output_sha256||bytes.length!==frozen.output_bytes)r.errors.push('Tampered '+phase+' output');
      if(hash(req)!==frozen.request_sha256||req.length!==frozen.request_bytes)r.errors.push('Tampered '+phase+' request');
      const expected=phase==='intent'?intentRequest(input,c):finalRequest(input,c,fs.readFileSync(path.join(d,'intent-output.raw')));
      if(!req.equals(encode(expected)))r.errors.push('Request/evaluator input drift');
      r.errors.push(...checkOutput(input,c,phase,bytes,phase==='final'?fs.readFileSync(path.join(d,'intent-output.raw')):null));
    }
    reports.push(r);
  }
  return {kind:'experimental_cep_integrity',inference_verified:false,production_enforcement:false,
    authentic_failure:input.authentic_failure,canonical_memory:'not mounted',reports};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [command,dir,id,phase,output,metadata]=process.argv.slice(2);
  if(command==='prepare'&&dir&&!id)prepareDirectory(dir);
  else if(command==='freeze'&&metadata){const errors=freezeOutput(dir,id,phase,output,json(metadata));console.log(JSON.stringify({errors}));if(errors.length)process.exitCode=1;}
  else if(command==='audit'&&dir&&!id){const report=auditDirectory(dir);console.log(JSON.stringify(report,null,2));if(report.reports.some(r=>r.errors.length))process.exitCode=1;}
  else throw Error('Usage: prepare NEW_DIR | freeze DIR CASE intent|final RAW_OUTPUT METADATA | audit DIR');
}
