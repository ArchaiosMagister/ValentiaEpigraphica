const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const prefix='/ValentiaEpigraphica/',root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.ttf':'font/ttf'};
async function origin(){
 const server=http.createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1');
   if(!url.pathname.startsWith(prefix)){res.writeHead(404).end();return;}
   const filename=path.resolve(root,decodeURIComponent(url.pathname.slice(prefix.length))||'index.html');
   if(!filename.startsWith(root+path.sep)){res.writeHead(403).end();return;}
   const bytes=await fs.readFile(filename);
   res.writeHead(200,{'Content-Type':types[path.extname(filename)]||'application/octet-stream','Cache-Control':'no-store','Content-Length':bytes.length});res.end(bytes);
  }catch{res.writeHead(404).end();}
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const base='http://127.0.0.1:'+server.address().port+prefix;
 async function disconnect(){
  if(!server.listening)return;
  await new Promise((resolve,reject)=>{server.close(e=>e?reject(e):resolve());server.closeAllConnections();});
 }
 return {base,disconnect};
}
(async()=>{
 const engine=process.env.VE_BROWSER||'chromium';
 const server=await origin(),base=server.base;
 let browser;
 try{
  browser=await ({chromium,webkit})[engine].launch();
  const student=await browser.newContext(),teacher=await browser.newContext(),individual=await browser.newContext(),s=await student.newPage(),t=await teacher.newPage(),u=await individual.newPage();
  await s.goto(base);await t.goto(base+'teacher.html');await u.goto(base);await u.getByText('Disponible sin conexión',{exact:true}).waitFor();
  await s.getByText('Disponible sin conexión',{exact:true}).waitFor();
  await s.locator('.device-preparation summary').click();await s.locator('#check-device').click();
  await s.locator('#device-report').filter({hasText:'Puedes continuar.'}).waitFor();
  await s.locator('.device-preparation summary').click();
  await t.waitForFunction(()=>!!navigator.serviceWorker.controller);
  // Stop a dedicated real origin instead of emulating offline in WebKit.
  // The main CI origin remains available for the other test suites.
  assert.ok(await s.evaluate(()=>!!navigator.serviceWorker.controller));
  await server.disconnect();
  await assert.rejects(fetch(base,{cache:'no-store',signal:AbortSignal.timeout(3000)}));
  console.log('Dedicated HTTP origin stopped; confirmed unreachable.');
  assert.ok(await s.getByRole('link',{name:'Área del profesor'}).isVisible());
  await s.locator('#group-school').selectOption('veles');await s.locator('#group-names').fill('Àlex\nAndrea');
  await s.getByRole('button',{name:'Generar QR de inscripción'}).click();
  await s.locator('#registration-qr svg').waitFor();
  assert.equal(await s.locator('nav').isVisible(),false);
  await s.reload();await s.locator('#registration-qr svg').waitFor();
  const code=await s.locator('#registration-code').inputValue();
  const svg=await s.locator('#registration-qr svg').evaluate(el=>new XMLSerializer().serializeToString(el));
  const qrImage=await t.evaluate(async data=>{
   const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(data);await img.decode();
   const c=document.createElement('canvas');c.width=c.height=800;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,800,800);x.drawImage(img,0,0,800,800);
   return {decoded:jsQR(x.getImageData(0,0,800,800).data,800,800)?.data,png:c.toDataURL('image/png').split(',')[1]};
  },svg);
  assert.equal(qrImage.decoded,code);
  await t.locator('#teacher-password').fill('Docente-prueba-2026!');await t.locator('#confirm-password').fill('Docente-prueba-2026!');await t.locator('#unlock').click();
  await t.locator('#teacher-private').waitFor({state:'visible'});
  t.on('dialog',d=>d.accept());
  await t.locator('#scan-file').setInputFiles({name:'inscripcion.png',mimeType:'image/png',buffer:Buffer.from(qrImage.png,'base64')});
  try{await t.locator('#registration-confirmation').waitFor({timeout:10000});}catch(e){throw Error('No aparece confirmación QR: '+await t.locator('#teacher-status').textContent()+' · '+e.message);}
  assert.match(await t.locator('#registration-preview').textContent(),/Àlex, Andrea/);
  await t.locator('#accept-registration').click();
  await t.locator('#roster .roster-entry').waitFor();
  await t.getByText('Introducir código de respaldo',{exact:true}).click();
  assert.match(await t.locator('#roster').textContent(),/Àlex, Andrea/);
  assert.equal(await t.locator('#dash-registered').textContent(),'1');
  await t.locator('#scan-text').fill(code);await t.locator('#add-code').click();
  await t.locator('#teacher-status').filter({hasText:/ya está registrado/}).waitFor();
  assert.equal(await t.locator('#roster .roster-entry').count(),1);
  await u.locator('#participation-mode').selectOption('individual');
  await u.locator('#group-school').selectOption('om');
  await u.locator('#group-names').fill('Lucía\nAna');
  await u.getByRole('button',{name:'Generar QR de inscripción'}).click();
  await u.locator('#group-error').filter({hasText:'Escribe un solo nombre.'}).waitFor();
  await u.locator('#group-names').fill('Lucía');
  await u.getByRole('button',{name:'Generar QR de inscripción'}).click();
  await u.locator('#registration-qr svg').waitFor();
  await u.reload();await u.locator('#registration-qr svg').waitFor();
  const soloCode=await u.locator('#registration-code').inputValue();
  await t.locator('#scan-text').fill(soloCode);await t.locator('#add-code').click();
  await t.locator('#registration-confirmation').waitFor();
  assert.match(await t.locator('#registration-preview').textContent(),/Individual.*Lucía/);
  await t.locator('#accept-registration').click();
  await t.locator('#dash-registered').filter({hasText:'2'}).waitFor();
  // Four further individuals: the fifth must never appear in the honours list.
  const extras=await t.evaluate(()=>['Nuria','Pablo','Rosa','QuintoOculto'].map((name,i)=>{
   const g={id:crypto.randomUUID(),school:'om',names:[name],code:VE_COMP.makeCode('om'),qr:true};
   let remaining=i+1;
   const answers=Object.fromEntries([...VE_DATA.items,VE_DATA.recap].map(x=>[x.id,{first:x.questions.map(q=>remaining-->0?(q.correct+1)%q.options.length:q.correct)}]));
   return {registration:VE_COMP.encodeRegistration(g),result:VE_COMP.encode(g,answers)};
  }));
  for(const [i,extra] of extras.entries()){
   await t.locator('#scan-text').fill(extra.registration);await t.locator('#add-code').click();
   await t.locator('#registration-confirmation').waitFor();
   await t.locator('#accept-registration').click();
   await t.locator('#dash-registered').filter({hasText:String(i+3)}).waitFor();
  }
  await t.locator('#backup-status[data-state=pending]').waitFor();
  await t.locator('#dashboard-backup').click();await t.locator('#backup-status[data-state=current]').waitFor();
  await t.locator('#seal-roster').click();await t.getByText('Registro cerrado',{exact:true}).waitFor();await t.locator('#backup-status[data-state=pending]').waitFor();
  await s.locator('#confirm-registration').click();await s.getByRole('heading',{name:'Itinerario'}).waitFor();
  assert.equal(await s.locator('.map-zone[data-state=pending]').count(),4);
  await s.locator('.map-zone[data-zone="1"] .dot').scrollIntoViewIfNeeded();
  await s.locator('.map-zone[data-zone="1"] .dot').click({position:{x:10,y:6}});
  await s.locator('#quiz').waitFor();
  await s.evaluate(()=>{const x=VE_DATA.items[0];for(const [i,q] of x.questions.entries())document.querySelector('input[name=q'+i+'][value="'+q.correct+'"]').click();document.querySelector('#check').click();});
  await s.locator('#next-pending').filter({hasText:'Siguiente pendiente · II'}).waitFor();
  await s.locator('#next-pending').click();await s.locator('#completion-status').filter({hasText:'II ·'}).waitFor();
  await s.locator('nav [data-tab=route]').click();await s.locator('.map-zone[data-zone="1"][data-state=complete]').waitFor();
  const result=await s.evaluate(()=>{
   const group=JSON.parse(localStorage.getItem('valentia-epigraphica-v1')).group;
   return VE_COMP.encode(group,Object.fromEntries([...VE_DATA.items,VE_DATA.recap].map(x=>[x.id,{first:x.questions.map(q=>q.correct)}])));
  });
  await t.locator('#scan-text').fill(result);await t.locator('#add-code').click();
  await t.locator('#teacher-status').filter({hasText:/Resultado recibido/}).waitFor();
  assert.equal(await t.locator('#dash-received').textContent(),'1');
  await u.locator('#confirm-registration').click();await u.getByRole('heading',{name:'Itinerario'}).waitFor();
  const soloResult=await u.evaluate(()=>VE_COMP.encode(JSON.parse(localStorage.getItem('valentia-epigraphica-v1')).group,Object.fromEntries([...VE_DATA.items,VE_DATA.recap].map(x=>[x.id,{first:x.questions.map(q=>q.correct)}]))));
  await t.locator('#scan-text').fill(soloResult);await t.locator('#add-code').click();
  await t.locator('#dash-received').filter({hasText:'2'}).waitFor();
  for(const [i,extra] of extras.entries()){
   await t.locator('#scan-text').fill(extra.result);await t.locator('#add-code').click();
   await t.locator('#dash-received').filter({hasText:String(i+3)}).waitFor();
  }
  assert.equal(await t.locator('#groups [data-mode=individual] .rank-card').count(),4);
  assert.match(await t.locator('#groups [data-mode=individual] .accessit').textContent(),/Accésit.*Rosa/s);
  assert.doesNotMatch(await t.locator('#groups').textContent(),/QuintoOculto/);
  assert.match(await t.locator('#roster').textContent(),/QuintoOculto/);
  for(const mode of ['group','individual']){assert.equal(await t.locator('#groups [data-mode='+mode+'] .rank-card.medal-1').count(),1);assert.equal(await t.locator('#schools [data-mode='+mode+']').count(),1);}
  await t.getByRole('button',{name:'Ranking',exact:true}).click();
  await t.locator('#close-ranking').click();await t.getByText('Clasificación definitiva cerrada',{exact:true}).waitFor();
  assert.ok(await t.locator('#export-csv').isEnabled());
  await t.locator('#stats-mode').selectOption('individual');
  assert.match(await t.locator('#learning-stats').textContent(),/5 participaciones/);
  assert.doesNotMatch(await t.locator('#learning-stats').textContent(),/QuintoOculto/);
  await t.locator('#dashboard-ranking').click();await t.locator('#ranking-presentation').waitFor({state:'visible'});
  assert.match(await t.locator('#presentation-content').textContent(),/31\/31/);
  assert.equal(await t.locator('#presentation-content [data-mode=group] .rank-card').count(),1);
  assert.equal(await t.locator('#presentation-content [data-mode=individual] .rank-card').count(),4);
  assert.equal(await t.locator('#presentation-content [data-mode=individual] .visual-podium .rank-card').count(),3);
  assert.equal(await t.locator('#presentation-content [data-mode=individual] .accessit').count(),1);
  assert.doesNotMatch(await t.locator('#presentation-content').textContent(),/QuintoOculto/);
  assert.equal(await t.locator('#teacher-private').isVisible(),false);
  await t.emulateMedia({media:'print'});
  assert.equal(await t.locator('#teacher-private').isVisible(),false);
  assert.equal(await t.locator('#ranking-presentation').isVisible(),true);
  assert.doesNotMatch(await t.locator('#presentation-content').textContent(),/QuintoOculto/);
  await t.emulateMedia({media:'screen'});
  assert.ok(await s.evaluate(()=>!!navigator.serviceWorker.controller));
  await assert.rejects(fetch(base,{cache:'no-store',signal:AbortSignal.timeout(3000)}));
  console.log(engine+': inscripción QR, recarga, duplicados, entrega y ranking OK');
 }finally{try{if(browser)await browser.close();}finally{await server.disconnect();}}
})().catch(e=>{console.error(e);process.exitCode=1;});
