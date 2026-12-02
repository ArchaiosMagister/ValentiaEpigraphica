'use strict';
globalThis.VE_COMP=(()=>{
 const schools={veles:'IES Veles e Vents',om:'IES L’Om'}, activities=[...VE_DATA.items,VE_DATA.recap];
 const total=activities.reduce((n,x)=>n+x.questions.length,0);
 const signature=list=>{
  const bank=JSON.stringify(list.map(x=>[x.id,x.questions.map(q=>[q.text,q.options,q.correct])]));
  let h=2166136261;for(let i=0;i<bank.length;i++)h=Math.imul(h^bank.charCodeAt(i),16777619);
  return (h>>>0).toString(36);
 };
 const fingerprint=signature(activities);
 const banks=new Map();
 for(const dataset of [globalThis.VE_CURRENT_DATA||VE_DATA,globalThis.VE_LEGACY_DATA].filter(Boolean)){
  const list=[...dataset.items,dataset.recap];banks.set(signature(list),list);
 }
 const alphabet='ACDEFHJKMNPQRTUVWXY3479';
 function codeFor(school,code){
  if(typeof code!=='string'||!Object.hasOwn(schools,school))return false;
  const prefix=school==='veles'?'V':'M';
  // Preserve registrations and encrypted backups from the previous release.
  return new RegExp('^'+prefix+'['+alphabet+']{7}$').test(code)||new RegExp('^'+(school==='veles'?'V':'O')+'-[A-F0-9]{12}$').test(code);
 }
 function makeCode(school){
  if(!Object.hasOwn(schools,school))throw Error('Centro inválido.');
  let code=school==='veles'?'V':'M';
  const limit=256-256%alphabet.length;
  while(code.length<8){const n=crypto.getRandomValues(new Uint8Array(1))[0];if(n<limit)code+=alphabet[n%alphabet.length];}
  return code;
 }
 const namesKey=names=>JSON.stringify(names.map(n=>n.toLocaleLowerCase('es')).sort());
 function optionOrder(code,id,index,n){
  let seed=2166136261;for(const ch of code+':'+id+':'+index)seed=Math.imul(seed^ch.charCodeAt(0),16777619);
  const order=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;const j=(seed>>>0)%(i+1);[order[i],order[j]]=[order[j],order[i]];}
  return order;
 }
 function group(g){
  if(!g||!codeFor(g.school,g.code)||typeof g.id!=='string'||!/^[a-f0-9-]{36}$/.test(g.id)||!Array.isArray(g.names)||g.names.length<1||g.names.length>6)return null;
  if(g.names.some(n=>typeof n!=='string'))return null;
  const names=g.names.map(n=>n.trim().replace(/\s+/g,' ').normalize('NFC'));
  if(names.some(n=>!n||n.length>40||/[\u0000-\u001f\u007f]/.test(n)))return null;
  return {id:g.id,school:g.school,names,code:g.code,...(g.qr===true?{qr:true}:{})};
 }
 function validate(r){
  const g=group(r);
  const list=banks.get(r?.bank);
  if(!g||!list||!Array.isArray(r.first)||r.first.length!==list.reduce((n,x)=>n+x.questions.length,0))throw Error('Resultado inválido o de otra versión.');
  let i=0,score=0;for(const x of list)for(const q of x.questions){const v=r.first[i++];if(!Number.isInteger(v)||v<0||v>=q.options.length)throw Error('Respuestas inválidas.');score+=Number(v===q.correct);}
  return {...g,bank:r.bank,first:r.first.slice(),score};
 }
 // Compact ASCII envelope: QR density stays manageable even with six long,
 // accented names. The old percent-encoded VE2 results remain readable.
 function pack(value){
  const bytes=new TextEncoder().encode(JSON.stringify(value));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 }
 function unpack(value){
  if(!/^[A-Za-z0-9_-]+$/.test(value))throw Error('Código inválido.');
  const raw=atob(value.replace(/-/g,'+').replace(/_/g,'/'));
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0))));
 }
 function encode(g,records){
  const first=activities.flatMap(x=>x.questions.map((q,i)=>records[x.id]?.first?.[i]));
  const r=validate({...g,bank:fingerprint,first});delete r.score;
  return 'VE3:'+pack(r);
 }
 function decode(code){
  if(typeof code!=='string'||code.length>5000)throw Error('No es un QR de Valentia Epigraphica.');
  if(code.startsWith('VE3:'))return validate(unpack(code.slice(4)));
  if(code.startsWith('VE2:'))return validate(JSON.parse(decodeURIComponent(code.slice(4))));
  throw Error('No es un QR de resultados de Valentia Epigraphica.');
 }
 function encodeRegistration(g){
  const valid=group(g);
  if(!valid||!valid.qr)throw Error('Inscripción inválida.');
  return 'VE-R1:'+pack(valid);
 }
 function decodeRegistration(value){
  if(typeof value!=='string'||value.length>5000||!value.startsWith('VE-R1:'))throw Error('No es un QR de inscripción. Escanea el QR que aparece antes del recorrido.');
  const valid=group(unpack(value.slice(6)));
  if(!valid||!valid.qr)throw Error('Inscripción inválida.');
  return valid;
 }
 function admitRegistration(roster,g,sealed=false){
  if(sealed)throw Error('El registro está cerrado.');
  const valid=group(g);
  if(!valid||!valid.qr)throw Error('Inscripción inválida.');
  if(roster.some(x=>x.code===valid.code||x.id===valid.id||x.school===valid.school&&namesKey(x.names)===namesKey(valid.names)))throw Error('Este grupo ya está registrado o su código coincide con otro.');
  return valid;
 }
 function admit(roster,records,r,closed=false){
  if(closed)throw Error('La clasificación está cerrada.');
  const entry=roster.find(g=>g.code===r.code);
  if(!entry||entry.school!==r.school)throw Error('Código de inscripción desconocido o centro incorrecto.');
  if(namesKey(entry.names)!==namesKey(r.names))throw Error('Los nombres no coinciden con el registro docente.');
  if(entry.qr&&(!r.qr||entry.id!==r.id))throw Error('El identificador no coincide con el QR de inscripción.');
  if(records.some(g=>g.code===r.code||g.id===r.id))throw Error('Este grupo ya ha entregado su resultado.');
  if(records.some(x=>x.bank!==r.bank))throw Error('No se pueden mezclar resultados de cuestionarios distintos. Usa una jornada por versión.');
  return r;
 }
 function ranks(records){
  if(new Set(records.map(x=>x.bank)).size>1)throw Error('La clasificación contiene cuestionarios distintos.');
  const groups=records.map(validate).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
  const institutes=Object.entries(schools).map(([id,name])=>{const list=groups.filter(g=>g.school===id);return {id,name,count:list.length,pupils:list.reduce((n,g)=>n+g.names.length,0),sum:list.reduce((n,g)=>n+g.score,0)};}).sort((a,b)=>!a.count&&!b.count?0:!a.count?1:!b.count?-1:b.sum*a.count-a.sum*b.count);
  return {groups,institutes};
 }
 const mode=g=>g.names.length===1?'individual':'group';
 // A tied block is never split arbitrarily to award a distinction.
 // If the block crosses the four-name limit, omit that block entirely.
 function individualHonours(sorted){
  const shown=[];let i=0;
  while(i<sorted.length&&i<4){let end=i+1;while(end<sorted.length&&sorted[end].score===sorted[i].score)end++;
   if(end>4)return {shown,cutoffTie:true};
   shown.push(...sorted.slice(i,end));i=end;
  }
  return {shown,cutoffTie:false};
 }
 function modeRanks(records,roster=records){
  if(new Set(records.map(x=>x.bank)).size>1)throw Error('La clasificación contiene cuestionarios distintos.');
  return ['group','individual'].filter(m=>roster.some(g=>mode(g)===m)||records.some(g=>mode(g)===m)).map(m=>({mode:m,roster:roster.filter(g=>mode(g)===m),...ranks(records.filter(g=>mode(g)===m))}));
 }
 return {schools,total,group,validate,encode,decode,ranks,mode,modeRanks,individualHonours,codeFor,makeCode,namesKey,optionOrder,admit,encodeRegistration,decodeRegistration,admitRegistration,fingerprint};
})();