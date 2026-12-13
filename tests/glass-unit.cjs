const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const text=f=>fs.readFileSync(path.join(root,f),'utf8');
test('Optical assets are local, included in offline cache, and teacher UI is unchanged',()=>{
 const sw=text('sw.js'),html=text('index.html');
 for(const name of ['engine.js','dom-snapshot.js','surface.js','runtime.js','adapter.js','styles.css','valentia.css','LICENSE.txt','upstream.json']){
  assert.ok(sw.includes("'glass/"+name+"'"));
  assert.ok(fs.existsSync(path.join(root,'glass',name)));
 }
 assert.ok(html.includes('src="./glass/adapter.js"'));
 assert.ok(html.includes('href="./glass/valentia.css"'));
 assert.ok(!text('teacher.html').includes('glass/adapter.js'));
 assert.ok(!text('app.js').includes('valentia-style'));
 assert.match(text('glass/surface.js'),/button\[aria-current="page"\]:not\(\[hidden\]\)/);
 assert.match(text('glass/surface.js'),/attributeFilter:\[.*'aria-current'/);
});
test('Style preference is independent of progress and respects accessibility',async()=>{
 const source=text('glass/adapter.js');
 const pref=source.slice(source.indexOf('export const STYLE_KEY'),source.indexOf('export function mountValentiaGlass')).replaceAll('export ','');
 const {STYLE_KEY,readStyle,wantsGlass}=new Function(pref+'\nreturn {STYLE_KEY,readStyle,wantsGlass};')();
 assert.notEqual(STYLE_KEY,'valentia-epigraphica-v1');
 assert.equal(readStyle(),'classic');
 assert.equal(readStyle({getItem(){throw Error('disabled')}}),'classic');
 assert.equal(readStyle({getItem(key){assert.equal(key,STYLE_KEY);return 'glass';}}),'glass');
 assert.equal(readStyle({getItem(){return 'bad'}}),'classic');
 assert.equal(wantsGlass('auto',{motion:true}),false);
 assert.equal(wantsGlass('glass',{motion:true}),true);
 for(const key of ['transparency','contrast','forced'])assert.equal(wantsGlass('glass',{[key]:true}),false);
 assert.equal(wantsGlass('glass',{supported:false}),false);
});

test('bronze material never reads identity, photographs, or exercise DOM',()=>{
 const source=text('glass/adapter.js');
 const pref=source.slice(source.indexOf('export const STYLE_KEY'),source.indexOf('export function mountValentiaGlass')).replaceAll('export ','');
 const {bronzeTexture,opticalAlpha,contrastRatio,MAX_OPTICS,MAX_MOTIONS}=new Function(pref+'\nreturn {bronzeTexture,opticalAlpha,contrastRatio,MAX_OPTICS,MAX_MOTIONS};')();
 const denied=new Proxy({}, {get(){throw Error('Private DOM read');}});
 const ops=[],ctx={createLinearGradient(...args){ops.push(args);return {addColorStop(...stop){ops.push(stop)}}},save(){},restore(){},fillRect(...args){ops.push(args)}};
 const texture=bronzeTexture(()=> 'oled');texture.drawDom(ctx,denied,{origin:{width:120,height:44}});texture.drawAround(ctx,denied,{width:120,height:44},10);
 assert.ok(ops.some(x=>x.join(',')==='0,0,120,44'));assert.ok(ops.some(x=>x.join(',')==='-10,-10,140,64'));
 assert.deepEqual([MAX_OPTICS,MAX_MOTIONS],[5,5]);
 for(const [ink,bg] of [[[121,47,40,1],[233,223,202,1]],[[41,37,31,1],[252,249,241,1]],[[250,245,233,1],[18,18,18,1]]]){
  const a=opticalAlpha(ink,bg);assert.ok(a>0&&a<=.65);
  for(const extreme of [0,255])assert.ok(contrastRatio(ink,bg.slice(0,3).map(v=>v*(1-a)+extreme*a))>=4.5);
 }
 const css=text('glass/valentia.css');
 assert.match(source,/clip\.inert=true/);assert.doesNotMatch(source,/fetch\(|\.innerHTML\s*=|startViewTransition\(|preventDefault\(/);
 assert.doesNotMatch(css,/background:transparent!important/);
 assert.match(css,/contain:paint;pointer-events:none/);
 assert.match(css,/opacity:var\(--ve-optical-alpha,0\)/);
});

test('Public catalogue only, radial card profile and valid CSSOM colors',()=>{
 const source=text('glass/adapter.js');
 const pref=source.slice(source.indexOf('export const STYLE_KEY'),source.indexOf('export function mountValentiaGlass')).replaceAll('export ','');
 const {publicCards,parseComputedColor,MAX_CARDS}=new Function(pref+'\nreturn {publicCards,parseComputedColor,MAX_CARDS};')();
 const good={querySelector:s=>s==='[aria-label="Consultar inscripción"]'?{}:null},bad={querySelector:()=>null};
 const nav={querySelector:()=>({})},main={querySelector:()=>({}),querySelectorAll:()=>[good,bad]};
 assert.deepEqual(publicCards(main,nav),[good]);assert.deepEqual(publicCards({...main,querySelector:()=>null},nav),[]);
 assert.deepEqual(publicCards(main,{querySelector:()=>null}),[]);assert.equal(MAX_CARDS,2);
 assert.deepEqual(parseComputedColor('color(srgb 0.2 0.4 0.6 / 1)'),[51,102,153,1]);assert.equal(parseComputedColor('rgb(0 0 0 / 2)'),null);
 const surface=text('glass/surface.js'),profile=surface.slice(surface.indexOf('export function glassCardMaterial'),surface.indexOf('export function mountGlassSurface')).replaceAll('export ','');
 const {glassCardMaterial,readCardCorners}=new Function(profile+'\nreturn {glassCardMaterial,readCardCorners};')();
 assert.equal(glassCardMaterial().refraction.radial,.065);assert.equal(glassCardMaterial(true).refraction.frost,.62);
 assert.deepEqual(readCardCorners({borderTopLeftRadius:'12px',borderTopRightRadius:'20px',borderBottomRightRadius:'24px',borderBottomLeftRadius:'16px'},240,120,12),[12,20,24,16]);
});


test('Native read-only accordion uses the measured GlassAccordion spring',()=>{
 const source=text('glass/adapter.js');
 const pref=source.slice(source.indexOf('export const STYLE_KEY'),source.indexOf('export function mountValentiaGlass')).replaceAll('export ','');
 const {DISCLOSURE_SPRING,TOAST_ARRIVE,readOnlyDisclosure,disclosureCurve}=new Function(pref+'\nreturn {DISCLOSURE_SPRING,TOAST_ARRIVE,readOnlyDisclosure,disclosureCurve};')();
 assert.equal(DISCLOSURE_SPRING.omega,Math.sqrt(300));
 assert.equal(DISCLOSURE_SPRING.zeta,20/(2*Math.sqrt(300)));
 assert.deepEqual(TOAST_ARRIVE,{omega:16,zeta:.6});
 const node={matches:s=>s==='details',querySelector:()=>null};
 assert.equal(readOnlyDisclosure(node),true);assert.equal(readOnlyDisclosure({...node,querySelector:()=>({})}),false);
 assert.equal(readOnlyDisclosure({...node,matches:()=>false}),false);assert.equal(readOnlyDisclosure(null),false);
 let ticks=0;const curve=disclosureCurve((state,target,spring,dt)=>{assert.equal(spring,DISCLOSURE_SPRING);assert.ok(dt>0);state.x=++ticks===1?-.3:1.6},4);
 assert.equal(curve,'linear(0.00000,0.00000,1.11000,1.11000,1)');
 const css=text('glass/valentia.css');
 assert.ok(css.includes('details[data-valentia-disclosure="native"]::details-content'));
 assert.ok(css.includes('interpolate-size:allow-keywords'));
});

test('native pointer ownership wakes only a changed optical button',()=>{
 const src=text('glass/surface.js');
 const bindNativePress=new Function(src.slice(src.indexOf('export function bindNativePress'),src.indexOf('export function mountGlassSurface')).replace('export function','function')+'\nreturn bindNativePress;')();
 const host=new EventTarget(),owner=new EventTarget(),controller=new AbortController(),states=[];
 let wakes=0,disabled=false;
 bindNativePress(host,owner,{signal:controller.signal,disabled:()=>disabled,update:(h,p)=>states.push([h,p]),wake:()=>wakes++});
 const event=(target,type,id=1,extra={})=>target.dispatchEvent(Object.assign(new Event(type),{pointerId:id,pointerType:'mouse',isPrimary:true,button:0,...extra}));
 for(let i=0;i<30;i++)event(owner,'pointerup',i);
 event(host,'pointerdown',1,{button:2});event(host,'pointerdown',2,{isPrimary:false});
 assert.equal(wakes,0);
 event(host,'pointerenter');event(host,'pointerenter');assert.equal(wakes,1);
 event(host,'pointerdown');event(host,'pointerdown');assert.deepEqual(states.at(-1),[true,true]);assert.equal(wakes,2);
 event(owner,'pointercancel',8);assert.equal(wakes,2);
 event(owner,'pointerup',1);event(owner,'pointerup',1);assert.deepEqual(states.at(-1),[true,false]);assert.equal(wakes,3);
 event(owner,'blur');event(owner,'blur');assert.deepEqual(states.at(-1),[false,false]);assert.equal(wakes,4);
 disabled=true;event(host,'pointerdown');event(host,'pointerenter');assert.equal(wakes,4);
 disabled=false;event(host,'pointerdown',3,{pointerType:'touch'});assert.deepEqual(states.at(-1),[false,true]);
 event(owner,'pointercancel',3);assert.deepEqual(states.at(-1),[false,false]);assert.equal(wakes,6);
 controller.abort();event(host,'pointerdown');assert.equal(wakes,6);
});

test('short touch candidates retain identity and cancel on drag or boundary',()=>{
 const src=text('glass/surface.js');
 const {TOUCH_PULSE,createTouchTap}=new Function(src.slice(src.indexOf('export const TOUCH_PULSE'),src.indexOf('// Native press/hover')).replaceAll('export ','')+'\nreturn {TOUCH_PULSE,createTouchTap};')();
 assert.equal(TOUCH_PULSE,.16);
 const tap=createTouchTap(),rect={left:0,top:0,right:44,bottom:44};
 tap.begin(1,20,20,rect);tap.move(2,100,100);assert.equal(tap.finish(2,20,20,rect),false);assert.equal(tap.finish(1,21,21,rect),true);
 assert.equal(tap.finish(1,21,21,rect),false);
 tap.begin(1,20,20,rect);tap.move(1,20,40);assert.equal(tap.finish(1,20,20,rect),false);
 tap.begin(1,20,20,rect);tap.cancel(1);assert.equal(tap.finish(1,20,20,rect),false);
 tap.begin(1,43,20,rect);assert.equal(tap.finish(1,45,20,rect),false);
 tap.begin(1,20,20,rect);tap.cancel();assert.equal(tap.finish(1,20,20,rect),false);
 tap.begin(1,NaN,20,rect);assert.equal(tap.finish(1,20,20,rect),false);
});

test('GlassDialog original solo anima el contorno de la guía pública',()=>{
 const source=text('glass/adapter.js');
 const pref=source.slice(source.indexOf('export const STYLE_KEY'),source.indexOf('export function mountValentiaGlass')).replaceAll('export ','');
 const {DIALOG_ARRIVE,dialogRimFrames}=new Function(pref+'\nreturn {DIALOG_ARRIVE,dialogRimFrames};')();
 assert.deepEqual(DIALOG_ARRIVE,[0,.094,.303,.54,.752,.914,1.02,1.076,1.094,1.089,1.07,1.048,1.027,1.011,1,.993,.991,.991,.993,.995,1]);
 const frames=dialogRimFrames();assert.equal(frames.length,21);
 assert.deepEqual(frames[0],{transform:'scale(0.92000)',opacity:0});assert.deepEqual(frames.at(-1),{transform:'scale(1.00000)',opacity:0});
 assert.ok(frames.some(f=>f.transform==='scale(1.00752)'));assert.ok(frames.every(f=>f.opacity>=0&&f.opacity<=1));
 assert.doesNotMatch(text('glass/valentia.css'),/#student-guide\[open\]\{[^}]*animation:/);
});

test('Native GlassInput reflection is limited to the public appearance preference',()=>{
 const source=text('glass/adapter.js');const pref=source.slice(source.indexOf('export const STYLE_KEY'),source.indexOf('export function mountValentiaGlass')).replaceAll('export ','');
 const {isNativeGlassField,fieldLightOffsets}=new Function(pref+'\nreturn {isNativeGlassField,fieldLightOffsets};')();
 const native={matches:s=>s==='details.device-preparation[open] select#valentia-style:not([multiple]):not([size])'};
 assert.equal(isNativeGlassField(native),true);assert.equal(isNativeGlassField({matches:()=>false}),false);assert.equal(isNativeGlassField(null),false);
 const r={left:10,top:20,width:200,height:40};assert.deepEqual(fieldLightOffsets(r,10,20),{x:3,y:2});assert.deepEqual(fieldLightOffsets(r,210,60),{x:-3,y:-2});assert.equal(fieldLightOffsets(r,9,40),null);assert.equal(fieldLightOffsets(r,210,61),null);
 const css=text('glass/valentia.css');assert.match(css,/header \.seal\[data-valentia-local-sweep\]::after/);assert.match(css,/animation:valentia-local-sweep 720ms/);
});

test('GlassPopover: bounded independent axes, original springs and invisible terminal rim',()=>{
 const source=text('glass/adapter.js'),pref=source.slice(source.indexOf('export const STYLE_KEY'),source.indexOf('export function mountValentiaGlass')).replaceAll('export ','');
 const {popoverRimFrames}=new Function(pref+'\nreturn {popoverRimFrames};')();
 const morph={openSpeed:14,openDamping:.6,crossSpeed:12,crossDamping:.7,calmSpeed:8,openDelay:.04},calls=[];
 const step=(state,target,spring,dt)=>{calls.push(spring);state.x+=Math.min(1,dt*spring.omega)*(target-state.x);};
 const a={width:160,height:24},p={width:320,height:200},frames=popoverRimFrames(step,morph,p,a);
 assert.equal(frames.length,41);assert.deepEqual(frames[0],{transform:'scale(0.50000,0.12000)',opacity:0});
 assert.deepEqual(frames.at(-1),{transform:'scale(1,1)',opacity:0});
 assert.ok(frames.some(f=>f.opacity>0));assert.ok(frames.every(f=>f.opacity>=0&&f.opacity<=.8));
 assert.deepEqual(calls.slice(0,3),[{omega:14,zeta:.6},{omega:12,zeta:.7},{omega:8,zeta:1}]);
 for(const f of frames){const m=f.transform.match(/^scale\(([\d.]+),([\d.]+)\)$/);assert.ok(m&&+m[1]>=.5&&+m[1]<=1&&+m[2]>=.12&&+m[2]<=1);}
 assert.equal(popoverRimFrames(step,morph,{width:200,height:320},a)[0].transform,'scale(0.80000,0.07500)');
 assert.deepEqual(popoverRimFrames(step,morph,{width:0,height:200},a),[]);
 assert.deepEqual(popoverRimFrames(step,null,p,a),[]);
});


test('GlassTabs: continuous native navigation contour',()=>{
 const source=text('glass/adapter.js');
 const pref=source.slice(source.indexOf('export const STYLE_KEY'),source.indexOf('export function mountValentiaGlass')).replaceAll('export ','');
 const {SELECTION_MS,localRimBox,rimTransition}=new Function(pref+'\nreturn {SELECTION_MS,localRimBox,rimTransition};')();
 assert.equal(SELECTION_MS,440);
 assert.deepEqual(localRimBox({left:10,top:20},{left:60,top:28,width:80,height:44},{clientLeft:1,clientTop:2}),[49,6,80,44]);
 assert.equal(localRimBox({left:10,top:20},{left:60,top:28,width:0,height:44}),null);
 const from=[20,10,80,44],to=[110,10,100,44];
 assert.equal(rimTransition(from,to),'translate(-90px,0px) scale(0.8,1)');
 assert.equal(rimTransition(to,to),'translate(0px,0px) scale(1,1)');
 for(const invalid of [null,[],[1,2,3],[NaN,0,80,44],[0,0,0,44],[0,0,80,Infinity]])assert.equal(rimTransition(invalid,to),null);
 assert.equal(rimTransition(from,[0,0,1,44]),null);
});

test('GlassCard: bounded bronze reflection restricted to public consultation',()=>{
 const source=text('glass/adapter.js'),pref=source.slice(source.indexOf('export const STYLE_KEY'),source.indexOf('export function mountValentiaGlass')).replaceAll('export ','');
 const {isPublicCardLight,cardLightOffsets}=new Function(pref+'\nreturn {isPublicCardLight,cardLightOffsets};')();
 const good={matches:s=>s==='button.list-item[data-open]',querySelector:s=>s==='[aria-label="Consultar inscripción"]'?{}:null};
 const bad={...good,querySelector:()=>null},disabled={...good,matches:s=>s==='button.list-item[data-open]'||s===':disabled,[aria-disabled="true"]'};
 const nav={querySelector:()=>({})},main={querySelector:()=>({}),querySelectorAll:()=>[good,bad,disabled]};
 assert.equal(isPublicCardLight(main,nav,good),true);
 assert.equal(isPublicCardLight(main,nav,bad),false);
 assert.equal(isPublicCardLight(main,nav,disabled),false);
 assert.equal(isPublicCardLight({...main,querySelector:()=>null},nav,good),false);
 assert.equal(isPublicCardLight(main,{querySelector:()=>null},good),false);
 assert.equal(isPublicCardLight(main,nav,null),false);
 const r={left:10,top:20,width:200,height:100};
 assert.deepEqual(cardLightOffsets(r,10,20),{x:5,y:4});assert.deepEqual(cardLightOffsets(r,210,120),{x:-5,y:-4});assert.deepEqual(cardLightOffsets(r,110,70),{x:0,y:0});
 for(const [x,y] of [[9,70],[211,70],[110,19],[110,121],[NaN,70]])assert.equal(cardLightOffsets(r,x,y),null);
 assert.equal(cardLightOffsets({...r,width:0},10,20),null);
});


test('GlassCard arrival: bounded decorative contour and stagger',()=>{
 const source=text('glass/adapter.js'),pref=source.slice(source.indexOf('export const STYLE_KEY'),source.indexOf('export function mountValentiaGlass')).replaceAll('export ','');
 const {CARD_CONTOUR_MS,CARD_CONTOUR_STAGGER,MAX_CARD_ARRIVALS,cardContourFrames}=new Function(pref+'\nreturn {CARD_CONTOUR_MS,CARD_CONTOUR_STAGGER,MAX_CARD_ARRIVALS,cardContourFrames};')();
 assert.deepEqual([CARD_CONTOUR_MS,CARD_CONTOUR_STAGGER,MAX_CARD_ARRIVALS],[520,55,3]);
 const spring={omega:16,zeta:.6},calls=[];
 const step=(state,target,profile,dt)=>{assert.equal(target,1);assert.equal(profile,spring);calls.push(dt);state.x+=(1-state.x)*.22;};
 const frames=cardContourFrames(step,spring);
 assert.equal(frames.length,34);assert.equal(calls.length,33);assert.ok(calls.every(dt=>Math.abs(dt-.52/32)<1e-8));
 assert.deepEqual(frames[0],{transform:'scale(0.95500)',opacity:0});assert.deepEqual(frames.at(-1),{transform:'none',opacity:0});
 assert.ok(frames.some(f=>f.opacity>.7));assert.ok(frames.every(f=>f.opacity>=0&&f.opacity<=.85));
 assert.ok(frames.slice(0,-1).every(f=>{const scale=Number(f.transform.match(/^scale\(([\d.]+)\)$/)[1]);return scale>=.955&&scale<=1.006;}));
 const css=text('glass/valentia.css');assert.match(css,/\[data-valentia-card-arrival-clip\]\{[^}]*contain:paint;pointer-events:none/);assert.match(css,/\[data-valentia-card-arrival-ring\]\{[^}]*opacity:0;pointer-events:none/);
});

test('GlassButton: fixed bronze navigation commands, never a second active lens',()=>{
 const source=text('glass/adapter.js'),pref=source.slice(source.indexOf('export const STYLE_KEY'),source.indexOf('export function mountValentiaGlass')).replaceAll('export ','');
 const {COMMAND_LIGHT_TARGETS,isNativeCommandLight}=new Function(pref+'\nreturn {COMMAND_LIGHT_TARGETS,isNativeCommandLight};')();
 assert.equal(COMMAND_LIGHT_TARGETS,'body>nav>button:is([data-tab="route"],[data-tab="list"],[data-tab="results"]),header button:is(#theme,#how-it-works)');
 const native={matches:s=>s===COMMAND_LIGHT_TARGETS,closest:()=>null,querySelector:()=>null};
 assert.equal(isNativeCommandLight(native),true);
 assert.equal(isNativeCommandLight(null),false);
 assert.equal(isNativeCommandLight({...native,matches:()=>false}),false);
 assert.equal(isNativeCommandLight({...native,matches:s=>s===COMMAND_LIGHT_TARGETS||s===':disabled,[aria-disabled="true"]'}),false);
 for(const ancestor of ['[hidden]','[inert]','dialog','[data-schola-optics-ready]','[data-valentia-rim-moving]']){
   assert.equal(isNativeCommandLight({...native,closest:s=>s.includes(ancestor)?{}:null}),false);
 }
 assert.equal(isNativeCommandLight({...native,querySelector:()=>({})}),false);
 const css=text('glass/valentia.css');
 assert.match(css,/box-shadow:var\(--ve-command-light\),inset 0 1px 0 var\(--ve-shine\),0 2px 6px var\(--ve-depth\)/);
 assert.match(css,/:is\(body>nav>button\[aria-current="page"\]\):not\([^\n]+\)\{\s*box-shadow:var\(--ve-command-light,[^)]+\),inset 0 1px 0 var\(--ve-shine\),inset 0 0 0 1px var\(--bronze\)/);
 const target=':is(body>nav>button:is([data-tab="route"],[data-tab="list"],[data-tab="results"]),header button:is(#theme,#how-it-works))';
 assert.equal(css.split(target+'[data-valentia-command-glint]').length-1,2,'Active rules must share the base selector specificity');
});

test('Bronze CSS touch echo: original pulse duration and bounded clipped light',()=>{
 const source=text('glass/adapter.js'),pref=source.slice(source.indexOf('export const STYLE_KEY'),source.indexOf('export function mountValentiaGlass')).replaceAll('export ','');
 const {touchPulseMs,touchRimFrames}=new Function(pref+'\nreturn {touchPulseMs,touchRimFrames};')();
 const nativePulse=Number(text('glass/surface.js').match(/export const TOUCH_PULSE=([.\d]+);/)[1]);
 assert.equal(nativePulse,.16);assert.equal(touchPulseMs(nativePulse),160);
 const frames=touchRimFrames();
 assert.deepEqual(frames.map(f=>f.offset),[0,.18,.50,1]);
 assert.ok(frames.every(f=>f.opacity>=0&&f.opacity<=.85));
 assert.deepEqual(frames.at(-1),{offset:1,opacity:0,transform:'none'});
 assert.match(source,/duration:touchPulseMs\(TOUCH_PULSE\)/);
 const css=text('glass/valentia.css');
 assert.match(css,/\[data-valentia-touch-clip\]\{[^}]*contain:paint;pointer-events:none/);
 assert.match(css,/\[data-valentia-touch-ring\]\{[^}]*opacity:0;transform-origin:center;pointer-events:none/);
});

test('Bronze CSS card echo: consultation only, with existing card surface bounds',()=>{
 const source=text('glass/adapter.js'),pref=source.slice(source.indexOf('export const STYLE_KEY'),source.indexOf('export function mountValentiaGlass')).replaceAll('export ','');
 const {isPublicCardTouch,touchEchoBounds}=new Function(pref+'\nreturn {isPublicCardTouch,touchEchoBounds};')();
 const good={matches:s=>s==='button.list-item[data-open]',closest:()=>null,querySelector:s=>s==='[aria-label="Consultar inscripción"]'?{}:null};
 const nav={querySelector:()=>({})},main={querySelector:()=>({}),querySelectorAll:()=>[good]};
 assert.equal(isPublicCardTouch(main,nav,good),true);
 assert.equal(isPublicCardTouch({...main,querySelector:()=>null},nav,good),false);
 assert.equal(isPublicCardTouch(main,{querySelector:()=>null},good),false);
 assert.equal(isPublicCardTouch(main,nav,null),false);
 for(const blocker of ['[hidden]','[inert]','[aria-busy="true"]','[data-schola-optics-host]','[data-schola-optics-ready]','dialog']){
  const node={...good,closest:s=>s.includes(blocker)?{}:null};
  assert.equal(isPublicCardTouch({...main,querySelectorAll:()=>[node]},nav,node),false);
 }
 for(const blocker of ['input','button','canvas','a[href]']){
  const node={...good,querySelector:s=>s==='[aria-label="Consultar inscripción"]'||s.includes(blocker)?{}:null};
  assert.equal(isPublicCardTouch({...main,querySelectorAll:()=>[node]},nav,node),false);
 }
 assert.equal(touchEchoBounds({width:420,height:100}),true);
 assert.equal(touchEchoBounds({width:421,height:100}),false);
 for(const r of [{width:800,height:100},{width:920,height:150},{width:700,height:180}])assert.equal(touchEchoBounds(r,true),true);
 for(const r of [{width:921,height:50},{width:200,height:181},{width:900,height:180},{width:0,height:100},{width:NaN,height:100},null])assert.equal(touchEchoBounds(r,true),false);
});
