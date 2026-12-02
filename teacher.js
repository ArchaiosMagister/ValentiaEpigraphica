'use strict';
const C=VE_COMP,key='ve-teacher-vault-v1',$=id=>document.getElementById(id),status=(m,kind='')=>{const el=$('teacher-status');el.textContent=m;el.dataset.kind=kind;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const empty=()=>({roster:[],records:[],excluded:[],sealed:false,closed:false});
const pending=s=>s.roster.length-s.records.length-s.excluded.length;
const canClose=s=>s.sealed&&!s.closed&&s.records.length>0&&pending(s)===0;
let session=empty(), storedRaw=null, vaultKey=null, salt=null, unlocked=false, busy=false, lockPending=false, epoch=0, idleTimer=null, lastActivity=0;
let loadFailed=false,pendingRegistration=null;
function clearRegistration(){
 pendingRegistration=null;$('registration-preview').textContent='';$('registration-confirmation').hidden=true;
}
const idleMs=5*60*1000;
const backupMarkerKey='ve-teacher-last-backup-v1';
function backupMarker(raw){try{const envelope=JSON.parse(raw);return envelope.salt+':'+envelope.iv;}catch{return null;}}
function renderBackupStatus(){
 const el=$('backup-status');if(!unlocked||!storedRaw){el.textContent='';return;}
 let current=false;try{const marker=backupMarker(storedRaw);current=!!marker&&localStorage.getItem(backupMarkerKey)===marker;}catch{}
 el.dataset.state=current?'current':'pending';
 el.textContent=current?'Se solicitó descargar una copia cifrada de los datos actuales. Comprueba que se guardó.':'Hay datos sin copia cifrada solicitada. Guarda una copia antes de continuar o cerrar la jornada.';
}
function checkSession(raw){
 if(!raw||!Array.isArray(raw.roster)||!Array.isArray(raw.records)||typeof raw.sealed!=='boolean'||typeof raw.closed!=='boolean')throw Error('Copia inválida.');
 const roster=raw.roster.map(g=>{const v=C.group(g);if(!v)throw Error('Grupo inválido.');return v;});
 const records=raw.records.map(C.validate);
 if(new Set(roster.map(g=>g.code)).size!==roster.length||new Set(roster.map(g=>g.id)).size!==roster.length||new Set(roster.map(g=>g.school+':'+C.namesKey(g.names))).size!==roster.length)throw Error('Registro duplicado.');
 const source=raw.excluded===undefined?[]:raw.excluded;
 if(!Array.isArray(source))throw Error('Incidencias inválidas.');
 const excluded=source.map(x=>{
  if(!x||!roster.some(g=>g.code===x.code)||typeof x.reason!=='string'||!x.reason.trim()||x.reason.length>300||typeof x.at!=='string'||!Number.isFinite(Date.parse(x.at))||records.some(r=>r.code===x.code))throw Error('Incidencia inválida.');
  return {code:x.code,reason:x.reason.trim(),at:x.at};
 });
 if(new Set(excluded.map(x=>x.code)).size!==excluded.length||((records.length||excluded.length)&&!raw.sealed)||(raw.sealed&&!roster.length)||(raw.closed&&(!raw.sealed||!records.length||records.length+excluded.length!==roster.length)))throw Error('Estado inválido.');
 const accepted=[];for(const r of records){C.admit(roster,accepted,r);accepted.push(r);}
 return {roster,records,excluded,sealed:raw.sealed,closed:raw.closed};
}
function loginStatus(m){$('login-status').textContent=m;}
function showLogin(){
 $('teacher-private').hidden=true;$('teacher-login').hidden=false;
 $('teacher-password').value='';$('confirm-password').value='';$('restore-vault').value='';
 try{storedRaw=localStorage.getItem(key);loadFailed=false;}
 catch{loadFailed=true;loginStatus('El almacenamiento local no está disponible. No se pueden guardar datos docentes.');}
 const exists=storedRaw!==null;
 $('login-title').textContent=exists?'Desbloquear área del profesor':'Configurar área del profesor';
 $('login-help').textContent=exists?'Introduce la contraseña para descifrar el registro y los resultados.':'Elige una contraseña de al menos 12 caracteres y consérvala. No hay recuperación. También puedes restaurar una copia cifrada.';
 $('confirm-password-wrap').hidden=exists;$('restore-wrap').hidden=exists;
 $('unlock').textContent=exists?'Desbloquear':'Continuar';$('unlock').disabled=loadFailed||!crypto.subtle;
 if(!crypto.subtle)loginStatus('Se necesita HTTPS y un navegador compatible con Web Crypto.');
}
function lock(){
 if(!unlocked)return;
 if(busy){lockPending=true;return;}
 epoch++;unlocked=false;vaultKey=null;salt=null;session=empty();clearTimeout(idleTimer);idleTimer=null;
 stop();clearRegistration();hidePresentation();$('presentation-content').replaceChildren();$('roster-count').textContent='';$('collection-count').textContent='';$('roster-search').value='';$('roster-filter').value='all';$('roster').replaceChildren();$('groups').replaceChildren();$('schools').replaceChildren();$('learning-stats').replaceChildren();$('stats-mode').value='all';$('export-csv').disabled=true;
 for(const id of ['roster-status','teacher-status','completion-summary','dashboard-status','dash-state','backup-status','update-status'])$(id).textContent='';
 for(const id of ['roster-names','scan-text','scan-file'])$(id).value='';
 $('roster-school').selectedIndex=0;
 loginStatus('Área bloqueada.');showLogin();
}
function touch(){if(!unlocked)return;lastActivity=Date.now();clearTimeout(idleTimer);idleTimer=setTimeout(lock,idleMs);}
function done(){busy=false;if(lockPending){lockPending=false;lock();}}
$('login-form').onsubmit=async e=>{
 e.preventDefault();if(busy||unlocked||loadFailed)return;
 busy=true;const token=epoch;$('unlock').disabled=true;loginStatus('');
 const password=$('teacher-password').value, confirmation=$('confirm-password').value, file=$('restore-vault').files[0];
 $('teacher-password').value='';$('confirm-password').value='';
 try{
  const prior=storedRaw;let opened,raw=prior,next;
  if(prior!==null){opened=await VE_VAULT.open(prior,password);next=checkSession(opened.session);}
  else if(file){if(localStorage.getItem('ve-teacher-results-v2')!==null)throw Error('Hay datos anteriores: configúralos primero para cifrarlos.');if(file.size>5000000)throw Error('La copia es demasiado grande.');raw=await file.text();opened=await VE_VAULT.open(raw,password);next=checkSession(opened.session);}
  else{
   if(password!==confirmation)throw Error('Las contraseñas no coinciden.');
   const legacy=localStorage.getItem('ve-teacher-results-v2');
   next=legacy?checkSession(JSON.parse(legacy)):empty();
   opened=await VE_VAULT.create(next,password);raw=opened.raw;
  }
  if(token!==epoch)return;
  if(localStorage.getItem(key)!==prior)throw Error('El área cambió en otra pestaña. Recarga la página.');
  if(prior===null)localStorage.setItem(key,raw);
  // The prior experimental format is removed only after its encrypted replacement is saved.
  if(prior===null&&!file)localStorage.removeItem('ve-teacher-results-v2');
  storedRaw=raw;session=next;vaultKey=opened.key;salt=opened.salt;unlocked=true;epoch++;
  $('restore-vault').value='';$('teacher-login').hidden=true;$('teacher-private').hidden=false;render();touch();
  if(location.hash==='#ranking-panel')$('ranking-panel').scrollIntoView();
 }catch(e){loginStatus(e.message);}
 finally{done();$('unlock').disabled=loadFailed||!crypto.subtle;}
};
async function save(next){
 if(!unlocked||busy)return false;
 busy=true;const token=epoch;
 try{
  next=checkSession(next);
  const raw=await VE_VAULT.seal(next,vaultKey,salt);
  if(!unlocked||token!==epoch)return false;
  if(localStorage.getItem(key)!==storedRaw)throw Error('La sesión ha cambiado en otra pestaña. Bloquea y vuelve a entrar.');
  localStorage.setItem(key,raw);storedRaw=raw;session=next;$('dashboard-status').textContent='';render();return true;
 }catch(e){status('No se pudo guardar: '+e.message,'error');$('dashboard-status').textContent='No se ha guardado el último cambio. Revisa el aviso en el apartado de escaneo.';$('dashboard-status').dataset.kind='error';return false;}
 finally{done();}
}
$('lock-area').onclick=lock;
for(const event of ['pointerdown','keydown','touchstart'])document.addEventListener(event,touch,{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&unlocked&&Date.now()-lastActivity>=idleMs)lock();});
window.addEventListener('pagehide',()=>{if(unlocked){busy=false;lock();}else{epoch++;$('teacher-password').value='';$('confirm-password').value='';}});
$('delete-vault').onclick=()=>{
 if(!unlocked||busy)return;
 if(!confirm('¿Eliminar definitivamente el registro, los códigos y todos los resultados de este dispositivo? Las copias descargadas no se borrarán.')||!confirm('Esta acción no se puede deshacer. ¿Confirmas la eliminación?'))return;
 try{
  if(localStorage.getItem(key)!==storedRaw)throw Error('La sesión ha cambiado en otra pestaña.');
  localStorage.removeItem(key);localStorage.removeItem('ve-teacher-results-v2');try{localStorage.removeItem(backupMarkerKey);}catch{}lock();loginStatus('Datos docentes eliminados.');
 }catch(e){status('No se pudieron eliminar: '+e.message);}
};
async function add(code){
 if(!unlocked||busy)return;
 try{
 if(!session.sealed){
  const g=C.admitRegistration(session.roster,C.decodeRegistration(code.trim()),session.sealed);
  if(pendingRegistration)return false;
  pendingRegistration=g;$('registration-preview').textContent=(C.mode(g)==='individual'?'Individual':'Grupo')+' · '+C.schools[g.school]+' · '+g.names.join(', ');
  $('registration-confirmation').hidden=false;status('Comprueba los integrantes y confirma el grupo.');
  return true;
 }
 const r=C.admit(session.roster,session.records,C.decode(code.trim()),session.closed);
 if(session.excluded.some(x=>x.code===r.code))throw Error('Grupo excluido por incidencia. Reincorpóralo antes de registrar su resultado.');
 if(await save({...session,records:[...session.records,r]})&&unlocked){touch();status('Resultado recibido: '+r.names.join(', ')+'.','success');if(pending(session)===0)stop();return true;}
 }catch(e){status('No se ha importado: '+e.message,'error');}return false;
}
$('accept-registration').onclick=async()=>{
 if(!unlocked||busy||session.sealed||!pendingRegistration)return;
 const g=pendingRegistration;
 try{
  C.admitRegistration(session.roster,g,session.sealed);
  if(await save({...session,roster:[...session.roster,g]})&&unlocked){clearRegistration();touch();status('Grupo inscrito: '+g.names.join(', ')+'.','success');$('scan-text').value='';}
 }catch(e){clearRegistration();status('No se ha importado: '+e.message,'error');}
};
$('cancel-registration').onclick=()=>{clearRegistration();status('Inscripción cancelada.');};
$('roster-form').onsubmit=async e=>{
 e.preventDefault();if(!unlocked||busy||session.sealed||loadFailed)return;
 const school=$('roster-school').value,names=$('roster-names').value.split(/\r?\n/).filter(n=>n.trim());
 let code;do{code=C.makeCode(school);}while(session.roster.some(g=>g.code===code));
 const g=C.group({school,names,code,id:crypto.randomUUID()});
 if(!g){$('roster-status').textContent='Escribe un nombre para inscripción individual o de dos a seis para un grupo.';return;}
 if(session.roster.some(r=>r.school===school&&C.namesKey(r.names)===C.namesKey(g.names))){$('roster-status').textContent='Ese grupo ya está registrado.';return;}
 if(await save({...session,roster:[...session.roster,g]})&&unlocked){$('roster-names').value='';$('roster-status').textContent='Código generado: '+code;}
};
$('roster').onclick=e=>{
 if(!unlocked||busy||session.closed)return;
 const id=e.target.dataset.removeRoster,code=e.target.dataset.exclude,restore=e.target.dataset.reinstate;
 if(id&&!session.sealed&&confirm('¿Retirar este grupo del registro previo?')){void save({...session,roster:session.roster.filter(g=>g.id!==id)});return;}
 if(!session.sealed)return;
 if(code&&session.roster.some(g=>g.code===code)&&!session.records.some(g=>g.code===code)&&!session.excluded.some(x=>x.code===code)){
  const reason=prompt('Motivo de la exclusión (ausencia, incidencia técnica, etc.). No contará en la clasificación.');
  if(reason===null)return;
  if(!reason.trim()||reason.trim().length>300){$('roster-status').textContent='Escribe un motivo válido de hasta 300 caracteres.';return;}
  if(confirm('¿Excluir este grupo de la clasificación? Podrás reincorporarlo antes del cierre.'))void save({...session,excluded:[...session.excluded,{code,reason:reason.trim(),at:new Date().toISOString()}]});
 }else if(restore&&session.excluded.some(x=>x.code===restore)&&confirm('¿Reincorporar el grupo al registro de pendientes?'))void save({...session,excluded:session.excluded.filter(x=>x.code!==restore)});
};
$('seal-roster').onclick=async()=>{if(unlocked&&!busy&&!session.sealed&&session.roster.length&&confirm('¿Cerrar el registro? No podrás añadir más grupos.')){stop();clearRegistration();$('scan-text').value='';if(await save({...session,sealed:true})&&unlocked)$('collection').scrollIntoView();}};
$('close-ranking').onclick=()=>{if(unlocked&&!busy&&canClose(session)&&confirm('¿Cerrar definitivamente la clasificación? Se han recibido '+session.records.length+' resultados y hay '+session.excluded.length+' grupos excluidos. Guarda una copia cifrada antes de cerrar.')){stop();void save({...session,closed:true}).then(ok=>{if(ok&&unlocked)$('ranking-panel').scrollIntoView();});}};
window.addEventListener('storage',e=>{if(e.key===key||e.key===null){if(unlocked)lock();else showLogin();loginStatus('Los datos cambiaron en otra pestaña. Vuelve a acceder.');}});
function renderRoster(){
 const {roster,records,excluded,sealed,closed}=session;
 const normalize=s=>s.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const query=normalize($('roster-search').value.trim()),filter=$('roster-filter').value;
 let shown=0;
 $('roster').innerHTML=roster.map(g=>{
  const received=records.some(r=>r.code===g.code),incident=excluded.find(x=>x.code===g.code),state=received?'received':incident?'absent':'pending';
  if(filter!=='all'&&filter!==state)return '';
  if(query&&!normalize([g.code,...g.names,C.schools[g.school]].join(' ')).includes(query))return '';
  shown++;
  const action=!sealed?'<button data-remove-roster="'+esc(g.id)+'">Retirar grupo</button>':closed||received?'':incident?'<button data-reinstate="'+esc(g.code)+'">Reincorporar</button>':'<button data-exclude="'+esc(g.code)+'">Registrar incidencia</button>';
  return '<div class="teacher-rank roster-entry"><div><strong>'+esc(g.code)+'</strong><small>'+g.names.map(esc).join(', ')+' · '+esc(C.schools[g.school])+' · '+(C.mode(g)==='individual'?'Individual':'Grupo')+'</small>'+(incident?'<small>Motivo: '+esc(incident.reason)+'</small>':'')+'</div><span class="roster-state" data-state="'+state+'">'+(received?'Recibido':incident?'Excluido':'Pendiente')+'</span>'+action+'</div>';
 }).join('')||'<p>'+ (roster.length?'No hay grupos que coincidan.':'No hay grupos registrados.')+'</p>';
 $('roster-count').textContent=shown+' de '+roster.length+' grupos · '+records.length+' entregados · '+pending(session)+' pendientes · '+excluded.length+' excluidos';
}
$('roster-search').oninput=renderRoster;$('roster-filter').onchange=renderRoster;
function renderLearning(){
 const el=$('learning-stats');if(!unlocked){el.replaceChildren();return;}
 const mode=$('stats-mode').value,records=session.records.filter(r=>mode==='all'||C.mode(r)===mode),stats=C.learningStats(records);
 $('export-csv').disabled=!session.closed||!session.records.length;
 if(!stats.count){el.textContent='Todavía no hay resultados para esta modalidad.';return;}
 const bar=row=>{const percent=Math.round(100*row.correct/row.total);return '<div class="stat-row"><span>'+esc(row.title)+'</span><strong>'+percent+' % ('+row.correct+'/'+row.total+')</strong><div class="stat-track" aria-hidden="true"><span style="width:'+percent+'%"></span></div></div>';};
 const sorted=stats.questions.slice().sort((a,b)=>a.correct-b.correct);
 el.innerHTML='<p>'+stats.count+' participaciones recibidas. Porcentaje de aciertos en el primer intento.</p><details><summary>Por inscripción</summary>'+stats.inscriptions.map(bar).join('')+'</details>'+(stats.categories.length?'<details><summary>Por contenido</summary>'+stats.categories.map(bar).join('')+'</details>':'<p class="muted">El cuestionario histórico no tiene clasificación por contenidos.</p>')+'<details><summary>Por pregunta (de menor a mayor acierto)</summary>'+sorted.map(q=>bar({...q,title:(q.id==='recap'?'Recapitulación':'Ficha '+q.id)+' · '+q.index+'. '+q.text.replaceAll('*','')})).join('')+'</details>';
}
$('stats-mode').onchange=renderLearning;
$('export-csv').onclick=()=>{
 if(!unlocked||busy||!session.closed||!session.records.length)return;
 if(!confirm('El CSV contiene nombres y puntuaciones sin cifrar. ¿Descargar para uso docente privado?'))return;
 const url=URL.createObjectURL(new Blob([C.resultCSV(session.records)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='valentia-puntuaciones.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
function render(){
 renderBackupStatus();renderLearning();
 $('update-tools').hidden=!!session.roster.length||session.sealed;
 const {roster,records,excluded,sealed,closed}=session;
 renderRoster();
 const collection=$('collection'),panel=$('roster-panel');
 if(!sealed&&panel.nextElementSibling===collection)panel.before(collection);
 else if(sealed&&collection.nextElementSibling===panel)panel.after(collection);
 $('scan-heading').textContent=sealed?'Recogida de resultados':'Escanear inscripciones';
 $('scan-help').textContent=sealed?'Escanea el QR final de cada grupo. Retira cada QR tras la confirmación.':'Escanea el QR de inscripción de cada grupo, comprueba los nombres y confirma. La cámara queda abierta para el siguiente grupo.';
 $('scan-text-label').textContent=sealed?'Código de resultado':'Código de inscripción';
 $('dash-registered').textContent=roster.length;$('dash-received').textContent=records.length;$('dash-pending').textContent=pending(session);
 $('dash-state').textContent=closed?'Clasificación definitiva':sealed?'Registro cerrado · Recogida de resultados':'Registro abierto · Inscripción de grupos';
 $('dashboard-ranking').disabled=!closed;
 $('dashboard-close').hidden=closed;
 $('dashboard-close').disabled=!canClose(session)||loadFailed;
 document.querySelector('[data-jump="entregas"]').disabled=!sealed;
 $('collection-count').textContent=records.length+' entregados · '+pending(session)+' pendientes · '+excluded.length+' excluidos';
 $('roster-form').hidden=sealed;
 $('seal-roster').disabled=sealed||!roster.length||loadFailed;
 $('seal-roster').textContent=sealed?'Registro cerrado':'Cerrar registro de grupos';
 $('close-ranking').disabled=!canClose(session)||loadFailed;
 $('show-ranking').disabled=!closed;
 $('close-ranking').textContent=closed?'Clasificación definitiva cerrada':'Cerrar clasificación definitiva';
 $('completion-summary').textContent=(closed?'Clasificación definitiva. ':'Clasificación provisional. ')+records.length+' entregados · '+pending(session)+' pendientes · '+excluded.length+' excluidos.';
 $('scan').disabled=closed||loadFailed;$('scan-file').disabled=closed||loadFailed;$('add-code').disabled=closed||loadFailed;
 const sections=C.modeRanks(records,roster);
 function rankCards(groups,mode){let rank=0;const individual=mode==='individual';const honours=individual?C.individualHonours(groups):{shown:groups,cutoffTie:false};return (honours.shown.map((g,i)=>{
  if(!i||g.score!==groups[i-1].score)rank=i+1;
  const accessit=individual&&rank===4;
  const medal=rank<=3?' medal-'+rank:accessit?' accessit':'';
  const trophy=rank<=3?'<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 3h16v3h5v4c0 5-3 8-8 9-1 2-2 3-3 4v3h6v3H8v-3h6v-3c-1-1-2-2-3-4-5-1-8-4-8-9V6h5zm0 6H6v1c0 3 1 4 4 6L8 9zm16 0-2 7c3-2 4-3 4-6V9z"/></svg>':'';
  return '<article class="rank-card'+medal+'" data-rank="'+rank+'"><div class="rank-place" aria-label="Puesto '+rank+'">'+trophy+'<span>'+ (accessit?'Accésit':rank+'º')+'</span></div><div class="rank-main"><strong>'+g.names.map(esc).join(', ')+'</strong><small>'+esc(C.schools[g.school])+'</small><div class="rank-meter" aria-hidden="true"><span style="width:'+100*g.score/C.total+'%"></span></div></div><div class="rank-score"><strong>'+g.score+'/'+C.total+'</strong><small>'+new Intl.NumberFormat('es-ES',{maximumFractionDigits:1}).format(100*g.score/C.total)+' %</small></div></article>';
 }).join('')+(honours.cutoffTie?'<p class="muted">Hay un empate que supera el límite de cuatro distinciones. No se publica ese bloque de nombres.</p>':''))||'<p>Todavía no se han recibido resultados.</p>';}
 function schoolCards(institutes,roster){let rank=0;return institutes.map((s,i)=>{if(s.count&&(!i||s.sum*institutes[i-1].count!==institutes[i-1].sum*s.count))rank=i+1;return '<div class="teacher-rank"><div><strong>'+(s.count?rank+'. ':'')+esc(s.name)+'</strong><small>'+s.count+' participaciones recibidas de '+roster.filter(g=>g.school===s.id).length+' · '+s.pupils+' alumnos</small></div><strong>'+(s.count?new Intl.NumberFormat('es-ES',{maximumFractionDigits:2}).format(s.sum/s.count/C.total*100)+' %':'Sin resultados')+'</strong></div>';}).join('');}
 const label=m=>m==='individual'?'Individual':'En grupo';
 $('groups').innerHTML=sections.map(s=>'<section data-mode="'+s.mode+'"><h4>'+label(s.mode)+'</h4>'+rankCards(s.groups,s.mode)+'</section>').join('')||'<p>Todavía no se han recibido resultados.</p>';
 $('schools').innerHTML=sections.map(s=>'<section data-mode="'+s.mode+'"><h4>'+label(s.mode)+'</h4>'+schoolCards(s.institutes,s.roster)+'</section>').join('')||'<p>Todavía no se han recibido resultados.</p>';
}
$('add-code').onclick=()=>add($('scan-text').value);
const video=$('scan-video'),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});let stream=null,generation=0,scanning=false;
function stop(){generation++;scanning=false;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true;$('scan').textContent='Escanear QR';}
function decodeImage(img,w,h,fromFile=false){
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1)return;
 const largest=Math.max(w,h),scales=fromFile?[Math.min(1,1200/largest),Math.min(2,1800/largest),Math.min(1,800/largest)]:[Math.min(1,1200/largest)];
 const attempted=new Set();for(const scale of scales){
  const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale)),key=width+'x'+height;if(attempted.has(key))continue;attempted.add(key);
  canvas.width=width;canvas.height=height;ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.imageSmoothingEnabled=scale<=1;ctx.drawImage(img,0,0,width,height);
  const data=ctx.getImageData(0,0,width,height),decoded=jsQR(data.data,width,height)?.data;if(decoded)return decoded;
 }
}
$('scan').onclick=async()=>{
 if(!unlocked||busy||session.closed)return;
 if($('check-camera').dataset.testing==='true'){status('Espera a que termine la prueba de cámara antes de escanear.');return;}
 if(scanning){stop();return;}
 scanning=true;const token=++generation;$('scan').textContent='Detener escaneo';status('Cámara activa. Acerca el QR del siguiente grupo.');
 try{
  const acquired=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  if(token!==generation){acquired.getTracks().forEach(t=>t.stop());return;}
  stream=acquired;video.srcObject=stream;video.hidden=false;await video.play();
  let lastCode='',blankFrames=0;
  const tick=async()=>{
   if(token!==generation||!unlocked)return;
   try{
    if(!busy&&!pendingRegistration&&video.readyState>=2&&video.videoWidth){
     const code=decodeImage(video,video.videoWidth,video.videoHeight);
     if(!code){if(++blankFrames>=4)lastCode='';}
     else{blankFrames=0;if(code!==lastCode){lastCode=code;await add(code);}}
    }
   }catch{stop();status('No se pudo leer la cámara. Usa una fotografía.','error');return;}
   if(token===generation)setTimeout(tick,200);
  };
  void tick();
 }catch{if(token===generation){stop();status('No se pudo abrir la cámara. Importa una foto o el código de respaldo.','error');}}
};
$('scan-file').onchange=async e=>{
 const file=e.target.files[0];if(!file||!unlocked||busy||pendingRegistration){e.target.value='';return;}
 const token=epoch;stop();
 try{
  if(file.size>25000000)throw Error('Imagen demasiado grande.');
  let code;
  try{
   const url=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file);});
   const img=new Image();img.src=url;await img.decode();
   if(!unlocked||token!==epoch)return;
   code=decodeImage(img,img.naturalWidth,img.naturalHeight,true);
  }catch(firstError){
   if(!unlocked||token!==epoch)return;
   if(typeof createImageBitmap!=='function')throw firstError;
   const bitmap=await createImageBitmap(file);
   try{if(!unlocked||token!==epoch)return;code=decodeImage(bitmap,bitmap.width,bitmap.height,true);}
   finally{bitmap.close();}
  }
  if(code)await add(code);else status('No se encontró un QR legible.','error');
 }catch(e){if(unlocked&&token===epoch)status('No se pudo leer la imagen. '+e.message,'error');}
 finally{e.target.value='';}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('pagehide',stop);
