const assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const prefix='/ValentiaEpigraphica/',root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
(async()=>{
 const engine=process.env.VE_BROWSER||'chromium';
 let server,browser,context,disconnected=false;
 try{
  server=http.createServer(async(req,res)=>{
   try{
    const url=new URL(req.url,'http://127.0.0.1');
    if(!url.pathname.startsWith(prefix)){res.writeHead(404).end();return;}
    const file=path.resolve(root,decodeURIComponent(url.pathname.slice(prefix.length))||'index.html');
    if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    const bytes=await fs.readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','Content-Length':bytes.length});res.end(bytes);
   }catch{res.writeHead(404).end();}
  });
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
  const base='http://127.0.0.1:'+server.address().port+prefix;
  browser=await ({chromium,webkit})[engine].launch({headless:true,...(engine==='chromium'?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
  context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,colorScheme:'light'});
  const page=await context.newPage(),errors=[];page.on('pageerror',err=>errors.push(err.message));
  await fs.mkdir(path.join(root,'glass-screenshots'),{recursive:true});
  const capture=async name=>page.screenshot({path:path.join(root,'glass-screenshots',engine+'-'+name+'.png'),animations:'disabled'});
  // Separate genuine fallback context; the main context below still
  // tests the first optical import with its HTTP origin disconnected.
  const fallback=await browser.newContext({viewport:{width:820,height:844},hasTouch:true,colorScheme:'light'});
  try{
   await fallback.addInitScript(()=>{
    const native=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return /^(webgl|experimental-webgl)/.test(type)?null:native.call(this,type,...args);};
    localStorage.setItem('valentia-epigraphica:glass-style-v1','glass');
   });
   const plain=await fallback.newPage(),fallbackErrors=[];
   plain.on('pageerror',err=>fallbackErrors.push(err.message));
   await plain.goto(base);await plain.bringToFront();
   await plain.waitForFunction(()=>document.documentElement.dataset.valentiaOptics==='fallback');
   const originalRecord=await plain.evaluate(()=>localStorage.getItem('valentia-epigraphica-v1'));
   await plain.locator('#consult-start').tap();
   await plain.waitForFunction(()=>document.querySelector('body>nav>[data-valentia-rim-clip]')&&!document.querySelector('[data-valentia-rim-moving]'));
   const route=plain.locator('body>nav>button[data-tab="route"]'),list=plain.locator('body>nav>button[data-tab="list"]');
   await route.tap();
   // The native selection changes synchronously, before the next render
   // creates the travelling contour. Wait for the actual painted ring
   // to reach the new selection, not just for an absent motion marker.
   await plain.waitForFunction(()=>{
    const nav=document.querySelector('body>nav'),selected=nav?.querySelector('button[data-tab="route"][aria-current="page"]'),ring=nav?.querySelector('[data-valentia-rim-ring]');
    if(!selected||!ring||nav.hasAttribute('data-valentia-rim-moving')||ring.getAnimations().length)return false;
    const a=selected.getBoundingClientRect(),b=ring.getBoundingClientRect();
    return Math.abs(a.x-b.x)<1.5&&Math.abs(a.y-b.y)<1.5&&Math.abs(a.width-b.width)<1&&Math.abs(a.height-b.height)<1;
   });
   await list.blur();await plain.mouse.move(1,1);
   await plain.waitForFunction(()=>!document.querySelector('[data-valentia-command-glint]'));
   const stable=await list.evaluate(n=>new Promise(resolve=>{
    let last='',count=0,frames=0;
    const tick=()=>{const r=n.getBoundingClientRect(),v=visualViewport,key=[r.left,r.top,r.width,r.height,scrollX,scrollY,v?.offsetLeft,v?.offsetTop,v?.width,v?.height].map(x=>Number(x||0).toFixed(2)).join('/');
     count=last===key?count+1:0;last=key;
     if(count>=6||++frames>=180)resolve({stable:count>=6,w:r.width,h:r.height,visible:r.left<innerWidth&&r.right>0&&r.top<innerHeight&&r.bottom>0});else requestAnimationFrame(tick);
    };requestAnimationFrame(tick);
   }));
   assert.ok(stable.stable&&stable.visible&&stable.w>12&&stable.h>12,JSON.stringify(stable));
   const inspect=()=>list.evaluate(n=>{const s=getComputedStyle(n),r=n.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(n);const q=range.getBoundingClientRect();return {geometry:[r.x,r.y,r.width,r.height],label:[q.x-r.x,q.y-r.y,q.width,q.height],fill:s.backgroundColor,image:s.backgroundImage,ink:s.color,selected:n.getAttribute('aria-current'),text:n.textContent,shadow:s.boxShadow,ready:!!n.closest('[data-schola-optics-ready]')};});
   const pointer=(type,side,pointerType='mouse')=>list.evaluate((n,{type,side,pointerType})=>{
    const r=n.getBoundingClientRect(),ratio=side==='left'?.1:.9;
    n.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerType,pointerId:73,button:0,clientX:r.left+r.width*ratio,clientY:r.top+r.height*ratio}));
   },{type,side,pointerType});
   const waitLight=async sign=>{
    try{await plain.waitForFunction(sign=>{
     const n=document.querySelector('body>nav>button[data-tab="list"]');if(!n?.hasAttribute('data-valentia-command-glint'))return false;
     const x=parseFloat(n.style.getPropertyValue('--ve-command-light-x')),y=parseFloat(n.style.getPropertyValue('--ve-command-light-y'));
     const m=getComputedStyle(n).boxShadow.match(/(-?\d+(?:\.\d+)?)px\s+(-?\d+(?:\.\d+)?)px/);
     return x*sign>3&&y*sign>2&&m&&Math.abs(Number(m[1])-x)<.35&&Math.abs(Number(m[2])-y)<.35;
    },sign,{timeout:10000});}
    catch(error){
     const state=await list.evaluate(n=>{
      const nav=n.parentElement,ring=nav.querySelector('[data-valentia-rim-ring]');
      return {style:document.documentElement.dataset.valentiaStyle,optics:document.documentElement.dataset.valentiaOptics,visible:!document.hidden,hasFocus:document.hasFocus(),focusedTag:document.activeElement?.tagName,dialog:!!document.querySelector('dialog[open]'),reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,blocker:n.closest('[hidden],[inert],dialog,[data-schola-optics-ready],[data-valentia-rim-moving]')?.tagName||null,moving:nav.hasAttribute('data-valentia-rim-moving'),animations:ring?.getAnimations().map(a=>({state:a.playState,time:a.currentTime})),popup:!!document.querySelector('[data-valentia-popup-clip]'),guide:!!document.querySelector('[data-valentia-dialog-clip]'),glint:n.hasAttribute('data-valentia-command-glint'),offset:[n.style.getPropertyValue('--ve-command-light-x'),n.style.getPropertyValue('--ve-command-light-y')],scroll:[scrollX,scrollY]};
     });
     throw Error(engine+' bronze command reflection '+sign+': '+JSON.stringify({button:await inspect(),state}),{cause:error});
    }
   };
   const initial=await inspect();assert.equal(initial.ready,false);assert.notEqual(initial.selected,'page');
   // The active tab must retain its bronze selection border. The base
   // compound selector contains IDs and must not outrank this rule.
   const selectedShadows=await route.evaluate(n=>getComputedStyle(n).boxShadow);
   assert.match(selectedShadows,/0px 0px 0px 1px inset/);
   await pointer('pointermove','left');await waitLight(1);const left=await inspect();
   await pointer('pointermove','right');await waitLight(-1);const right=await inspect();
   assert.notEqual(left.shadow,initial.shadow);assert.notEqual(left.shadow,right.shadow);
   for(const sample of [left,right]){
    for(const key of ['geometry','label'])assert.ok(sample[key].every((v,i)=>Math.abs(v-initial[key][i])<.75),JSON.stringify({initial,sample}));
    for(const key of ['fill','image','ink','selected','text','ready'])assert.equal(sample[key],initial[key]);
   }
   await plain.screenshot({path:path.join(root,'glass-screenshots',engine+'-navigation-fallback-rim.png'),animations:'disabled'});
   await list.focus();await plain.waitForFunction(()=>!document.querySelector('[data-valentia-command-glint]'));await list.blur();
   await pointer('pointerdown','left','touch');await plain.waitForFunction(()=>document.querySelector('body>nav>button[data-tab="list"]').hasAttribute('data-valentia-command-glint'));
   await pointer('pointercancel','left','touch');await plain.waitForFunction(()=>!document.querySelector('[data-valentia-command-glint]'));
   await pointer('pointermove','right','touch');await plain.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.equal(await list.getAttribute('data-valentia-command-glint'),null);
   // A complete short touch between rendering frames may illuminate
   // the native tab, but must never trigger navigation itself.
   const touchAudit=await list.evaluate(n=>{
    const r=n.getBoundingClientRect(),box=()=>{const q=n.getBoundingClientRect(),s=getComputedStyle(n);return {geometry:[q.x,q.y,q.width,q.height],fill:s.backgroundColor,image:s.backgroundImage,ink:s.color,label:n.textContent,selected:n.getAttribute('aria-current'),transform:s.transform,opacity:s.opacity};};
    const before=box(),event=(type,id,x=r.left+r.width/2,y=r.top+r.height/2,primary=true,target=n)=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:id,isPrimary:primary,button:0,clientX:x,clientY:y}));
    let clicks=0;const listener=()=>clicks++;n.addEventListener('click',listener);
    try{
     event('pointerdown',81);event('pointerup',81);
     const clip=n.querySelector(':scope>[data-valentia-touch-clip]'),ring=clip?.firstElementChild,a=ring?.getAnimations()[0];
     if(!a)return {missing:true,before,style:document.documentElement.dataset.valentiaStyle,optics:document.documentElement.dataset.valentiaOptics,focus:document.activeElement?.tagName,moving:!!n.closest('[data-valentia-rim-moving]')};
     a.pause();a.currentTime=55;
     return {before,after:box(),duration:a.effect.getTiming().duration,opacity:Number(getComputedStyle(ring).opacity),transform:getComputedStyle(ring).transform,inert:clip.inert,aria:clip.getAttribute('aria-hidden'),pointer:getComputedStyle(clip).pointerEvents,contained:getComputedStyle(clip).contain.includes('paint'),clicks,count:document.querySelectorAll('[data-valentia-touch-clip]').length};
    }finally{n.removeEventListener('click',listener);}
   });
   assert.ok(!touchAudit.missing,JSON.stringify(touchAudit));assert.deepEqual(touchAudit.after,touchAudit.before);
   assert.equal(touchAudit.duration,160);assert.ok(touchAudit.opacity>.2&&touchAudit.transform!=='none');
   assert.equal(touchAudit.inert,true);assert.equal(touchAudit.aria,'true');assert.equal(touchAudit.pointer,'none');assert.equal(touchAudit.contained,true);assert.equal(touchAudit.clicks,0);assert.equal(touchAudit.count,1);
   await plain.screenshot({path:path.join(root,'glass-screenshots',engine+'-bronze-touch-echo.png'),animations:'allow'});
   await list.evaluate(n=>n.querySelector('[data-valentia-touch-ring]')?.getAnimations()[0]?.play());
   await plain.waitForFunction(()=>!document.querySelector('[data-valentia-touch-clip],[data-valentia-touch-static]'));
   const rejected=await list.evaluate(n=>{
    const r=n.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,counts=[];
    const event=(type,id,dx=0,primary=true,target=n)=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:id,isPrimary:primary,button:0,clientX:x+dx,clientY:y}));
    const check=()=>counts.push(document.querySelectorAll('[data-valentia-touch-clip]').length);
    event('pointerdown',82);event('pointermove',82,15);event('pointermove',82);event('pointerup',82);check();
    event('pointerdown',83);event('pointercancel',83);event('pointerup',83);check();
    event('pointerdown',84);event('pointerdown',85,0,false);event('pointerup',84);check();
    event('pointerdown',86);event('pointerup',86,r.width,true,document.body);check();
    event('pointerdown',87);window.dispatchEvent(new Event('scroll'));event('pointerup',87);check();
    return counts;
   });
   assert.deepEqual(rejected,[0,0,0,0,0]);
   await plain.emulateMedia({reducedMotion:'reduce'});
   await plain.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.querySelector('[data-valentia-touch-clip]'));
   const reduced=await list.evaluate(n=>{
    const r=n.getBoundingClientRect();
    for(const type of ['pointerdown','pointerup'])n.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:88,isPrimary:true,button:0,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
    return {motion:matchMedia('(prefers-reduced-motion: reduce)').matches,count:document.querySelectorAll('[data-valentia-touch-clip]').length};
   });
   assert.deepEqual(reduced,{motion:true,count:0});
   await plain.emulateMedia({reducedMotion:'no-preference'});
   await plain.waitForFunction(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&document.documentElement.dataset.valentiaOptics==='fallback'&&!document.querySelector('[data-valentia-rim-moving]'));
   // Observe the native selection motion before clicking. While it
   // travels, a pointer event cannot add a second reflection.
   await plain.evaluate(()=>{
    const nav=document.querySelector('body>nav');window.__movingBronze=false;
    const observer=new MutationObserver(()=>{
     if(!nav.hasAttribute('data-valentia-rim-moving'))return;
     const a=nav.querySelector('[data-valentia-rim-ring]')?.getAnimations()[0];if(!a)return;
     a.pause();a.currentTime=110;window.__movingBronze=true;
    });observer.observe(nav,{attributes:true,attributeFilter:['data-valentia-rim-moving']});window.__stopMovingBronze=()=>observer.disconnect();
   });
   await list.tap();assert.equal(await list.getAttribute('aria-current'),'page');
   await plain.waitForFunction(()=>window.__movingBronze);
   await pointer('pointermove','left');
   await plain.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.equal(await list.getAttribute('data-valentia-command-glint'),null);
   const movingEcho=await list.evaluate(n=>{
    const r=n.getBoundingClientRect();
    for(const type of ['pointerdown','pointerup'])n.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:89,isPrimary:true,button:0,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
    return document.querySelectorAll('[data-valentia-touch-clip]').length;
   });
   assert.equal(movingEcho,0);
   await plain.evaluate(()=>{window.__stopMovingBronze();delete window.__stopMovingBronze;delete window.__movingBronze;document.querySelector('body>nav [data-valentia-rim-ring]').getAnimations()[0]?.play();});
   await plain.waitForFunction(()=>!document.querySelector('[data-valentia-rim-moving]'));
   assert.equal(await plain.locator('.list-item').count(),8);
   assert.equal(await plain.locator('[data-schola-optics-canvas]').count(),0);
   // Public consultation cards share the same 160 ms native touch echo.
   // First let the independent arrival and selection contours finish.
   const publicCard=plain.locator('#main button.list-item[data-open="1"]');
   await publicCard.scrollIntoViewIfNeeded();await publicCard.blur();await plain.mouse.move(1,1);
   await plain.waitForFunction(()=>document.querySelector('#main button.list-item[data-open="1"]')?.hasAttribute('data-valentia-card-command')&&
     document.documentElement.dataset.valentiaOptics==='fallback'&&!document.querySelector('[data-valentia-card-arrival-clip],[data-valentia-rim-moving],[data-valentia-card-glint],[data-valentia-motion]'));
   const cardEcho=await publicCard.evaluate(n=>{
    const r=n.getBoundingClientRect(),label=n.querySelector('.list-title,strong')||n;
    const state=()=>{const q=n.getBoundingClientRect(),l=label.getBoundingClientRect(),s=getComputedStyle(n);return {geometry:[q.x,q.y,q.width,q.height],label:[l.x-q.x,l.y-q.y,l.width,l.height],fill:s.backgroundColor,image:s.backgroundImage,ink:s.color,shadow:s.boxShadow,text:n.textContent,command:n.getAttribute('data-open'),transform:s.transform,scale:s.scale,opacity:s.opacity};};
    const event=(type,id,dx=0,primary=true,target=n)=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:id,isPrimary:primary,button:0,clientX:r.left+r.width/2+dx,clientY:r.top+r.height/2}));
    const before=state();let clicks=0;const listener=()=>clicks++;n.addEventListener('click',listener);
    try{
     event('pointerdown',91);event('pointerup',91);
     const clip=n.querySelector(':scope>[data-valentia-touch-clip]'),ring=clip?.firstElementChild,a=ring?.getAnimations()[0];
     if(!a)return {missing:true,before,style:document.documentElement.dataset.valentiaStyle,optics:document.documentElement.dataset.valentiaOptics,focus:document.activeElement?.tagName,marked:n.hasAttribute('data-valentia-card-command'),arrival:!!n.querySelector('[data-valentia-card-arrival-clip]')};
     a.pause();a.currentTime=55;
     const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
     return {before,after:state(),duration:a.effect.getTiming().duration,opacity:Number(getComputedStyle(ring).opacity),inert:clip.inert,aria:clip.getAttribute('aria-hidden'),pointer:getComputedStyle(clip).pointerEvents,contained:getComputedStyle(clip).contain.includes('paint'),hit:n.contains(hit)&&!hit?.closest('[data-valentia-touch-clip]'),clicks,count:document.querySelectorAll('[data-valentia-touch-clip]').length};
    }finally{n.removeEventListener('click',listener);}
   });
   assert.ok(!cardEcho.missing,JSON.stringify(cardEcho));assert.deepEqual(cardEcho.after,cardEcho.before);
   assert.equal(cardEcho.duration,160);assert.ok(cardEcho.opacity>.2);
   assert.deepEqual([cardEcho.inert,cardEcho.aria,cardEcho.pointer,cardEcho.contained,cardEcho.hit,cardEcho.clicks,cardEcho.count],[true,'true','none',true,true,0,1]);
   await plain.screenshot({path:path.join(root,'glass-screenshots',engine+'-catalogue-touch-echo.png'),animations:'allow'});
   await publicCard.evaluate(n=>n.querySelector('[data-valentia-touch-ring]')?.getAnimations()[0]?.play());
   await plain.waitForFunction(()=>!document.querySelector('[data-valentia-touch-clip],[data-valentia-touch-static]'));
   const cardRejected=await publicCard.evaluate(n=>{
    const r=n.getBoundingClientRect(),counts=[];
    const event=(type,id,dx=0,primary=true,target=n)=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:id,isPrimary:primary,button:0,clientX:r.left+r.width/2+dx,clientY:r.top+r.height/2}));
    const check=()=>counts.push(document.querySelectorAll('[data-valentia-touch-clip]').length);
    event('pointerdown',92);event('pointermove',92,15);event('pointermove',92);event('pointerup',92);check();
    event('pointerdown',93);event('pointerdown',94,0,false);event('pointerup',93);check();
    event('pointerdown',95);window.dispatchEvent(new Event('scroll'));event('pointerup',95);check();
    n.setAttribute('aria-busy','true');try{event('pointerdown',96);event('pointerup',96);check();}finally{n.removeAttribute('aria-busy');}
    n.setAttribute('data-schola-optics-host','test');try{event('pointerdown',97);event('pointerup',97);check();}finally{n.removeAttribute('data-schola-optics-host');}
    // Temporarily withdraw the public-consultation boundary, without
    // changing any record or inventing a registered pupil.
    const banner=n.parentElement.querySelector(':scope > .consultation-banner'),sibling=banner.nextSibling;
    banner.remove();try{event('pointerdown',98);event('pointerup',98);check();}finally{n.parentElement.insertBefore(banner,sibling);}
    return counts;
   });
   assert.deepEqual(cardRejected,[0,0,0,0,0,0]);
   await plain.emulateMedia({reducedMotion:'reduce'});
   const cardReduced=await publicCard.evaluate(n=>{
    const r=n.getBoundingClientRect();
    for(const type of ['pointerdown','pointerup'])n.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'touch',pointerId:99,isPrimary:true,button:0,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
    return {motion:matchMedia('(prefers-reduced-motion: reduce)').matches,count:document.querySelectorAll('[data-valentia-touch-clip]').length};
   });
   assert.deepEqual(cardReduced,{motion:true,count:0});
   await plain.emulateMedia({reducedMotion:'no-preference'});
   await plain.waitForFunction(()=>document.documentElement.dataset.valentiaOptics==='fallback');
   await publicCard.press('Enter');await plain.locator('#latin-text').waitFor();
   await plain.waitForFunction(()=>!document.querySelector('[data-valentia-card-command],[data-valentia-touch-clip],[data-valentia-touch-static]'));
   assert.equal(await plain.evaluate(()=>localStorage.getItem('valentia-epigraphica-v1')),originalRecord);
   assert.deepEqual(fallbackErrors,[]);
  }finally{await fallback.close();}
  await page.bringToFront();
  await page.goto(base);
  await page.getByText('Disponible sin conexión',{exact:true}).waitFor();
  await page.waitForFunction(()=>document.documentElement.dataset.valentiaStyle==='classic'&&!!navigator.serviceWorker.controller);
  assert.equal(await page.locator('[data-schola-optics-canvas]').count(),0);
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('/glass/engine.js'))),false);
  const original=await page.evaluate(()=>localStorage.getItem('valentia-epigraphica-v1'));
  // Shut down the real HTTP origin in both engines before the first GPU load.
  await new Promise((ok,fail)=>{server.close(e=>e?fail(e):ok());server.closeAllConnections();});
  disconnected=true;
  await assert.rejects(fetch(base,{cache:'no-store',signal:AbortSignal.timeout(3000)}));
  await page.locator('.device-preparation summary').tap();
  const picker=page.locator('#valentia-style');assert.equal(await picker.inputValue(),'classic');
  await picker.selectOption('glass');
  await page.waitForFunction(()=>['webgl','fallback'].includes(document.documentElement.dataset.valentiaOptics),{},{timeout:30000});
  const optical=await page.locator('html').getAttribute('data-valentia-optics')==='webgl';
  if(engine==='chromium')assert.equal(optical,true);
  await picker.scrollIntoViewIfNeeded();await picker.focus();
  const snapshot=()=>picker.evaluate(n=>({w:n.offsetWidth,h:n.offsetHeight,arrow:getComputedStyle(n).backgroundImage,shadow:getComputedStyle(n).boxShadow,value:n.value,focused:n===document.activeElement}));
  const before=await snapshot(),fr=await picker.boundingBox();assert.ok(fr&&fr.width>12&&fr.height>8);
  assert.ok(await picker.evaluate(n=>!getComputedStyle(n).transitionProperty.split(',').map(s=>s.trim()).some(s=>s==='all'||s==='box-shadow')));
  const pointer=async(type,x,y,pointerType='mouse')=>picker.dispatchEvent(type,{pointerType,isPrimary:true,pointerId:7,button:0,clientX:x,clientY:y,bubbles:true});
  const fl=fr.x+4,fx=fr.x+fr.width-4,fy=fr.y+fr.height/2;
  await pointer('pointermove',fl,fy);await page.waitForFunction(()=>parseFloat(document.querySelector('#valentia-style').style.getPropertyValue('--ve-field-light-x'))>2);
  const lit=await snapshot();assert.notEqual(lit.shadow,before.shadow);assert.deepEqual({...lit,shadow:before.shadow},before);
  await pointer('pointermove',fx,fy);await page.waitForFunction(()=>parseFloat(document.querySelector('#valentia-style').style.getPropertyValue('--ve-field-light-x'))< -2);
  assert.notEqual((await snapshot()).shadow,lit.shadow);
  await pointer('pointerout',fx,fy);await page.waitForFunction(()=>!document.querySelector('[data-valentia-field-glint]'));assert.deepEqual(await snapshot(),before);
  await pointer('pointerdown',fl,fy,'touch');await page.waitForFunction(()=>document.querySelector('#valentia-style').hasAttribute('data-valentia-field-glint'));
  await pointer('pointercancel',fl,fy,'touch');await page.waitForFunction(()=>!document.querySelector('[data-valentia-field-glint]'));
  assert.equal(await picker.inputValue(),'glass');await picker.blur();
  // Real native disclosure: open by keyboard, animate only an inert rim.
  const prep=page.locator('body > details.device-preparation'),prepSummary=prep.locator(':scope > summary');
  await prepSummary.scrollIntoViewIfNeeded();
  await prepSummary.press('Enter');assert.equal(await prep.evaluate(n=>n.open),false);
  await page.evaluate(()=>{
   const panel=document.querySelector('body > details.device-preparation');
   window.__popupAudit=null;
   const box=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
   const observer=new MutationObserver(()=>{
    const clip=panel.querySelector(':scope > [data-valentia-popup-clip]'),ring=clip?.firstElementChild,a=ring?.getAnimations()[0];
    if(!a)return;
    const field=panel.querySelector('#valentia-style');
    window.__popupAudit={panel:box(panel),field:box(field),inert:clip.inert,aria:clip.getAttribute('aria-hidden'),pointer:getComputedStyle(clip).pointerEvents,duration:a.effect.getTiming().duration,transform:getComputedStyle(panel).transform,value:field.value};
   });observer.observe(panel,{childList:true});
   window.__stopPopupAudit=()=>observer.disconnect();
  });
  await prepSummary.press('Enter');assert.equal(await prep.evaluate(n=>n.open),true);
  await page.waitForFunction(()=>window.__popupAudit!==null);
  const pop=await page.evaluate(()=>window.__popupAudit);
  assert.equal(pop.inert,true);assert.equal(pop.aria,'true');assert.equal(pop.pointer,'none');assert.equal(pop.duration,650);assert.equal(pop.transform,'none');assert.equal(pop.value,'glass');
  await picker.focus();await page.waitForFunction(()=>!document.querySelector('[data-valentia-popup-clip],[data-valentia-popup-static]'));
  const settledPopup=await page.evaluate(()=>{
   const p=document.querySelector('body > details.device-preparation'),f=p.querySelector('#valentia-style');
   const box=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
   return {panel:box(p),field:box(f),value:f.value,focused:f===document.activeElement};
  });
  assert.deepEqual(settledPopup.panel.slice(2),pop.panel.slice(2));assert.deepEqual(settledPopup.field.slice(2),pop.field.slice(2));
  assert.ok(Math.abs((settledPopup.field[0]-settledPopup.panel[0])-(pop.field[0]-pop.panel[0]))<.5);
  assert.ok(Math.abs((settledPopup.field[1]-settledPopup.panel[1])-(pop.field[1]-pop.panel[1]))<.5);
  assert.equal(settledPopup.focused,true);assert.equal(settledPopup.value,pop.value);
  await page.evaluate(()=>{window.__stopPopupAudit();delete window.__stopPopupAudit;delete window.__popupAudit;});
  await picker.blur();
  // Test actual mounted descriptor without invoking any document command.
  const nativePressAudit=await page.evaluate(async path=>{
   const {mountGlassSurface}=await import(path),api=await import(path.replace('surface.js','engine.js'));
   const button=document.createElement('button');button.type='button';button.textContent='Óptica';
   Object.assign(button.style,{position:'fixed',left:'60px',top:'60px',width:'44px',height:'44px',zIndex:'9999'});
   document.body.append(button);let view,wakes=0,clicks=0;
   button.addEventListener('click',()=>clicks++);
   const engine={resolveColor:()=>[245,245,245,1],add:v=>{view=v;},remove(){},wake(){wakes++;},light(){}};
   const session=mountGlassSurface(button,'button',engine,api,{drawDom(){},drawAround(){}},{captureRoot:button,theme:()=> 'light',touchFeedback:true});
   if(!session)throw Error('native press surface not mounted');
   const event=(target,type,id,extra={})=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerType:'mouse',pointerId:id,isPrimary:true,button:0,buttons:1,...extra}));
   const settle=()=>{for(let i=0;i<120;i++)view.step(1/60,false);};
   try{
    view.visible=true;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const initial=view.lens(true),rect=button.getBoundingClientRect(),before=wakes;
    for(let i=0;i<30;i++)event(window,'pointerup',i,{buttons:0});
    event(button,'pointerdown',1,{button:2});event(button,'pointerdown',2,{isPrimary:false});
    const idle=wakes===before;
    event(button,'pointerdown',1,{pointerType:'touch'});settle();const pressed=view.lens(true),started=wakes;
    event(window,'pointercancel',9);event(button,'pointerdown',1,{pointerType:'touch'});
    const unrelated=wakes===started;settle();const retained=view.lens(true);
    event(window,'pointercancel',1,{pointerType:'touch',buttons:0});settle();const rest=view.lens(true);
    const ended=wakes;event(window,'pointerup',1,{buttons:0});const repeat=wakes===ended;
    const cx=rect.left+22,cy=rect.top+22;
    const startTouch=id=>event(button,'pointerdown',id,{pointerType:'touch',clientX:cx,clientY:cy});
    const endTouch=id=>event(button,'pointerup',id,{pointerType:'touch',clientX:cx,clientY:cy,buttons:0});
    const sizeAfter=()=>{for(let i=0;i<5;i++)view.step(1/60,false);return view.lens(true);};
    startTouch(3);endTouch(3);const echoed=sizeAfter();
    const pulse=echoed.hx>rest.hx+.1&&Math.abs(echoed.cx-rest.cx)<.01;settle();
    const pulseSettled=Math.abs(view.lens(true).hx-rest.hx)<.01;
    startTouch(4);event(window,'pointercancel',4,{pointerType:'touch',clientX:cx,clientY:cy,buttons:0});
    const cancelled=Math.abs(sizeAfter().hx-rest.hx)<.01;settle();
    startTouch(5);event(button,'pointermove',5,{pointerType:'touch',clientX:cx+15,clientY:cy});endTouch(5);
    const dragged=Math.abs(sizeAfter().hx-rest.hx)<.01;settle();
    startTouch(6);window.dispatchEvent(new Event('scroll'));endTouch(6);
    const scrolled=Math.abs(sizeAfter().hx-rest.hx)<.01;settle();
    startTouch(7);endTouch(7);view.step(1/60,true);
    const still=Math.abs(view.lens(true).hx-rest.hx)<.01;settle();
    startTouch(8);button.disabled=true;endTouch(8);
    const disabled=Math.abs(sizeAfter().hx-rest.hx)<.01;button.disabled=false;settle();
    startTouch(9);event(window,'pointerup',9,{pointerType:'touch',clientX:cx,clientY:cy,buttons:0});
    const outside=Math.abs(sizeAfter().hx-rest.hx)<.01;settle();
    const noSyntheticClick=clicks===0;
    button.click();const after=button.getBoundingClientRect();
    return {idle,unrelated,repeat,pulse,pulseSettled,cancelled,dragged,scrolled,still,disabled,outside,noSyntheticClick,pressed:pressed.hx>initial.hx+.3,held:Math.abs(pressed.hx-retained.hx)<.01,settled:Math.abs(rest.hx-initial.hx)<.01,fixed:rect.x===after.x&&rect.y===after.y&&rect.width===after.width&&rect.height===after.height,native:clicks===1&&button.textContent==='Óptica'};
   }finally{session.dispose();button.remove();}
  },base+'glass/surface.js');
  assert.deepEqual(nativePressAudit,{idle:true,unrelated:true,repeat:true,pulse:true,pulseSettled:true,cancelled:true,dragged:true,scrolled:true,still:true,disabled:true,outside:true,noSyntheticClick:true,pressed:true,held:true,settled:true,fixed:true,native:true});
  await page.locator('.device-preparation summary').tap();
  await page.locator('#consult-start').tap();
  const nav=page.locator('body > nav');
  await page.waitForFunction(()=>document.querySelector('body>nav>[data-valentia-rim-clip]'));
  const settled=()=>page.waitForFunction(()=>{
   const n=document.querySelector('body>nav'),s=n.querySelector('button[aria-current="page"]:not([hidden])'),r=n.querySelector('[data-valentia-rim-ring]');if(!s||!r)return false;
   const a=s.getBoundingClientRect(),b=r.getBoundingClientRect();return !r.getAnimations().length&&Math.abs(a.left-b.left)<2&&Math.abs(a.top-b.top)<2&&Math.abs(a.width-b.width)<1;
  });
  await settled();
  assert.equal(await nav.locator('[data-valentia-rim-clip]').evaluate(n=>n.inert&&n.getAttribute('aria-hidden')==='true'&&getComputedStyle(n).contain.includes('paint')&&getComputedStyle(n).pointerEvents==='none'),true);
  assert.equal(await nav.evaluate(el=>getComputedStyle(el).position),'fixed');
  if(optical){
   await page.waitForFunction(()=>document.querySelector('body > nav').dataset.scholaOpticsReady==='tabs');
   assert.ok(await nav.locator(':scope > canvas').evaluate(canvas=>canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some((v,i)=>i%4===3&&v>12)));
   const guard=await nav.locator(':scope > canvas').evaluate(canvas=>{const root=document.documentElement,old=root.dataset.theme;try{root.dataset.theme='oled';return getComputedStyle(canvas).visibility==='hidden';}finally{root.dataset.theme=old;}});assert.equal(guard,true);
  }
  // Use native consultation navigation in a stable tablet layout. Pause
  // the first contour in mid-flight and immediately retarget it.
  await page.setViewportSize({width:820,height:844});
  await nav.locator('[data-tab=list]').tap();
  await settled();
  await page.waitForFunction(()=>!document.querySelector('[data-valentia-card-arrival-clip]'));
  // Audit the next real catalogue arrival. Only the decorative ring may
  // animate; labels, ink, hit areas and the registered data remain untouched.
  await page.evaluate(()=>{
   const main=document.querySelector('#main'),seen=new WeakSet();
   const geometry=n=>{const r=n.getBoundingClientRect(),t=n.querySelector('.list-title').getBoundingClientRect(),s=getComputedStyle(n);return {w:r.width,h:r.height,title:[t.x-r.x,t.y-r.y,t.width,t.height],ink:s.color,fill:s.backgroundColor,transform:s.transform,scale:s.scale,opacity:s.opacity};};
   window.__cardArrivalAudit={baseline:[...main.querySelectorAll(':scope>button.list-item[data-open]')].map(geometry),samples:[]};
   const observer=new MutationObserver(()=>{
    for(const host of main.querySelectorAll(':scope>button.list-item[data-open]')){
     const clip=host.querySelector(':scope>[data-valentia-card-arrival-clip]'),ring=clip?.firstElementChild,a=ring?.getAnimations()[0];
     if(!a||seen.has(a))continue;
     seen.add(a);const timing=a.effect.getTiming();a.pause();a.currentTime=timing.delay+180;
     window.__cardArrivalAudit.samples.push({index:[...main.querySelectorAll(':scope>button.list-item[data-open]')].indexOf(host),geometry:geometry(host),duration:timing.duration,delay:timing.delay,inert:clip.inert,aria:clip.getAttribute('aria-hidden'),pointer:getComputedStyle(clip).pointerEvents,contained:getComputedStyle(clip).contain.includes('paint'),ringOpacity:Number(getComputedStyle(ring).opacity),ringTransform:getComputedStyle(ring).transform,hostAnimations:host.getAnimations().filter(x=>x.effect?.getKeyframes().some(k=>['transform','translate','scale','opacity'].some(p=>p in k))).length,canvas:!!host.querySelector('[data-schola-optics-canvas]')});
    }
   });observer.observe(main,{childList:true,subtree:true});window.__stopCardArrivalAudit=()=>observer.disconnect();
  });
  await page.evaluate(()=>{
   const group=document.querySelector('body>nav');
   const box=n=>{const r=n.getBoundingClientRect(),g=group.getBoundingClientRect();return [r.x-g.x,r.y-g.y,r.width,r.height];};
   const seen=new WeakSet();window.__rimAudit={initial:box(group.querySelector('[data-valentia-rim-ring]')),samples:[]};
   const observer=new MutationObserver(()=>{
    const ring=group.querySelector('[data-valentia-rim-ring]'),a=ring?.getAnimations()[0];
    if(!a||seen.has(a)||window.__rimAudit.samples.length>=2)return;
    const selected=group.querySelector('button[aria-current="page"]');
    seen.add(a);a.pause();a.currentTime=window.__rimAudit.samples.length===0?110:0;
    window.__rimAudit.samples.push({actual:box(ring),target:box(selected),tab:selected.dataset.tab,duration:a.effect.getTiming().duration,inert:ring.parentNode.inert,pointer:getComputedStyle(ring).pointerEvents});
   });observer.observe(group,{attributes:true,attributeFilter:['style']});
   window.__stopRimAudit=()=>observer.disconnect();
  });
  await nav.locator('[data-tab=route]').tap();
  assert.ok(await page.locator('#map').isVisible());
  await page.waitForFunction(()=>window.__rimAudit.samples.length===1);
  await nav.locator('[data-tab=list]').tap();
  assert.equal(await nav.locator('[data-tab=list]').getAttribute('aria-current'),'page');
  assert.equal(await page.locator('.list-item').count(),8);
  await page.waitForFunction(()=>window.__rimAudit.samples.length===2);
  const continuity=await page.evaluate(()=>window.__rimAudit),[first,second]=continuity.samples;
  const difference=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
  assert.equal(first.tab,'route');assert.equal(second.tab,'list');
  assert.equal(first.duration,440);assert.equal(second.duration,440);
  assert.ok(first.inert&&second.inert&&first.pointer==='none'&&second.pointer==='none');
  assert.ok(difference(first.actual,continuity.initial)>1&&difference(first.actual,first.target)>1,JSON.stringify(continuity));
  assert.ok(difference(first.actual,second.actual)<1.5,'Selection rim jumped: '+JSON.stringify(continuity));
  await page.evaluate(()=>{
   window.__stopRimAudit();delete window.__stopRimAudit;delete window.__rimAudit;
   document.querySelector('body>nav [data-valentia-rim-ring]').getAnimations()[0]?.play();
  });
  await settled();
  {
   await page.waitForFunction(()=>window.__cardArrivalAudit.samples.length>=1);
   const audit=await page.evaluate(()=>window.__cardArrivalAudit);
   assert.ok(audit.samples.length<=3,JSON.stringify(audit.samples));
   assert.deepEqual(audit.samples.map(x=>x.delay).sort((a,b)=>a-b),audit.samples.map((_,i)=>55*i));
   for(const sample of audit.samples){
    assert.equal(sample.duration,520);assert.equal(sample.inert,true);assert.equal(sample.aria,'true');assert.equal(sample.pointer,'none');assert.equal(sample.contained,true);assert.ok(sample.ringOpacity>.1&&sample.ringTransform!=='none');assert.equal(sample.hostAnimations,0);assert.equal(sample.canvas,false);
    const before=audit.baseline[sample.index],after=sample.geometry;
    for(const key of ['w','h'])assert.ok(Math.abs(before[key]-after[key])<.75);
    assert.ok(after.title.every((v,i)=>Math.abs(v-before.title[i])<.75),JSON.stringify({before,after}));
    for(const key of ['ink','fill','transform','scale','opacity'])assert.equal(after[key],before[key]);
   }
   await page.screenshot({path:path.join(root,'glass-screenshots',engine+'-catalogue-arrival.png'),animations:'allow'});
   await page.evaluate(()=>{
    window.__stopCardArrivalAudit();delete window.__stopCardArrivalAudit;delete window.__cardArrivalAudit;
    for(const ring of document.querySelectorAll('[data-valentia-card-arrival-ring]'))ring.getAnimations()[0]?.play();
   });
   await page.waitForFunction(()=>!document.querySelector('[data-valentia-card-arrival-clip],[data-valentia-card-arrival-static]'));
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('valentia-epigraphica-v1')),original);
  // Public catalogue only. Check actual painted reflections on native
  // inscription buttons, without opening or reading an inscription.
  const card=page.locator('#main button.list-item[data-open]').first();
  await page.waitForFunction(()=>document.querySelectorAll('#main [data-valentia-card-command]').length===8&&!document.querySelector('#main [data-valentia-motion],#main [data-valentia-card-arrival-clip]'));
  await card.scrollIntoViewIfNeeded();
  await page.mouse.move(1,1);
  const cardState=()=>card.evaluate(n=>{
   const r=n.getBoundingClientRect(),t=n.querySelector('.list-title').getBoundingClientRect(),s=getComputedStyle(n);
   return {rect:[r.x,r.y,r.width,r.height],label:[t.x-r.x,t.y-r.y,t.width,t.height],light:[parseFloat(n.style.getPropertyValue('--ve-card-light-x')),parseFloat(n.style.getPropertyValue('--ve-card-light-y'))],transform:s.transform,scale:s.scale,opacity:s.opacity,shadow:s.boxShadow,glint:n.hasAttribute('data-valentia-card-glint')};
  });
  const baseCard=await cardState(),[cx,cy,cw,ch]=baseCard.rect;
  assert.ok(cw>40&&ch>40&&!baseCard.glint);
  const settleLight=()=>page.waitForFunction(()=>{
   const n=document.querySelector('[data-valentia-card-glint]');if(!n)return false;
   const first=getComputedStyle(n).boxShadow.replace(/^rgba?\([^)]*\)\s*/,'').replace(/\s*rgba?\([^)]*\)/g,'').split(',')[0];
   const v=[...first.matchAll(/(-?\d+(?:\.\d+)?)px/g)].map(m=>Number(m[1]));
   return v.length>=4&&Math.abs(v[0]-parseFloat(n.style.getPropertyValue('--ve-card-light-x')))<.35&&Math.abs(v[1]-parseFloat(n.style.getPropertyValue('--ve-card-light-y')))<.35;
  });
  await page.mouse.move(cx+8,cy+8);
  await page.waitForFunction(()=>parseFloat(document.querySelector('[data-valentia-card-glint]')?.style.getPropertyValue('--ve-card-light-x'))>2);
  await settleLight();const left=await cardState();
  await page.mouse.move(cx+cw-8,cy+ch-8);
  await page.waitForFunction(()=>parseFloat(document.querySelector('[data-valentia-card-glint]')?.style.getPropertyValue('--ve-card-light-x'))<-2);
  await settleLight();const right=await cardState();
  assert.ok(left.glint&&right.glint&&left.light[0]>2&&right.light[0]<-2&&left.light[1]>1&&right.light[1]<-1,JSON.stringify({left,right}));
  assert.notEqual(left.shadow,right.shadow);
  for(const current of [left,right]){
   assert.equal(current.transform,'none');assert.equal(current.scale,'none');assert.equal(current.opacity,baseCard.opacity);
   for(const k of ['rect','label'])assert.ok(current[k].every((v,i)=>Math.abs(v-baseCard[k][i])<.75),k+' '+JSON.stringify({current,baseCard}));
  }
  await capture('catalogue-card-light');
  await page.mouse.move(1,1);
  await page.waitForFunction(()=>!document.querySelector('[data-valentia-card-glint]'));
  assert.ok((await cardState()).light.every(Number.isNaN));
  await card.dispatchEvent('pointerdown',{pointerType:'touch',isPrimary:true,pointerId:31,button:0,clientX:cx+8,clientY:cy+8,bubbles:true});
  await page.waitForFunction(()=>!!document.querySelector('[data-valentia-card-glint]'));
  await card.dispatchEvent('pointercancel',{pointerType:'touch',isPrimary:true,pointerId:31,button:0,clientX:cx+8,clientY:cy+8,bubbles:true});
  await page.waitForFunction(()=>!document.querySelector('[data-valentia-card-glint]'));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  await page.mouse.move(cx+8,cy+8);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  assert.equal(await page.locator('[data-valentia-card-glint]').count(),0);
  await page.mouse.move(1,1);await page.emulateMedia({reducedMotion:'no-preference'});
  await page.waitForFunction(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
  assert.equal(await page.evaluate(()=>localStorage.getItem('valentia-epigraphica-v1')),original);
  for(const width of [320,390,820,1180]){
   await page.setViewportSize({width,height:844});
   await nav.locator('[data-tab=list]').tap();
   assert.equal(await nav.locator('[data-tab=list]').getAttribute('aria-current'),'page');
   assert.equal(await page.locator('.list-item').count(),8);
   await settled();
   assert.match(await page.locator('.list-item').first().evaluate(n=>getComputedStyle(n).boxShadow),/inset/);
   assert.equal(await nav.evaluate(n=>getComputedStyle(n).position),'fixed');
   if(width===820&&optical){
    await page.waitForFunction(()=>[...document.querySelectorAll('#main .list-item[data-schola-optics-ready="surface"] > canvas')].some(c=>{
     if(c.width<2||c.height<2)return false;return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>12);
    }),null,{timeout:30000});
   }
   const bounded=await page.evaluate(()=>{
    const hosts=[...document.querySelectorAll('#main [data-schola-optics-host]')],all=document.querySelectorAll('[data-schola-optics-host]');
    return hosts.length<=2&&all.length<=5&&hosts.every(n=>n.matches('button.list-item[data-open]')&&n.querySelector('[aria-label="Consultar inscripción"]')&&!n.querySelector('input,form,img,svg'));
   });assert.equal(bounded,true);
   if(width===320||width===820)await capture('catalogue-'+width);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+width);
   await nav.locator('[data-tab=route]').tap();
   assert.equal(await nav.locator('[data-tab=route]').getAttribute('aria-current'),'page');
   assert.ok(await page.locator('#map').isVisible());
   await page.waitForFunction(()=>!document.querySelector('[data-valentia-card-command],[data-valentia-card-glint]'));
  }
  await nav.locator('[data-tab=list]').tap();
  await page.locator('.list-item[data-open="1"]').tap();
  await page.waitForFunction(()=>!document.querySelector('[data-valentia-card-command],[data-valentia-card-glint]'));

  const disclosureTest=page.locator('.inscription-translation'),summary=disclosureTest.locator(':scope > summary');
  await summary.scrollIntoViewIfNeeded();
  await page.evaluate(selector=>{
   const details=document.querySelector(selector);
   const audit={native:false,fallback:false};
   window.__disclosureAudit=audit;
   const read=()=>{audit.native||=details.dataset.valentiaDisclosure==='native';audit.fallback||=Boolean(details.querySelector('[data-valentia-motion="disclosure"]'));};
   const observer=new MutationObserver(read);observer.observe(details,{subtree:true,attributes:true,attributeFilter:['data-valentia-disclosure','data-valentia-motion']});read();
   window.__stopDisclosureAudit=()=>observer.disconnect();
  },'.inscription-translation');
  if(await disclosureTest.evaluate(n=>n.open))await summary.click();
  await summary.click();
  assert.equal(await disclosureTest.evaluate(n=>n.open),true);
  await page.waitForFunction(()=>window.__disclosureAudit.native||window.__disclosureAudit.fallback);
  const state=await page.evaluate(()=>({...window.__disclosureAudit,supports:CSS.supports('selector(details::details-content)')&&CSS.supports('interpolate-size','allow-keywords')&&CSS.supports('transition-behavior','allow-discrete')}));
  assert.equal(state.supports?state.native:state.fallback,true,JSON.stringify(state));
  await page.waitForFunction(selector=>!document.querySelector(selector).hasAttribute('data-valentia-disclosure')&&!document.querySelector(selector+' [data-valentia-motion]'),'.inscription-translation');
  await capture('translation-open');
  await summary.press('Enter');assert.equal(await disclosureTest.evaluate(n=>n.open),false);
  await page.waitForFunction(selector=>!document.querySelector(selector).hasAttribute('data-valentia-disclosure'),'.inscription-translation');
  await page.evaluate(()=>{window.__stopDisclosureAudit();delete window.__stopDisclosureAudit;delete window.__disclosureAudit;});
  await page.locator('#how-it-works').scrollIntoViewIfNeeded();
  await page.evaluate(()=>{
   const guide=document.querySelector('#student-guide');
   window.__guideAudit=null;
   const observer=new MutationObserver(()=>{
    const clip=guide.querySelector(':scope > [data-valentia-dialog-clip]'),ring=clip?.querySelector('[data-valentia-dialog-ring]'),a=ring?.getAnimations()[0];
    if(!clip||!a)return;
    const s=getComputedStyle(guide),r=guide.getBoundingClientRect();
    window.__guideAudit={inert:clip.inert,aria:clip.getAttribute('aria-hidden'),pointer:getComputedStyle(clip).pointerEvents,contained:getComputedStyle(clip).contain.includes('paint'),duration:a.effect.getTiming().duration,transform:s.transform,opacity:s.opacity,focused:guide.contains(document.activeElement),w:r.width,h:r.height};
   });observer.observe(guide,{childList:true});
   window.__stopGuideAudit=()=>observer.disconnect();
  });
  await page.locator('#how-it-works').tap();
  await page.waitForFunction(()=>document.querySelector('#student-guide').open&&document.documentElement.dataset.valentiaOptics==='suspended'&&!document.querySelector('[data-schola-optics-canvas]'));
  assert.equal(await page.locator('#student-guide').evaluate(n=>n.contains(document.activeElement)),true);
  await page.waitForFunction(()=>window.__guideAudit!==null);
  const {w,h,...guideAudit}=await page.evaluate(()=>window.__guideAudit);
  assert.deepEqual(guideAudit,{inert:true,aria:'true',pointer:'none',contained:true,duration:600,transform:'none',opacity:'1',focused:true});
  await page.waitForFunction(()=>!document.querySelector('[data-valentia-dialog-clip]'));
  assert.deepEqual(await page.locator('#student-guide').evaluate(n=>{const r=n.getBoundingClientRect();return [r.width,r.height];}),[w,h]);
  await page.evaluate(()=>{window.__stopGuideAudit();delete window.__stopGuideAudit;delete window.__guideAudit;});
  await capture('guide');
  await page.locator('#close-guide').tap();
  assert.equal(await page.locator('#how-it-works').evaluate(n=>document.activeElement===n),true);
  assert.equal(await page.locator('[data-valentia-dialog-clip]').count(),0);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('#how-it-works').tap();
  await page.waitForFunction(()=>document.querySelector('#student-guide').open);
  assert.equal(await page.locator('[data-valentia-dialog-clip]').count(),0);
  await page.locator('#close-guide').tap();
  await page.emulateMedia({reducedMotion:'no-preference'});
  // Style activation/navigation must leave the complete original record
  // untouched. The explicit native theme action below legitimately persists
  // an empty default record on a fresh device.
  assert.equal(await page.evaluate(()=>localStorage.getItem('valentia-epigraphica-v1')),original);
  await page.evaluate(()=>{
   const seal=document.querySelector('header .seal');window.__sweepAudit=null;
   const observer=new MutationObserver(()=>{
    if(!seal.hasAttribute('data-valentia-local-sweep'))return;
    const s=getComputedStyle(seal,'::after');window.__sweepAudit={name:s.animationName,duration:s.animationDuration,pointer:s.pointerEvents};
   });observer.observe(seal,{attributes:true,attributeFilter:['data-valentia-local-sweep']});
   window.__stopSweepAudit=()=>observer.disconnect();
  });
  for(const mode of ['dark','oled','light']){
   await page.evaluate(()=>window.__sweepAudit=null);
   await page.locator('#theme').tap();
   await page.waitForFunction(mode=>document.documentElement.dataset.theme===mode,mode);
   assert.equal(await page.locator('html').getAttribute('data-valentia-style'),'glass');
   await page.waitForFunction(()=>window.__sweepAudit!==null);
   assert.deepEqual(await page.evaluate(()=>window.__sweepAudit),{name:'valentia-local-sweep',duration:'0.72s',pointer:'none'});
   await page.waitForFunction(()=>!document.querySelector('[data-valentia-local-sweep],[data-valentia-sweep-static]'));
   await settled();await page.waitForFunction(mode=>[...document.querySelectorAll('[data-valentia-optical-theme]')].every(n=>n.dataset.valentiaOpticalTheme===mode),mode);await capture(mode);
  }
  await page.evaluate(()=>{window.__stopSweepAudit();delete window.__stopSweepAudit;delete window.__sweepAudit;});
  assert.ok(await page.locator('#latin-text').isVisible());
  assert.equal(await page.locator('main [data-schola-optics-canvas],dialog [data-schola-optics-canvas]').count(),0);
  const afterThemes=await page.evaluate(()=>localStorage.getItem('valentia-epigraphica-v1'));
  const emptyDefault={answers:{},bank:'current',group:null,theme:'light',started:false,generation:'legacy'};
  assert.deepEqual(JSON.parse(afterThemes),original===null?emptyDefault:{...JSON.parse(original),theme:'light'});
  await page.locator('#consult-register').tap();
  assert.equal(await page.evaluate(()=>localStorage.getItem('valentia-epigraphica-v1')),afterThemes);
  // Registration payload must be exactly the same before/after style changes.
  await page.locator('#group-school').selectOption('veles');
  await page.locator('#group-names').fill('Alumno de prueba\nCompañera de prueba');
  await page.getByRole('button',{name:'Generar QR de inscripción'}).tap();
  await page.locator('#registration-qr svg').waitFor();
  const code=await page.locator('#registration-code').inputValue(),svg=await page.locator('#registration-qr svg').evaluate(el=>new XMLSerializer().serializeToString(el));
  const progress=await page.evaluate(()=>localStorage.getItem('valentia-epigraphica-v1'));
  await page.locator('.device-preparation summary').tap();
  await picker.selectOption('classic');
  assert.equal(await page.locator('[data-schola-glass-active],[data-valentia-rim-clip],[data-valentia-motion],[data-valentia-gleam],[data-valentia-disclosure],[data-valentia-field-glint],[data-valentia-local-sweep],[data-valentia-sweep-static],[data-valentia-card-command],[data-valentia-card-glint],[data-valentia-card-arrival-clip],[data-valentia-card-arrival-static],[data-valentia-command-glint],[data-valentia-rim-moving],[data-valentia-touch-clip],[data-valentia-touch-static]').count(),0);
  await picker.selectOption('glass');
  assert.equal(await page.locator('#registration-code').inputValue(),code);
  assert.equal(await page.locator('#registration-qr svg').evaluate(el=>new XMLSerializer().serializeToString(el)),svg);
  assert.equal(await page.evaluate(()=>localStorage.getItem('valentia-epigraphica-v1')),progress);
  await page.reload();await page.locator('#registration-qr svg').waitFor();
  await page.waitForFunction(()=>document.documentElement.dataset.valentiaStyleChoice==='glass');
  assert.equal(await page.locator('#registration-code').inputValue(),code);
  assert.equal(await page.evaluate(()=>localStorage.getItem('valentia-epigraphica-v1')),progress);
  await page.locator('.device-preparation summary').tap();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches&&document.querySelectorAll('[data-schola-optics-canvas]').length===0);
  await picker.selectOption('auto');
  await page.waitForFunction(()=>document.documentElement.dataset.valentiaStyleChoice==='auto'&&document.documentElement.dataset.valentiaStyle==='classic');
  await picker.selectOption('classic');assert.equal(await page.locator('[data-schola-glass-active]').count(),0);
  assert.equal(await page.locator('#registration-code').inputValue(),code);
  const teacher=await context.newPage();await teacher.goto(base+'teacher.html');
  assert.equal(await teacher.locator('[data-schola-glass-active],#valentia-style').count(),0);
  assert.equal(await teacher.locator('#teacher-password').isVisible(),true);
  assert.deepEqual(errors,[]);
  console.log(engine+': Cristal, real offline lazy import, fixed navigation, four widths, unchanged consultation and registration QR, untouched teacher area.');
 }finally{await context?.close();await browser?.close();if(server&&!disconnected){server.closeAllConnections();await new Promise(ok=>server.close(ok));}}
})().catch(e=>{console.error(e);process.exitCode=1;});
