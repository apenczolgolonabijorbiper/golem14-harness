// Offline contract-package checks. No CEP engine/host implementation is exercised.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {schemaErrors} from '../../server/memory-model.mjs';
import {cognitiveCapabilities} from '../../server/cognitive-task.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const read=p=>fs.readFileSync(path.join(root,p));
const json=p=>JSON.parse(read(p));
const hash=b=>createHash('sha256').update(b).digest('hex');
const fixtures=json('cognition/cep/fixtures.json');
const inventory=json('cognition/cep/contract.json');
const common=json('schemas/cep-common.schema.json');
// Resolve only the declared local definitions for the existing bounded checker.
// This helper is not a general JSON Schema loader or runtime CEP validator.
function bundle(p){
  const schema=json(p);
  function local(value){
    if(Array.isArray(value))return value.map(local);
    if(!value||typeof value!=='object')return value;
    if(value.$ref){
      assert.match(value.$ref,/^cep-common\.schema\.json#\/\$defs\/[a-z_]+$/);
      assert.ok(common.$defs[value.$ref.split('/').at(-1)]);
      return {$ref:value.$ref.replace('cep-common.schema.json','')};
    }
    return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,local(v)]));
  }
  return {...local(schema),$defs:local(common.$defs)};
}
function strictObjects(schema){
  if(Array.isArray(schema))return schema.forEach(strictObjects);
  if(!schema||typeof schema!=='object')return;
  if(schema.type==='object'){
    assert.equal(schema.additionalProperties,false);
    assert.deepEqual([...schema.required].sort(),Object.keys(schema.properties).sort());
  }
  Object.values(schema).forEach(strictObjects);
}

test('CEP contract inventory pins every supplied artifact and strict base schema',()=>{
  assert.equal(inventory.status,'validators_implemented_bindings_inactive');
  assert.equal(inventory.contract_version,fixtures.contract_version);
  for(const [p,digest] of Object.entries(inventory.files))assert.equal(hash(read(p)),digest,p);
  for(const [p,digest] of Object.entries(inventory.base_schema_sha256))assert.equal(hash(read(p)),digest,p);
  for(const p of fs.readdirSync(path.join(root,'schemas')).filter(p=>p.startsWith('cep-'))){
    assert.ok(inventory.files['schemas/'+p],p);strictObjects(json('schemas/'+p));
  }
  for(const p of fs.readdirSync(path.join(root,'cognition/cep'))){
    if(!['contract.json','contract.test.mjs'].includes(p))assert.ok(inventory.files['cognition/cep/'+p],p);
  }
  assert.ok(!cognitiveCapabilities.includes('cognitive-execution-v1'));
  const profile=json('cognition/cep/profile.json');
  assert.equal(profile.active_by_default,false);assert.equal(profile.profile_version,'1.0.0');
  assert.ok(profile.types.includes('CognitiveSystem'));
});

test('all CEP record shapes have valid synthetic examples; invalid shapes fail closed',()=>{
  const covered=new Set();
  for(const sample of fixtures.valid_shapes){
    covered.add(sample.schema);
    assert.deepEqual(schemaErrors(sample.value,bundle(sample.schema)),[],sample.id);
  }
  for(const sample of fixtures.invalid_shapes){
    assert.ok(schemaErrors(sample.value,bundle(sample.schema)).length,sample.id+': '+sample.reason);
  }
  const intentSchema=json('schemas/cep-intent.schema.json');
  const {
    $schema: ignoredDialect, $id: ignoredIdentity, title: ignoredTitle, ...intentShape
  }=intentSchema;
  const milestoneIntent=json('schemas/cep-milestone.schema.json').anyOf
    .find(branch=>branch.properties.stage.const==='IntentFormation')
    .properties.details.properties.intent;
  assert.deepEqual(milestoneIntent,intentShape,'embedded intent must match its standalone schema');
  const schemas=Object.keys(inventory.files).filter(p=>p.startsWith('schemas/cep-')&&!p.endsWith('common.schema.json'));
  assert.deepEqual([...covered].sort(),schemas.sort());
});

test('exact UTF-8 vectors retain line endings, Unicode and submission hash coverage',()=>{
  for(const v of fixtures.byte_vectors){assert.equal(Buffer.byteLength(v.utf8),v.byte_length);assert.equal(hash(v.utf8),v.sha256);}
  assert.equal(new Set(fixtures.byte_vectors.map(v=>v.sha256)).size,3);
  const vector=fixtures.submission_vector;
  const netstrings=values=>values.map(v=>`${Buffer.byteLength(v)}:${v},`).join('');
  assert.equal(netstrings(vector.values),vector.netstrings_utf8);
  assert.equal(hash(vector.netstrings_utf8),vector.sha256);
  for(const output of vector.outputs){
    const bytes=vector.output_payloads[output.path];
    assert.equal(hash(bytes),output.sha256);assert.equal(Buffer.byteLength(bytes),output.byte_length);
  }
  const sortedOutputs=[...vector.outputs].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  assert.deepEqual(vector.values.slice(13),[
    String(sortedOutputs.length),
    ...sortedOutputs.flatMap(o=>[o.slot_id,o.path,String(o.revision),o.sha256,String(o.byte_length)]),
  ],'submission vector must bind all actual output metadata in ASCII path order');
  for(let i=0;i<vector.values.length;i++){
    const changed=[...vector.values];changed[i]+='x';assert.notEqual(hash(netstrings(changed)),vector.sha256,'field '+i);
  }
});

test('recovery usage can report elapsed time above the finite deadline budget',()=>{
  const limit=common.$defs.limits.properties.elapsed_ms.maximum;
  const sample=fixtures.valid_shapes.find(s=>s.id==='status-after-downtime');
  assert.ok(sample.value.usage.elapsed_ms>limit);
  assert.equal(sample.value.cep_state,'interrupted');
  assert.equal(sample.value.stop_reason,'expired');
  assert.deepEqual(schemaErrors(sample.value,bundle(sample.schema)),[]);
  const unsafe=structuredClone(sample.value);
  unsafe.usage.elapsed_ms=Number.MAX_SAFE_INTEGER+1;
  assert.ok(schemaErrors(unsafe,bundle(sample.schema)).length);
});

test('transition table covers every stage, bounded return and stop event without runnable claims',()=>{
  const machine=json('cognition/cep/transitions.json');
  const stages=['Orientation','IntentFormation','Investigation','Execution','Evaluation','Reflection','Consolidation'];
  assert.deepEqual(machine.stages,stages);
  const rows=new Map(machine.rows.map(r=>[r.from,r.to]));
  assert.equal(rows.size,8);assert.deepEqual(rows.get(null),['Orientation']);
  for(let i=0;i<stages.length-1;i++)assert.ok(rows.get(stages[i]).includes(stages[i+1]));
  assert.deepEqual(rows.get('Consolidation'),[]);
  assert.deepEqual(Object.keys(machine.not_applicable).sort(),['Consolidation','Execution']);
  for(const from of machine.intent_return_from)assert.ok(rows.get(from).includes('IntentFormation'));
  assert.equal(new Set(fixtures.planned_deterministic_cases.map(c=>c.id)).size,fixtures.planned_deterministic_cases.length);
  assert.ok(fixtures.planned_deterministic_cases.every(c=>c.status==='designed_not_run'));
});
