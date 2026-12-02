// Independent volatile acceptance host for public CEP/base contracts. No Chelm,
// Shem, graph files, inference or production crash-durability claim.
import {isDeepStrictEqual as equal} from 'node:util';
import {createCognitiveSession} from '../../server/cognitive-task.mjs';
import {cepHash,cepRequire as require,parseCepJson} from '../../server/cep-json.mjs';
import {validateCepInputs,validateCepMilestone,validateCepReport,checkCepShape,
  cepReference,cepOutput,cepSubmissionDigest,inspectCepHistory} from '../../server/cognitive-execution.mjs';

export function createCepTestHost(input,{now=()=>Date.parse(input.descriptor.created_at),persist=()=>{},authorize=()=>true,current=()=>({})}={}) {
  const view=input.view;
  input=structuredClone({...input,view:undefined});
  const descriptorUtf8=JSON.stringify(input.descriptor),orientationUtf8=JSON.stringify({...input.orientation,descriptor_sha256:cepHash(descriptorUtf8)});
  const validated=validateCepInputs({...input,descriptorUtf8,orientationUtf8});
  const {descriptor:d,orientation:o}=validated;
  const instance=d.scope.binding.instance_id,clone=structuredClone;
  const record=(kind,id,utf8)=>({kind,id,utf8,instance_id:instance,delivered:true});
  let state={history:[],records:[...input.records,record('orientation',o.orientation_id,orientationUtf8)],replay:[],openRound:null,
    cep_state:'active',stop_reason:null,outputs:[],final:null,executionResultHash:null,
    usage:Object.fromEntries(Object.keys(d.limits).map(k=>[k,0]))};
  state.usage.orientation_records=o.records.length;state.usage.orientation_bytes=Buffer.byteLength(orientationUtf8);
  const base=createCognitiveSession(input.task,view??{binding:d.scope.binding,pending_count:0,async context(){throw Error('No context provider configured');}},{now:()=>now()-Date.parse(d.created_at)});
  const commit=next=>{try{persist(clone(next));}catch{require(false,'persistence_unavailable');}state=next;};
  const env=(s=state)=>({...validated,orientationUtf8,task:input.task,records:s.records,history:s.history,openRound:s.openRound,
    result:s.outputs.find(x=>x.meta.path==='result.json')?.value,learning:s.outputs.find(x=>x.meta.path==='learning.json')?.value,
    learningUtf8:s.outputs.find(x=>x.meta.path==='learning.json')?.utf8,outputs:s.outputs.map(x=>x.meta),trusted:base.receipt(),
    cep_state:s.cep_state,stop_reason:s.stop_reason,operationalFollowUps:input.operationalFollowUps??[],budgetReferences:input.budgetReferences??[]});
  function access(scope) {require(authorize(scope),'unauthorized');require(equal(scope,d.scope),'binding_mismatch');}
  function refresh(s){
    s.usage.elapsed_ms=Math.max(s.usage.elapsed_ms,now()-Date.parse(d.created_at));
    const c=current();let reason=null;
    if(c.authority_reference&&c.authority_reference!==d.authority_reference)reason='stale_authority';
    else if(c.guidance_id&&c.guidance_id!==d.scope.binding.guidance_id)reason='stale_guidance';
    else if(c.snapshot_id&&c.snapshot_id!==d.scope.binding.snapshot_id)reason='stale_snapshot';
    else if(c.task_revision&&c.task_revision!==d.scope.task_revision)reason='cancelled';
    else if(c.cancelled)reason='cancelled';
    else if(now()>=Date.parse(d.deadline)||s.usage.elapsed_ms>=d.limits.elapsed_ms)reason='expired';
    if(reason&&!s.final){s.cep_state='interrupted';s.stop_reason=reason;}
  }
  function active(s){refresh(s);if(s.cep_state!=='active'){
    commit(s);require(false,['stale_authority','stale_guidance','stale_snapshot'].includes(s.stop_reason)?s.stop_reason:'work_inactive');
  }}
  function reserve(s,counters){
    for(const [k,n] of Object.entries(counters))if(s.usage[k]+n>d.limits[k]){s.cep_state='interrupted';s.stop_reason='budget';commit(s);require(false,'budget_exceeded',k);}
    for(const [k,n] of Object.entries(counters))s.usage[k]+=n;
  }
  const api={
    inputs(){return clone({...validated,descriptorUtf8,orientationUtf8});},
    environment(){return clone(env());},
    inventory(){return clone(state.records);},
    history(){return clone(state.history);},
    status(scope=d.scope){
      access(scope);const s=clone(state);refresh(s);commit(s);const h=inspectCepHistory(s.history,env(s));
      return checkCepShape('status',{protocol_version:1,scope,descriptor_sha256:validated.descriptor_sha256,revision:s.history.length,
        cep_state:s.cep_state,stop_reason:s.stop_reason,current_intent:h.currentIntent?cepReference('intent',h.currentIntent.intent_id,JSON.stringify(h.currentIntent)):null,
        intent_revision:h.currentIntent?.intent_revision??0,accepted_receipts:h.accepted.map(a=>a.reference),invalidated_receipts:h.invalidated,usage:s.usage,
        final_receipt:s.final?cepReference('host_receipt',s.final.value.receipt_id,s.final.utf8):null});
    },
    beginRound(scope=d.scope){
      access(scope);const s=clone(state);active(s);const h=inspectCepHistory(s.history,env(s));
      require(['IntentFormation','Investigation'].includes(h.stage)&&s.openRound===null,'intent_invalid');
      reserve(s,{investigation_rounds:1});base.beginRound();s.openRound=s.usage.investigation_rounds;commit(s);return s.openRound;
    },
    async context(options,scope=d.scope){
      access(scope);const s=clone(state);active(s);require(s.openRound!==null,'intent_invalid');
      const bundle=await base.context(options);const next=clone(state);
      for(const claim of bundle.claims)if(!next.records.some(r=>r.kind==='claim'&&r.id===claim.id))next.records.push(record('claim',claim.id,JSON.stringify(claim)));
      commit(next);return bundle;
    },
    async source(id,options,scope=d.scope){
      access(scope);const s=clone(state);active(s);require(s.openRound!==null,'intent_invalid');
      const value=await base.source(id,options);const next=clone(state);
      next.records.push(record('source',id,value.text));commit(next);return value;
    },
    stage(path,utf8,revision=1,scope=d.scope){
      access(scope);const s=clone(state);refresh(s);require(!s.final,'submission_frozen');
      require(s.cep_state==='active'||s.cep_state==='completed'||input.allowPartialOutput===true,'work_inactive');
      const slot=d.issued_slots.find(x=>x.path===path);require(slot,'slot_invalid');
      const old=s.outputs.find(x=>x.meta.path===path);require(revision===(old?.meta.revision??0)+1,'slot_invalid');
      const value=parseCepJson(utf8,1048576),meta=cepOutput(slot,revision,utf8);
      if(path==='result.json'&&s.executionResultHash)require(meta.sha256===s.executionResultHash,'output_binding_mismatch');
      if(path==='learning.json'&&inspectCepHistory(s.history,env(s)).stage==='Consolidation')require(old&&meta.sha256===old.meta.sha256,'output_binding_mismatch');
      s.outputs=s.outputs.filter(x=>x.meta.path!==path);s.outputs.push({meta,utf8,value});s.outputs.sort((a,b)=>a.meta.path<b.meta.path?-1:1);commit(s);return clone(meta);
    },
    milestone(request,scope=d.scope){
      access(scope);checkCepShape('request',request);require(request.operation==='cep-milestone','invalid_shape');access(request.scope);
      const old=state.replay.find(x=>x.request.request_id===request.request_id);
      if(old){require(equal(old.request,request),'idempotency_conflict');if(old.error)require(false,old.error);return clone(old.receipt);}
      const s=clone(state);active(s);reserve(s,{milestone_requests:1,milestone_bytes:Buffer.byteLength(request.payload_utf8)});
      try{
        require(request.expected_revision===s.history.length,'revision_conflict');
        require(cepHash(request.payload_utf8)===request.payload_sha256,'payload_hash_mismatch');
        const m=validateCepMilestone(request.payload_utf8,s.history,env(s));
        reserve(s,{stage_events:1,...(m.stage==='IntentFormation'?{intent_revisions:1}:{}),...(m.stage==='Reflection'?{reflection_bytes:Buffer.byteLength(request.payload_utf8)}:{})});
        const h=inspectCepHistory(s.history,env(s));
        const invalidated=m.stage==='IntentFormation'?h.accepted.filter(a=>a.stage!=='Orientation'&&!h.invalidated.some(r=>equal(r,a.reference))).map(a=>a.reference):[];
        const receipt=checkCepShape('receipt',{protocol_version:1,scope:d.scope,receipt_id:`${d.scope.episode_id}-receipt-${s.history.length+1}`,revision:s.history.length+1,
          previous_receipt:h.prior,descriptor_sha256:validated.descriptor_sha256,accepted_at:new Date(now()).toISOString(),usage:clone(s.usage),kind:'milestone',request_id:request.request_id,
          payload_sha256:request.payload_sha256,milestone_sha256:request.payload_sha256,stage:m.stage,intent_revision:m.intent_revision,invalidated_receipts:invalidated});
        const receiptUtf8=JSON.stringify(receipt);s.history.push({payload_utf8:request.payload_utf8,receipt_utf8:receiptUtf8});
        s.records.push(record('host_receipt',receipt.receipt_id,receiptUtf8),record('milestone',m.milestone_id,request.payload_utf8));
        if(m.stage==='IntentFormation'){
          s.records.push(record('intent',m.details.intent.intent_id,JSON.stringify(m.details.intent)));
          s.executionResultHash=null;
        }
        if(m.stage==='Investigation')s.openRound=null;
        if(m.stage==='Execution')s.executionResultHash=env(s).outputs.find(x=>x.path==='result.json')?.sha256??null;
        if(m.stage==='Consolidation'){
          s.cep_state='completed';s.stop_reason='missing_evidence';
          for(const a of m.details.candidate_artifacts)s.records.push(record('candidate',a.candidate_id,a.payload_utf8));
        }
        s.replay.push({request:clone(request),receipt});commit(s);return clone(receipt);
      }catch(e){if(e.code==='persistence_unavailable'||state.cep_state!=='active')throw e;
        s.replay.push({request:clone(request),error:e.code??'invalid_shape'});commit(s);throw e;}
    },
    interrupt(reason,scope=d.scope){access(scope);require(['cancelled','budget','missing_evidence','expired','memory_unavailable'].includes(reason),'invalid_shape');const s=clone(state);require(!s.final,'submission_frozen');s.cep_state='interrupted';s.stop_reason=reason;commit(s);},
    submit(submissionId,scope=d.scope){
      access(scope);const s=clone(state);refresh(s);const e=env(s),h=inspectCepHistory(s.history,e);
      const auditUtf8=s.final?.auditUtf8??JSON.stringify(e.trusted),digest=cepSubmissionDigest({...e,scope:d.scope,last_receipt_sha256:h.prior?.sha256??'',audit_sha256:cepHash(auditUtf8)});
      if(s.final){require(s.final.value.submission_id===submissionId&&s.final.value.submission_digest===digest,'submission_frozen');return clone(s.final.value);}
      require(!['stale_authority','stale_guidance','stale_snapshot'].includes(s.stop_reason),'work_inactive');
      require(s.cep_state==='completed'||input.allowPartialOutput&&s.cep_state==='interrupted','work_inactive');
      for(const slot of d.issued_slots.filter(x=>x.required))require(s.outputs.some(x=>x.meta.slot_id===slot.slot_id),'slot_invalid');
      const report=s.outputs.find(x=>x.meta.path==='execution.json');validateCepReport(report.utf8,s.history,e);
      s.usage.report_bytes=Buffer.byteLength(report.utf8);s.usage.candidate_bytes=(h.accepted.at(-1)?.milestone.details.candidate_artifacts??[]).reduce((n,a)=>n+Buffer.byteLength(a.payload_utf8),0);
      const r=checkCepShape('receipt',{protocol_version:1,scope:d.scope,receipt_id:`${d.scope.episode_id}-final`,revision:s.history.length,previous_receipt:h.prior,
        descriptor_sha256:validated.descriptor_sha256,accepted_at:new Date(now()).toISOString(),usage:s.usage,kind:'execution',submission_id:submissionId,submission_digest:digest,
        outputs:e.outputs,read_receipts:[],cep_state:s.cep_state,stop_reason:s.stop_reason,task_state:'needs_input',learning_state:'none',evaluation_state:'not_evaluated',checkpoint_state:'retained_episode'});
      const utf8=JSON.stringify(r);s.final={value:r,utf8,auditUtf8};s.records.push(record('host_receipt',r.receipt_id,utf8));commit(s);return clone(r);
    },
    finalEnvironment(){return clone({...env(),auditUtf8:state.final?.auditUtf8});},
  };
  return api;
}