function exportBackup(){if(!unlocked||busy||!storedRaw)return;const url=URL.createObjectURL(new Blob([storedRaw],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='valentia-resultados-cifrados.json';a.click();try{const marker=backupMarker(storedRaw);if(marker)localStorage.setItem(backupMarkerKey,marker);}catch{}renderBackupStatus();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('export').onclick=exportBackup;
$('dashboard-backup').onclick=exportBackup;
$('check-update').onclick=async()=>{
 if(!unlocked||busy||session.sealed||session.roster.length)return;
 const button=$('check-update'),output=$('update-status'),token=epoch;button.disabled=true;output.textContent='Buscando actualización…';
 const show=text=>{if(unlocked&&epoch===token&&!session.roster.length)output.textContent=text;};
 try{
  const registration=await navigator.serviceWorker?.getRegistration();if(!registration){show('No hay un service worker registrado. Abre la app con conexión.');return;}
  await registration.update();
  if(registration.waiting||registration.installing)show('Hay una versión en preparación. Cierra todas las pestañas de Valentia Epigraphica y vuelve a abrirla con conexión antes de inscribir al alumnado.');
  else show('No se ha detectado una nueva versión en este navegador.');
 }catch{show('No se pudo buscar una actualización. Comprueba la conexión.');}
 finally{button.disabled=false;}
};
function hidePresentation(){
 $('ranking-presentation').hidden=true;document.body.classList.remove('presenting');
 if(unlocked)$('teacher-private').hidden=false;
}
$('show-ranking').onclick=()=>{
 if(!unlocked||busy||!session.closed)return;
 stop();
 const sections=C.modeRanks(session.records,session.roster).filter(s=>s.groups.length);
 const content=sections.map(s=>{
  const label=s.mode==='individual'?'Individual':'En grupo',eligible=s.institutes.filter(x=>x.count),best=eligible[0];
  const winners=best?eligible.filter(x=>x.sum*best.count===best.sum*x.count):[];
  const winnerText=winners.length===2?'Empate entre institutos':eligible.length===2?'Instituto ganador':'Único instituto con resultados';
  const source=$('groups').querySelector('[data-mode="'+s.mode+'"]'),copy=source.cloneNode(true),podium=document.createElement('div');podium.className='visual-podium';podium.setAttribute('aria-label','Primeros puestos');
  for(const place of [1,2,3]){
   const cards=[...copy.querySelectorAll('.rank-card[data-rank="'+place+'"]')];if(!cards.length)continue;
   const column=document.createElement('div');column.className='podium-column';column.dataset.place=place;
   const base=document.createElement('div');base.className='podium-base';base.textContent=place+'º';
   column.append(...cards,base);podium.append(column);
  }
  if(podium.childElementCount)copy.prepend(podium);
  const groupView=copy.innerHTML;
  const schoolView=eligible.map(x=>'<div class="presentation-school"><strong>'+esc(x.name)+'</strong><span>'+new Intl.NumberFormat('es-ES',{maximumFractionDigits:2}).format(x.sum/x.count/C.total*100)+' %</span></div>').join('');
  return '<section data-mode="'+s.mode+'"><div class="presentation-hero"><h2>'+label+'</h2><p class="muted">'+winnerText+'</p><p class="presentation-winner">'+winners.map(x=>esc(x.name)).join(' · ')+'</p><p>'+s.groups.length+' participaciones clasificadas</p></div><div class="rank-list">'+groupView+'</div><h3>Clasificación por institutos · '+label+'</h3>'+schoolView+'</section>';
 }).join('');
 $('presentation-content').innerHTML='<h2>Valentia Epigraphica · Clasificación definitiva</h2>'+content;
 $('teacher-private').hidden=true;$('ranking-presentation').hidden=false;document.body.classList.add('presenting');window.scrollTo(0,0);
};
$('dashboard-ranking').onclick=()=>$('show-ranking').click();
$('dashboard-close').onclick=()=>$('close-ranking').click();
for(const button of document.querySelectorAll('[data-jump]'))button.onclick=()=>{
 if(!unlocked)return;
 const section=button.dataset.jump;
 if(section!=='registro'&&section!=='entregas')stop();
 const target=section==='ranking'?'ranking-panel':section==='registro'&&session.sealed?'roster-panel':'collection';
 $(target).scrollIntoView({block:'start'});$(target).setAttribute('tabindex','-1');$(target).focus({preventScroll:true});
};
$('exit-ranking').onclick=()=>{hidePresentation();$('presentation-content').replaceChildren();$('ranking-panel').scrollIntoView();};
$('print-ranking').onclick=()=>{if(unlocked&&session.closed&&!$('ranking-presentation').hidden)window.print();};
const accessDialog=$('access-qr-dialog'),accessButton=$('show-access-qr');
accessButton.onclick=()=>{
 const qr=qrcode(0,'M');
 qr.addData('https://archaiosmagister.github.io/ValentiaEpigraphica/');
 qr.make();
 $('student-access-qr').innerHTML=qr.createSvgTag({cellSize:8,margin:32,scalable:true});
 stop();
 accessDialog.showModal();
};
$('close-access-qr').onclick=()=>accessDialog.close();
accessDialog.addEventListener('close',()=>accessButton.focus({preventScroll:true}));
const demoDialog=$('demo-dialog');let demoStep=0;
function renderDemo(){
 const stages=[
  ['1. Inscripción','Simula el registro del grupo ficticio A y del participante individual ficticio B. En la jornada real, escanea sus QR y comprueba presencialmente los nombres.','Simular inscripción A'],
  ['1. Inscripción','Grupo A inscrito. Ahora se simula la inscripción individual B.','Simular inscripción B'],
  ['2. Cerrar registro','Dos participaciones ficticias inscritas. Cierra el registro antes de que comience el recorrido.','Simular cierre del registro'],
  ['3. Recogida','Registro cerrado. El grupo A ha completado las ocho inscripciones y la recapitulación.','Simular entrega A'],
  ['3. Recogida','Una entrega ficticia recibida. Falta la participación B.','Simular entrega B'],
  ['4. Clasificación','Dos entregas ficticias recibidas. Puedes cerrar la clasificación.','Simular cierre final'],
  ['5. Fin del ensayo','Clasificaciones separadas: grupo A, 30/31; participante B, 27/31. En la jornada real el profesor podrá descargar una copia cifrada.','Terminar ensayo']
 ];
 const [heading,description,label]=stages[demoStep];$('demo-stage').textContent=heading;$('demo-content').textContent=description;$('demo-next').textContent=label;
}
$('start-demo').onclick=()=>{if(busy)return;stop();demoStep=0;renderDemo();demoDialog.showModal();};
$('demo-next').onclick=()=>{if(demoStep===6){demoDialog.close();return;}demoStep++;renderDemo();};
$('close-demo').onclick=()=>demoDialog.close();
demoDialog.addEventListener('close',()=>{demoStep=0;$('demo-content').textContent='';});
showLogin();if('serviceWorker' in navigator&&isSecureContext)navigator.serviceWorker.register('./sw.js').catch(()=>status('No se pudo preparar el uso sin conexión.'));
