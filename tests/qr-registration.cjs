const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const engine=process.env.VE_BROWSER||'chromium',base=process.env.VE_URL||'http://localhost:8765/ValentiaEpigraphica/';
 const browser=await ({chromium,webkit})[engine].launch();
 try{
  const student=await browser.newContext(),teacher=await browser.newContext(),s=await student.newPage(),t=await teacher.newPage();
  await s.goto(base);await t.goto(base+'teacher.html');
  await s.getByText('Disponible sin conexión',{exact:true}).waitFor();
  await t.waitForFunction(()=>!!navigator.serviceWorker.controller);
  // Block HTTP traffic to the actual origin rather than WebKit's global offline
  // switch, which also breaks local FileReader reads and navigation.
  // Service-worker-cached assets remain available; count any network fallback.
  let networkAttempts=0;
  const blockOrigin=async route=>{networkAttempts++;await route.abort('internetdisconnected');};
  await student.route(base+'**',blockOrigin);
  await teacher.route(base+'**',blockOrigin);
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
  await t.locator('#seal-roster').click();await t.getByText('Registro cerrado',{exact:true}).waitFor();
  await s.locator('#confirm-registration').click();await s.getByRole('heading',{name:'Itinerario'}).waitFor();
  const result=await s.evaluate(()=>{
   const group=JSON.parse(localStorage.getItem('valentia-epigraphica-v1')).group;
   return VE_COMP.encode(group,Object.fromEntries([...VE_DATA.items,VE_DATA.recap].map(x=>[x.id,{first:x.questions.map(q=>q.correct)}])));
  });
  await t.locator('#scan-text').fill(result);await t.locator('#add-code').click();
  await t.locator('#teacher-status').filter({hasText:/Resultado recibido/}).waitFor();
  assert.equal(await t.locator('#dash-received').textContent(),'1');
  await t.getByRole('button',{name:'Ranking',exact:true}).click();
  await t.locator('#close-ranking').click();await t.getByText('Clasificación definitiva cerrada',{exact:true}).waitFor();
  await t.locator('#dashboard-ranking').click();await t.locator('#ranking-presentation').waitFor({state:'visible'});
  assert.match(await t.locator('#presentation-content').textContent(),/31\/31/);
  // No network access is needed for either device after warmup.
  assert.equal(networkAttempts,0,'Unexpected origin fetches during offline flow');
  console.log(engine+': inscripción QR, recarga, duplicados, entrega y ranking OK');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
