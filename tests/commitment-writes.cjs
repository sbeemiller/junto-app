const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..','private-preview');
const headers=['commitment_id','member_id','title','theme','target','unit','period_start','period_end','partner_id','status','notes','created_at','updated_at'];
const state={Members:[['member_id','display_name','google_email','active','role'],['owner','Owner','owner@example.test','true','owner'],['other','Other','other@example.test','true','member']],Commitments:[headers],ProgressLog:[['event_id','commitment_id','member_id','change','occurred_at','recorded_at','correction_of','note']],ChangeLog:[['change_id','actor_id','entity_type','entity_id','action','recorded_at']]};
const ids={Members:1,Commitments:2,ProgressLog:3,ChangeLog:4};let email='owner@example.test',writes=0,reads=0,releases=0,uuid=0,tick=0;
class TestDate extends Date{constructor(...args){super(...(args.length?args:[Date.UTC(2026,9,30,12,0,tick++)]));}}
const context={JUNTO_CONFIG:{ownerEmail:'owner@example.test',spreadsheetId:'test',writesEnabled:false},Date:TestDate,Session:{getActiveUser:()=>({getEmail:()=>email})},Utilities:{getUuid:()=> 'commitment-'+(++uuid)},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){releases++;}})},Sheets:{Spreadsheets:{Values:{batchGet(id,options){reads++;return {valueRanges:options.ranges.map(range=>({values:structuredClone(state[range.split("'")[1]]||[['record_id']])}))};}},get(){return {sheets:Object.entries(ids).map(([title,sheetId])=>({properties:{title,sheetId}}))};},batchUpdate({requests}){writes++;const cell=c=>c.userEnteredValue.numberValue??c.userEnteredValue.stringValue;for(const req of requests){if(req.appendCells){const r=req.appendCells;const name=Object.keys(ids).find(n=>ids[n]===r.sheetId);state[name].push(r.rows[0].values.map(cell));}else if(req.updateCells){const r=req.updateCells;const name=Object.keys(ids).find(n=>ids[n]===r.range.sheetId);state[name][r.range.startRowIndex]=r.rows[0].values.map(cell);}}}}}};
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'Code.gs'),'utf8')+'\n'+fs.readFileSync(path.join(root,'Commitments.gs'),'utf8'),context);
function call(name,payload){context.input=structuredClone(payload);return vm.runInContext(name+'(input)',context);}
const create={requestId:'create-request-1',title:'=Not a formula',theme:'Family',target:3,unit:'phone-free evenings',period_start:'2026-10-30',period_end:'2026-11-06',partner_id:'other',notes:'Listen and be present'};
assert.throws(()=>call('saveCommitment',create),/not been enabled/);assert.equal(reads,0);
context.JUNTO_CONFIG.writesEnabled=true;email='stranger@example.test';assert.throws(()=>call('saveCommitment',create),/only to its owner/);assert.equal(reads,0);email='owner@example.test';
let result=call('saveCommitment',create);assert.equal(writes,1);assert.equal(state.Commitments.length,2);assert.equal(state.ChangeLog.length,2);assert.equal(state.Commitments[1][2],'=Not a formula');
let c=result.collections.Commitments[0];const id=c.commitment_id;assert.equal(c.member_id,'owner');
call('saveCommitment',create);assert.equal(writes,1);assert.equal(state.Commitments.length,2);
function step(delta,requestId){const result=call('changeCommitmentProgress',{id,delta,expectedUpdatedAt:c.updated_at,requestId});if(!result.writeError)c=result.collections.Commitments[0];return result;}
const firstVersion=c.updated_at;step(1,'progress-request-1');assert.equal(state.ProgressLog.length,2);assert.equal(writes,2);
call('changeCommitmentProgress',{id,delta:1,expectedUpdatedAt:firstVersion,requestId:'progress-request-1'});assert.equal(writes,2);assert.equal(state.ProgressLog.length,2);
let invalid=call('changeCommitmentProgress',{id,delta:1,expectedUpdatedAt:firstVersion,requestId:'stale-request-1'});assert.match(invalid.writeError,/changed/);assert.equal(writes,2);
step(1,'progress-request-2');step(1,'progress-request-3');assert.equal(c.status,'completed');
invalid=step(1,'overflow-request-1');assert.match(invalid.writeError,/between zero/);
step(-1,'correction-request-1');assert.equal(c.status,'active');assert.equal(state.ProgressLog.at(-1)[3],-1);assert.equal(state.ProgressLog.length,5);
invalid=call('saveCommitment',{...create,id,expectedUpdatedAt:c.updated_at,target:1,requestId:'reduce-target-1'});assert.match(invalid.writeError,/below recorded progress/);
invalid=call('saveCommitment',{...create,id,expectedUpdatedAt:c.updated_at,period_end:'2026-02-30',requestId:'bad-date-request'});assert.match(invalid.writeError,/valid date/);
state.Commitments.push(['foreign','other','Someone else','',1,'time','','','','active','','','version']);invalid=call('changeCommitmentProgress',{id:'foreign',delta:1,expectedUpdatedAt:'version',requestId:'foreign-request-1'});assert.match(invalid.writeError,/only your own/);
const historyLength=state.ProgressLog.length;result=call('archiveCommitment',{id,expectedUpdatedAt:c.updated_at,requestId:'archive-request-1'});assert.equal(result.collections.Commitments.find(c=>c.commitment_id===id).status,'archived');assert.equal(state.ProgressLog.length,historyLength);
assert(releases>0);
console.log('Passed: write gate; owner/record authorization; create; retry deduplication; stale-edit rejection; bounded progress; corrections; target/date validation; archive retains history; literal text storage.');
