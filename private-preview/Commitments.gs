/** Write endpoints remain disabled until the owner approves the writable deployment. */
function writeConfig_() {
  const config = requireOwner_();
  if (config.writesEnabled !== true) throw new Error('Commitment saving has not been enabled by the owner yet.');
  return config;
}
function checkedText_(value, name, limit, required) {
  if (typeof value !== 'string') throw new Error('Invalid ' + name + '.');
  const text = value.trim();
  if ((required && !text) || text.length > limit) throw new Error('Check ' + name + '.');
  return text;
}
function checkedDate_(value) {
  if (!value) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value+'T00:00:00Z')) || new Date(value+'T00:00:00Z').toISOString().slice(0,10) !== value) throw new Error('Use a valid date.');
  return value;
}
function cell_(value) { return {userEnteredValue: typeof value === 'number' ? {numberValue:value} : {stringValue:String(value == null ? '' : value)}}; }
function progressTotal_(events, id) {
  return events.filter(e => e.commitment_id === id).reduce((total,e) => {
    const delta = Number(e.change); if (!Number.isInteger(delta)) throw new Error('A progress record needs review.');
    return total + delta;
  },0);
}
function mutateCommitment_(input, mode) {
  const config=writeConfig_();
  if (!input || typeof input !== 'object') throw new Error('Missing commitment details.');
  const requestId=checkedText_(input.requestId,'request ID',100,true);
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(requestId)) throw new Error('Invalid request ID.');
  const lock=LockService.getScriptLock(); lock.waitLock(20000);
  let submitted=false;
  try {
    const names=['Members','Commitments','ProgressLog','ChangeLog'];
    const result=Sheets.Spreadsheets.Values.batchGet(config.spreadsheetId,{ranges:names.map(n=>"'"+n+"'!A1:W"),valueRenderOption:'FORMATTED_VALUE'});
    const matrices={};const data={}; names.forEach((n,i)=>{matrices[n]=result.valueRanges[i].values||[];data[n]=recordsFromValues_(matrices[n]);});
    const actor=data.Members.find(m=>String(m.google_email).toLowerCase()===config.ownerEmail.toLowerCase()&&String(m.active).toLowerCase()==='true');
    if (!actor) throw new Error('Your active member record is missing.');
    const existingRequest=data.ChangeLog.find(e=>e.change_id===requestId);
    if (existingRequest) {
      if(existingRequest.actor_id!==actor.member_id || existingRequest.entity_type!=='commitment'||existingRequest.action!==mode||(input.id&&existingRequest.entity_id!==input.id))throw new Error('Request ID already in use.');
      submitted=true; return getSnapshot(); // Network retries must not duplicate a saved action.
    }
    const headers=['commitment_id','member_id','title','theme','target','unit','period_start','period_end','partner_id','status','notes','created_at','updated_at'];
    if(JSON.stringify(matrices.Commitments[0]?.slice(0,13))!==JSON.stringify(headers))throw new Error('Commitment columns have changed. Refresh the setup before saving.');
    if(JSON.stringify(matrices.ProgressLog[0]?.slice(0,8))!==JSON.stringify(['event_id','commitment_id','member_id','change','occurred_at','recorded_at','correction_of','note']))throw new Error('Progress columns have changed.');
    if(JSON.stringify(matrices.ChangeLog[0]?.slice(0,6))!==JSON.stringify(['change_id','actor_id','entity_type','entity_id','action','recorded_at']))throw new Error('History columns have changed.');
    const current=input.id?data.Commitments.find(c=>c.commitment_id===input.id):null;
    if(input.id&&!current)throw new Error('Commitment not found. Refresh and try again.');
    if(current&&current.member_id!==actor.member_id)throw new Error('You can change only your own commitments.');
    if(current&&input.expectedUpdatedAt!==current.updated_at)throw new Error('This commitment changed. Refresh before saving.');
    const now=new Date().toISOString(); const id=current?current.commitment_id:Utilities.getUuid();
    let item=current?Object.assign({},current):{commitment_id:id,member_id:actor.member_id,created_at:now};
    let total=progressTotal_(data.ProgressLog,id);let event=null;
    if(mode==='save') {
      if(current?.status==='archived')throw new Error('Archived commitments are kept as history. Create a new commitment to start again.');
      item.title=checkedText_(input.title,'title',120,true);item.theme=checkedText_(input.theme,'theme',80,false);
      item.unit=checkedText_(input.unit,'unit',40,true);item.notes=checkedText_(input.notes,'notes',1000,false);
      const target=Number(input.target);if(!Number.isInteger(target)||target<1||target>100)throw new Error('Target must be a whole number from 1 to 100.');
      if(target<total)throw new Error('Target cannot be below recorded progress. Correct progress first.');item.target=target;
      item.period_start=checkedDate_(input.period_start);item.period_end=checkedDate_(input.period_end);
      if(item.period_end&&item.period_start&&item.period_end<item.period_start)throw new Error('End date must be on or after the start date.');
      item.partner_id=checkedText_(input.partner_id,'partner',100,false);
      if(item.partner_id&&!data.Members.some(m=>m.member_id===item.partner_id&&m.member_id!==actor.member_id&&m.active.toLowerCase()==='true'))throw new Error('Choose an active accountability partner or leave it blank.');
      item.status=total>=target?'completed':'active';
    } else if(mode==='progress') {
      if(!current||current.status==='archived')throw new Error('Choose an active commitment.');
      const delta=Number(input.delta);if(![1,-1].includes(delta))throw new Error('Progress changes must be one step.');
      if(total+delta<0||total+delta>Number(item.target))throw new Error('Progress must stay between zero and the target.');
      total+=delta;item.status=total>=Number(item.target)?'completed':'active';
      event=[requestId,id,actor.member_id,delta,now,now,'',delta<0?'Progress correction':'Progress added'];
    } else if(mode==='archive') {
      if(!current)throw new Error('Commitment not found.');item.status='archived';
    } else throw new Error('Unsupported action.');
    item.updated_at=now;
    const meta=Sheets.Spreadsheets.get(config.spreadsheetId,{fields:'sheets.properties(sheetId,title)'});
    const ids={};meta.sheets.forEach(s=>{ids[s.properties.title]=s.properties.sheetId;});
    const append=(name,values)=>({appendCells:{sheetId:ids[name],rows:[{values:values.map(cell_)}],fields:'userEnteredValue'}});
    const requests=[]; const values=headers.map(h=>item[h]||'');
    if(current){const index=matrices.Commitments.findIndex(row=>row[0]===id);requests.push({updateCells:{range:{sheetId:ids.Commitments,startRowIndex:index,endRowIndex:index+1,startColumnIndex:0,endColumnIndex:13},rows:[{values:values.map(cell_)}],fields:'userEnteredValue'}});}else requests.push(append('Commitments',values));
    if(event)requests.push(append('ProgressLog',event));
    requests.push(append('ChangeLog',[requestId,actor.member_id,'commitment',id,mode,now]));
    submitted=true;
    Sheets.Spreadsheets.batchUpdate({requests:requests},config.spreadsheetId);
    return getSnapshot();
  } catch(error) {
    if(!submitted)return {writeError:error.message};
    throw error;
  } finally {lock.releaseLock();}
}
function saveCommitment(input) { return mutateCommitment_(input,'save'); }
function changeCommitmentProgress(input) { return mutateCommitment_(input,'progress'); }
function archiveCommitment(input) { return mutateCommitment_(input,'archive'); }
