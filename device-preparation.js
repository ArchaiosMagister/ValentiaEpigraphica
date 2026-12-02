'use strict';
(() => {
 const button=document.querySelector('#check-device'),report=document.querySelector('#device-report'),camera=document.querySelector('#check-camera');
 if(!button||!report)return;
 function row(label,detail,state){const p=document.createElement('p');p.dataset.state=state;p.textContent=label+': '+detail;return p;}
 function cached(){
  return new Promise(resolve=>{
   const worker=navigator.serviceWorker?.controller;
   if(!worker){resolve({complete:false});return;}
   const channel=new MessageChannel();
   const finish=value=>{clearTimeout(timer);channel.port1.close();resolve(value);};
   const timer=setTimeout(()=>finish({complete:false}),7000);
   channel.port1.onmessage=e=>finish(e.data||{complete:false});
   try{worker.postMessage({type:'VERIFY_OFFLINE'},[channel.port2]);}catch{finish({complete:false});}
  });
 }
 button.addEventListener('click',async()=>{
  button.disabled=true;report.textContent='Comprobando…';
  let writable=false;const key='ve-device-check-'+(globalThis.crypto?.randomUUID?.()||Date.now());
  try{localStorage.setItem(key,'1');writable=localStorage.getItem(key)==='1';localStorage.removeItem(key);}catch{}
  let persistence=null;try{if(navigator.storage?.persisted)persistence=await navigator.storage.persisted();}catch{}
  let offline={complete:false};try{offline=await cached();}catch{}
  report.replaceChildren(row('Guardado local',writable?'Disponible':'No disponible',writable?'ok':'bad'),row('Protección del almacenamiento',persistence===true?'Activa':persistence===false?'No concedida (opcional)':'No comprobable','info'),row('Recursos sin conexión',offline.complete?'Disponibles':'No verificados. Abre con conexión y vuelve a comprobar.',offline.complete?'ok':'bad'),row('Versión',typeof offline.release==='string'?offline.release:'No comprobada','info'));
  if(camera)report.append(row('Cámara',navigator.mediaDevices?.getUserMedia?'Disponible para prueba':'API no disponible',navigator.mediaDevices?.getUserMedia?'info':'bad'));
  report.append(row('Preparación',writable&&offline.complete?'Puedes continuar.':'Resuelve los avisos antes de iniciar la jornada.',writable&&offline.complete?'ok':'bad'));
  button.disabled=false;
 });
 if(camera)camera.addEventListener('click',async()=>{
  const status=document.querySelector('#camera-check-status');camera.disabled=true;let stream;const scan=document.querySelector('#scan');
  if(scan?.textContent==='Detener escaneo'){status.textContent='Detén antes el escaneo de QR.';camera.disabled=false;return;}
  camera.dataset.testing='true';
  try{
   if(document.querySelector('#scan-video')&&!document.querySelector('#scan-video').hidden)throw Error('Detén antes el escaneo de QR.');
   if(!navigator.mediaDevices?.getUserMedia)throw Error('Cámara no disponible.');
   stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
   status.textContent='Permiso de cámara concedido. La cámara se ha cerrado tras la prueba.';
  }catch(e){status.textContent='No se pudo probar la cámara. '+(e.message||'Revisa los permisos.');}
  finally{stream?.getTracks().forEach(t=>t.stop());delete camera.dataset.testing;camera.disabled=false;}
 });
})();
