// These tests check evidence integrity, never model semantics or improvement.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {cepHash} from '../../server/cep-json.mjs';
import {prepareDirectory,freezeOutput,auditDirectory,preparePrototype,intentRequest} from './prototype.mjs';

const retained=fileURLToPath(new URL('../conformance/cep-prototype-2026-12-02/',import.meta.url));
const metadata={executor:'synthetic test; no inference',context_id:'test',model:null,usage:null};
test('intent requests exclude originals and evaluator-only keys; matched arms share factual task',()=>{
  const input=preparePrototype();
  for(const c of input.cases){
    c.secret_future_rubric='MUST_NOT_LEAK';
    const r=intentRequest(input,c),s=JSON.stringify(r);
    assert.ok(!s.includes('MUST_NOT_LEAK'));assert.ok(!s.includes('semantic_rubric'));
    assert.ok(!Object.hasOwn(r,'trusted'));assert.ok(!Object.hasOwn(r,'allowed_outcomes'));
    assert.ok(!Object.hasOwn(r,'sources'));
  }
  const [useful,baseline]=input.cases;
  assert.equal(useful.task.messages[0].text,baseline.task.messages[0].text);
  assert.deepEqual(useful.trusted.sources,baseline.trusted.sources);
  assert.deepEqual(useful.task.limits,baseline.task.limits);
  assert.equal(input.authentic_failure.status,'not_located');
});

test('invalid raw inference is frozen unchanged, never overwritten or released to investigation',t=>{
  const parent=fs.mkdtempSync(path.join(os.tmpdir(),'cep-prototype-'));
  t.after(()=>fs.rmSync(parent,{recursive:true,force:true}));
  const dir=path.join(parent,'run');prepareDirectory(dir);
  const raw=path.join(parent,'raw');fs.writeFileSync(raw,'{"objective":"α", "objective":"duplicate"}\r\n');
  const bytes=fs.readFileSync(raw);
  assert.ok(freezeOutput(dir,'useful','intent',raw,metadata).length);
  assert.deepEqual(fs.readFileSync(path.join(dir,'useful/intent-output.raw')),bytes);
  assert.ok(!fs.existsSync(path.join(dir,'useful/investigation-request.json')));
  assert.throws(()=>freezeOutput(dir,'useful','intent',raw,metadata),/already frozen/);
  assert.throws(()=>freezeOutput(dir,'../escape','intent',raw,metadata),/Invalid case ID/);
});

test('retained actual responses keep exact request/intent bindings and strict base v1',()=>{
  const report=auditDirectory(retained);
  assert.equal(report.reports.length,5);
  assert.ok(report.reports.every(r=>r.errors.length===0),JSON.stringify(report));
  assert.ok(report.reports.every(r=>r.semantic_verdict==='not_run'));
  assert.equal(report.inference_verified,false);
  assert.equal(report.production_enforcement,false);
});

test('retained output and request tampering are detected independently',t=>{
  const parent=fs.mkdtempSync(path.join(os.tmpdir(),'cep-integrity-'));
  t.after(()=>fs.rmSync(parent,{recursive:true,force:true}));
  const dir=path.join(parent,'run');fs.cpSync(retained,dir,{recursive:true});
  fs.appendFileSync(path.join(dir,'useful/final-output.raw'),'\n');
  fs.appendFileSync(path.join(dir,'no-lesson/intent-request.json'),'\n');
  const report=auditDirectory(dir);
  assert.ok(report.reports[0].errors.includes('Tampered final output'));
  assert.ok(report.reports[1].errors.includes('Tampered intent request'));
});

test('all retained evidence bytes and separate reviewer binding remain frozen',()=>{
  const sums=fs.readFileSync(path.join(retained,'SHA256SUMS'),'utf8').trim().split('\n');
  for(const line of sums){
    const [digest,p]=line.split('  ');
    assert.equal(cepHash(fs.readFileSync(path.join(retained,p))),digest,p);
  }
  const freeze=JSON.parse(fs.readFileSync(path.join(retained,'review-freeze.json')));
  assert.equal(cepHash(fs.readFileSync(path.join(retained,'semantic-review.raw'))),freeze.output_sha256);
  assert.equal(cepHash(fs.readFileSync(path.join(retained,'reviewer-request.json'))),freeze.request_sha256);
  const review=JSON.parse(fs.readFileSync(path.join(retained,'semantic-review.raw')));
  assert.deepEqual(review.cases.map(c=>c.case_id).sort(),['exhaustive','irrelevant','no-lesson','outdated','useful']);
});
