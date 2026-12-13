/* Student-facing presentation only. Original optical shader with procedural
   material; no snapshot of the route, inscriptions, answers or identity. */
import {createGlassSession} from './runtime.js';
import {mountGlassSurface,createTouchTap,TOUCH_PULSE} from './surface.js';
export const STYLE_KEY='valentia-epigraphica:glass-style-v1';
export const MODES=new Set(['classic','glass','auto']);
export function readStyle(storage){
 try{const value=storage?.getItem(STYLE_KEY);return MODES.has(value)?value:'classic';}catch{return 'classic';}
}
export function wantsGlass(choice,{supported=true,motion=false,transparency=false,contrast=false,forced=false}={}){
 return MODES.has(choice)&&choice!=='classic'&&supported&&!transparency&&!contrast&&!forced&&(choice==='glass'||!motion);
}
export const MAX_OPTICS=5,MAX_MOTIONS=5,MAX_CARDS=2;
// Only the public catalogue in consultation mode. No registered-pupil
// progress, detail pages, maps, inputs or QR can acquire a card lens.
export function publicCards(main,nav){
 if(!main?.querySelector(':scope > .consultation-banner')||!nav?.querySelector('button[data-tab="list"][aria-current="page"]'))return [];
 return [...main.querySelectorAll(':scope > button.list-item[data-open]')].filter(n=>!n.querySelector('input,textarea,select,form,canvas:not([data-schola-optics-canvas]),img,svg,iframe,[contenteditable]')&&n.querySelector('[aria-label="Consultar inscripción"]'));
}
// The existing public catalogue boundary is also authoritative for
// the directional reflection. Do not inspect progress or identifiers.
export function isPublicCardLight(main,nav,node){
 return Boolean(node?.matches?.('button.list-item[data-open]')&&!node.matches(':disabled,[aria-disabled="true"]')&&publicCards(main,nav).includes(node));
}
export const CARD_CONTOUR_MS=520,CARD_CONTOUR_STAGGER=55,MAX_CARD_ARRIVALS=3;
// The shared ScholaClassica contour curve; apply it to an inert rim only.
export function cardContourFrames(step,spring,count=33){
 const state={x:0,v:0},frames=[];
 for(let i=0;i<count;i++){
  const t=i/(count-1),x=Math.max(0,Math.min(1.12,state.x));
  const opacity=Math.min(.85,.85*Math.sin(Math.PI*t)*Math.min(1,t*5));
  frames.push({transform:'scale('+(.955+.045*x).toFixed(5)+')',opacity:Math.max(0,opacity)});
  step(state,1,spring,(CARD_CONTOUR_MS/1000)/(count-1));
 }
 frames.push({transform:'none',opacity:0});return frames;
}
export function cardLightOffsets(rect,x,y){
 const p=fieldLightOffsets(rect,x,y);
 return p?{x:p.x*5/3,y:p.y*2}:null;
}
const COMMANDS='#theme,#how-it-works,#install-app,#check-device';
const BUTTONS=COMMANDS+',body>nav>button,#consult-start,#consult-register,.list-item,.back,.next-inscription,.actions>button,#close-guide,#guide-done';
const RIM_VARS=['--ve-rim-x','--ve-rim-y','--ve-rim-w','--ve-rim-h','--ve-rim-radius'];
const GLEAM=['--ve-gleam-x','--ve-gleam-y'];
const FIELD_GLEAM=['--ve-field-light-x','--ve-field-light-y'];
const CARD_GLEAM=['--ve-card-light-x','--ve-card-light-y'];
// Fixed shell commands only, without any dependence on registration data.
export const COMMAND_LIGHT_TARGETS='body>nav>button:is([data-tab="route"],[data-tab="list"],[data-tab="results"]),header button:is(#theme,#how-it-works)';
const COMMAND_GLEAM=['--ve-command-light-x','--ve-command-light-y'];
export function isNativeCommandLight(node){
 return Boolean(node?.matches?.(COMMAND_LIGHT_TARGETS)&&!node.matches(':disabled,[aria-disabled="true"]')&&!node.closest('[hidden],[inert],dialog,[data-schola-optics-ready],[data-valentia-rim-moving]')&&!node.querySelector('input,textarea,select,button,a[href],iframe,[contenteditable],canvas:not([data-schola-optics-canvas])'));
}
// CSS-only echo of the original touch pulse. Keep the same fixed
// navigation and public consultation boundaries; no registered data.
export function isPublicCardTouch(main,nav,node){
 return Boolean(isPublicCardLight(main,nav,node)&&
  !node.closest('[hidden],[inert],dialog,[aria-busy="true"],[data-schola-optics-host],[data-schola-optics-ready]')&&
  !node.querySelector('input,textarea,select,button,a[href],iframe,[contenteditable],canvas,[data-schola-optics-host]'));
}
export function touchEchoBounds(r,card=false){
 if(!r||![r.width,r.height].every(Number.isFinite)||r.width<2||r.height<2)return false;
 const [w,h,area]=card?[920,180,140000]:[420,100,42000];
 return r.width<=w&&r.height<=h&&r.width*r.height<=area;
}
export function touchPulseMs(seconds){return Math.round(seconds*1000);}
export function touchRimFrames(){
 return [{offset:0,opacity:.72,transform:'scale(.985)'},{offset:.18,opacity:.85,transform:'scale(1.015)'},{offset:.50,opacity:.42,transform:'scale(1.005)'},{offset:1,opacity:0,transform:'none'}];
}
// Only the visual preference, never registration, answers or identity.
const FIELD_TARGET='details.device-preparation[open] select#valentia-style:not([multiple]):not([size])';
export function isNativeGlassField(node){return Boolean(node?.matches?.(FIELD_TARGET)&&!node.matches(':disabled,[aria-disabled="true"]'));}
export function fieldLightOffsets(rect,x,y){
  if(!rect||![rect.left,rect.top,rect.width,rect.height,x,y].every(Number.isFinite)||rect.width<2||rect.height<2||
    x<rect.left||x>rect.left+rect.width||y<rect.top||y>rect.top+rect.height)return null;
  return {x:3*(1-2*(x-rect.left)/rect.width),y:2*(1-2*(y-rect.top)/rect.height)};
}
export function bronzeTexture(theme){
 function paint(ctx,box,reach=0){
  const w=box?.width,h=box?.height;
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return;
  const dark=theme()!=='light',g=ctx.createLinearGradient(-reach,-reach,w+reach,h+reach);
  g.addColorStop(0,dark?'rgba(255,235,202,.19)':'rgba(255,250,231,.72)');
  g.addColorStop(.38,'rgba(172,127,66,.19)');
  g.addColorStop(.78,dark?'rgba(30,18,12,.06)':'rgba(121,47,40,.10)');
  g.addColorStop(1,dark?'rgba(255,235,202,.13)':'rgba(255,249,230,.45)');
  ctx.save();ctx.fillStyle=g;ctx.fillRect(-reach,-reach,w+2*reach,h+2*reach);ctx.restore();
 }
 return Object.freeze({drawDom(ctx,_root,{origin}){paint(ctx,origin);},drawAround(ctx,_root,box,reach){paint(ctx,box,Math.max(0,Number.isFinite(reach)?reach:0));}});
}
export function parseComputedColor(value){
 if(value==='transparent')return [0,0,0,0];
 const match=/^(rgba?|color)\(([^)]+)\)$/i.exec(String(value).trim());if(!match)return null;
 let body=match[2].trim(),scale=1;
 if(match[1].toLowerCase()==='color'){
  if(!/^srgb\s+/i.test(body))return null;
  body=body.replace(/^srgb\s+/i,'');scale=255;
 }
 const parts=body.split(/[\s,\/]+/).filter(Boolean);
 if(parts.length!==3&&parts.length!==4)return null;
 const component=(v,limit)=>v.endsWith('%')?Number(v.slice(0,-1))*limit/100:Number(v);
 const channels=parts.slice(0,3).map(v=>component(v,scale===255?1:255)*scale);
 const alpha=parts.length===4?component(parts[3],1):1;
 return channels.every(v=>Number.isFinite(v)&&v>=0&&v<=255)&&Number.isFinite(alpha)&&alpha>=0&&alpha<=1?[...channels,alpha]:null;
}
const rgb=parseComputedColor;
const luminance=color=>color.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
export function contrastRatio(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
export function opticalAlpha(ink,background){
 if(!ink||!background||ink[3]!==1||background[3]!==1||contrastRatio(ink,background)<4.5)return 0;
 const lighter=luminance(ink)>luminance(background),extreme=lighter?255:0;
 const safe=t=>{
  const mix=background.slice(0,3).map(v=>v*(1-t)+extreme*t);
  return (lighter?luminance(mix)<luminance(ink):luminance(mix)>luminance(ink))&&contrastRatio(ink,mix)>=4.5;
 };
 let lo=0,hi=.65;for(let i=0;i<16;i++){const mid=(lo+hi)/2;if(safe(mid))lo=mid;else hi=mid;}
 return Math.floor(lo*100)/100;
}
export function springCurve(step,spring,count=26){
 const state={x:0,v:0},samples=[];
 for(let i=0;i<count;i++){samples.push(state.x.toFixed(5));step(state,1,spring,.44/(count-1));}
 samples.push('1');return 'linear('+samples.join(',')+')';
}
export function arriveFrames(step,spring,{translate=false,seconds=.42}={}){
 const state={x:0,v:0},frames=[];
 for(let i=0;i<28;i++){
  const opacity=Math.min(1,.84+Math.max(0,state.x)*.16);
  frames.push(translate?{opacity,transform:'translateY('+((1-state.x)*5).toFixed(3)+'px) scale('+(.985+.015*state.x).toFixed(5)+')'}:{opacity});
  step(state,1,spring,seconds/27);
 }
 frames.push(translate?{opacity:1,transform:'none'}:{opacity:1});return frames;
}



// GlassAccordion Tiles: upstream mass=1, stiffness=300, damping=20.
// A native read-only disclosure can animate its size; never clip an editor,
// actionable links, a form, media, or a private document/QR.
export const DISCLOSURE_SPRING=Object.freeze({omega:Math.sqrt(300),zeta:20/(2*Math.sqrt(300))});
export const TOAST_ARRIVE=Object.freeze({omega:16,zeta:.6});
// GlassDialog IN, upstream bd3f621. Only the public guide's rim moves.
export const DIALOG_ARRIVE=Object.freeze([0,.094,.303,.54,.752,.914,1.02,1.076,1.094,1.089,1.07,1.048,1.027,1.011,1,.993,.991,.991,.993,.995,1]);
export function dialogRimFrames(){
 return DIALOG_ARRIVE.map((x,i)=>{
  const t=i/(DIALOG_ARRIVE.length-1);
  return {transform:'scale('+(.92+.08*x).toFixed(5)+')',opacity:Math.min(1,t*3)*Math.min(1,(1-t)*3)};
 });
}
// The original GlassPopover MORPH has two independent growth springs and a
// critically damped calm follow. Use them only for a clipped decorative rim;
// the real scrollable settings panel never scales, moves or blurs.
export function popoverRimFrames(step,morph,panel,anchor,count=40){
  const valid=[panel?.width,panel?.height,anchor?.width,anchor?.height].every(n=>Number.isFinite(n)&&n>0);
  if(!valid||!morph||![morph.openSpeed,morph.openDamping,morph.crossSpeed,morph.crossDamping,morph.calmSpeed,morph.openDelay].every(Number.isFinite)||count<2)return [];
  const tall=panel.height>=panel.width;
  const seedX=Math.min(1,anchor.width/panel.width),seedY=Math.min(1,anchor.height/panel.height);
  const lead={x:0,v:0},cross={x:0,v:0},calm={x:0,v:0},frames=[],seconds=.65,dt=seconds/(count-1);
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  for(let i=0;i<count;i++){
    const t=i*dt;
    const x=Math.min(1,Math.max(0,tall?cross.x:lead.x)),y=Math.min(1,Math.max(0,tall?lead.x:cross.x));
    const a=seedX+(1-seedX)*x,b=seedY+(1-seedY)*y;
    frames.push({transform:'scale('+a.toFixed(5)+','+b.toFixed(5)+')',opacity:Math.max(0,Math.min(1,.8*smooth(lead.x)*(1-smooth(calm.x))))});
    if(t>=morph.openDelay){
      step(lead,1,{omega:morph.openSpeed,zeta:morph.openDamping},dt);
      step(cross,1,{omega:morph.crossSpeed,zeta:morph.crossDamping},dt);
      step(calm,1,{omega:morph.calmSpeed,zeta:1},dt);
    }
  }
  frames.push({transform:'scale(1,1)',opacity:0});return frames;
}

export function readOnlyDisclosure(details){
 return Boolean(details?.matches('details')&&!details.querySelector('input,textarea,select,button,a[href],form,details,canvas,iframe,img,svg,[contenteditable],[tabindex],[role="button"],[role="textbox"],[aria-live]'));
}
export function disclosureCurve(step,count=32){
 const state={x:0,v:0},samples=[];
 for(let i=0;i<count;i++){
  samples.push(Math.min(1.11,Math.max(0,state.x)).toFixed(5));
  step(state,1,DISCLOSURE_SPRING,.65/(count-1));
 }
 samples.push('1');return 'linear('+samples.join(',')+')';
}

// Read the geometry of the fixed public navigation contour only.
export const SELECTION_MS=440;
export function localRimBox(group,button,{clientLeft=0,clientTop=0,scrollLeft=0,scrollTop=0}={}){
 const b=[button.left-group.left-clientLeft+scrollLeft,button.top-group.top-clientTop+scrollTop,button.width,button.height];
 return b.every(Number.isFinite)&&b[2]>1&&b[3]>1?b:null;
}
export function rimTransition(from,to){
 if(![from,to].every(b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[2]>1&&b[3]>1))return null;
 const x=from[0]-to[0],y=from[1]-to[1],sx=from[2]/to[2],sy=from[3]/to[3];
 return [x,y,sx,sy].every(Number.isFinite)?'translate('+x+'px,'+y+'px) scale('+sx+','+sy+')':null;
}
export function mountValentiaGlass(picker){
 if(!picker)return null;
 const doc=document,root=doc.documentElement,nav=doc.querySelector('body>nav'),main=doc.querySelector('#main'),guide=doc.querySelector('#student-guide');
 const controller=new AbortController(),signal=controller.signal;
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),transparency=matchMedia('(prefers-reduced-transparency: reduce)'),contrast=matchMedia('(prefers-contrast: more)'),forced=matchMedia('(forced-colors: active)');
 let choice='classic';try{choice=readStyle(localStorage);}catch{}
 const supported=Boolean(window.CSS?.supports?.('backdrop-filter','blur(1px)')||window.CSS?.supports?.('-webkit-backdrop-filter','blur(1px)'));
 const requested=()=>wantsGlass(choice,{supported,motion:motion.matches,transparency:transparency.matches,contrast:contrast.matches,forced:forced.matches});
 const theme=()=>root.dataset.theme||'light',opticalTheme=()=>theme()==='light'?'light':'dark';
 const texture=bronzeTexture(theme),records=new Map(),animations=new Map(),intents=new WeakMap();
 const palette={lightNeutral:'#faf5e8',darkNeutral:'#2f2922',lightAccent:'#ead9b8',darkAccent:'#473a30',lightBorder:'#ad895c',darkBorder:'#d4b481'};
 const session=createGlassSession({onStatus:s=>root.dataset.valentiaOptics=s,
  mount:(host,kind,gpu,api,_snapshot,options)=>mountGlassSurface(host,kind,gpu,api,texture,{...options,captureRoot:host})});
 let active=false,enabled=false,disposed=false,frame=0,engine=null,enginePromise=null,curves=null,rim=null,viewport='',themeKey='',listKey=null,guideWasOpen=false,gleam=null,gleamFrame=0,point=null;
 const cardCommands=new Set(),cardArrivals=new Map();
 const touchTap=createTouchTap();let pendingTap=null,touchEcho=null;
 const moving=()=>active&&!motion.matches&&!doc.hidden;
 const seal=doc.querySelector('header .brand>.seal');
 let visualTheme='',sweepTimer=0;
 const shellEffects=()=>moving()&&!doc.querySelector('dialog[open]')&&!doc.activeElement?.matches('input,textarea,[contenteditable]');
 function stopSweep(){
  if(sweepTimer)clearTimeout(sweepTimer);sweepTimer=0;
  if(seal){delete seal.dataset.valentiaLocalSweep;delete seal.dataset.valentiaSweepStatic;}
 }
 function localSweep(){
  stopSweep();
  // Local CSS fallback inspired by GlassSweep, on the fixed bronze seal
  // only. Never sample inscriptions, a map, photograph, or user content.
  if(!shellEffects()||!rect(seal)||!['none','normal'].includes(getComputedStyle(seal,'::after').content))return;
  if(getComputedStyle(seal).position==='static')seal.dataset.valentiaSweepStatic='';
  seal.dataset.valentiaLocalSweep='';sweepTimer=setTimeout(stopSweep,760);
 }
 // GlassPopover on the fixed public device-preparation shell only.
 const preparation=doc.querySelector('body > details.device-preparation');
 let preparationRim=null;
 function clearPreparationRim(){
  const item=preparationRim;preparationRim=null;
  if(!item)return;
  item.animation?.cancel();item.clip.remove();delete preparation.dataset.valentiaPopupStatic;
 }
 function motionCount(){return animations.size+cardArrivals.size+(preparationRim?1:0)+(guideRim?1:0)+(touchEcho?1:0);}
 function animatePreparationRim(){
  clearPreparationRim();
  if(!shellEffects()||!engine?.MORPH||!preparation?.open||!preparation.isConnected||motionCount()>=MAX_MOTIONS||
   preparation.scrollTop!==0||[...animations.keys()].some(n=>preparation.contains(n)))return;
  const summary=preparation.querySelector(':scope > summary'),p=rect(preparation),a=rect(summary);
  if(!p||!a||p.width>740||p.height>720||p.width*p.height>250000||
   (preparation.contains(doc.activeElement)&&doc.activeElement!==summary))return;
  const frames=popoverRimFrames(engine.stepSpring,engine.MORPH,p,a);
  if(!frames.length)return;
  if(getComputedStyle(preparation).position==='static'){
   preparation.dataset.valentiaPopupStatic='';
   const q=preparation.getBoundingClientRect();
   if(['left','top','width','height'].some(k=>Math.abs(p[k]-q[k])>.5)){
    delete preparation.dataset.valentiaPopupStatic;return;
   }
  }
  const clip=doc.createElement('span'),ring=doc.createElement('span');
  clip.dataset.valentiaPopupClip='';ring.dataset.valentiaPopupRing='';
  clip.inert=true;clip.setAttribute('aria-hidden','true');clip.setAttribute('data-glass-skip','');
  ring.style.transformOrigin=Math.max(0,Math.min(p.width,a.left+a.width/2-p.left)).toFixed(1)+'px 0px';
  clip.append(ring);preparation.append(clip);
  const item={clip,animation:null,theme:theme()};preparationRim=item;
  try{
   const a=ring.animate(frames,{duration:650,easing:'linear',fill:'none'});item.animation=a;
   a.finished.catch(()=>{}).finally(()=>{if(preparationRim===item)clearPreparationRim();});
  }catch{clearPreparationRim();}
 }
 let guideRim=null;
 function clearGuideRim(){
  const item=guideRim;if(!item)return;
  guideRim=null;item.animation?.cancel();item.clip.remove();
 }
 function animateGuideRim(){
  if(!moving()||!guide?.open||guideRim||!guide.animate||motionCount()>=MAX_MOTIONS||guide.querySelector('.guide-content')?.scrollTop>0)return;
  const p=rect(guide);if(!p||p.height>960||p.width>720||p.width*p.height>640000||getComputedStyle(guide).position==='static')return;
  const clip=doc.createElement('span'),ring=doc.createElement('span');
  clip.dataset.valentiaDialogClip='';ring.dataset.valentiaDialogRing='';
  clip.inert=true;clip.setAttribute('aria-hidden','true');clip.append(ring);guide.append(clip);
  const item={clip,animation:null,theme:theme()};guideRim=item;
  try{
   const a=ring.animate(dialogRimFrames(),{duration:600,easing:'linear',fill:'none'});item.animation=a;
   a.finished.catch(()=>{}).finally(()=>{if(guideRim===item)clearGuideRim();});
  }catch{clearGuideRim();}
 }
 function vars(node,names){return names.map(n=>[n,node.style.getPropertyValue(n),node.style.getPropertyPriority(n)]);}
 function restore(node,items){for(const [n,v,p] of items){if(v)node.style.setProperty(n,v,p);else node.style.removeProperty(n);}}

 const nativeSize=Boolean(window.CSS?.supports?.('selector(details::details-content)')&&window.CSS?.supports?.('interpolate-size','allow-keywords')&&window.CSS?.supports?.('transition-behavior','allow-discrete'));
 let disclosure=null;
 function stopDisclosure(){
  if(!disclosure)return;
  const {node,timer,saved}=disclosure;disclosure=null;clearTimeout(timer);
  delete node.dataset.valentiaDisclosure;restore(node,saved);
 }
 function startDisclosure(node){
  if(!nativeSize||!moving()||!engine||!readOnlyDisclosure(node)||!rect(node.querySelector(':scope > summary')))return false;
  if(disclosure?.node!==node){
   stopDisclosure();disclosure={node,saved:vars(node,['--ve-disclosure-easing']),timer:0};
  }else clearTimeout(disclosure.timer);
  node.dataset.valentiaDisclosure='native';
  const curve=disclosureCurve(engine.stepSpring);
  if(CSS.supports('transition-timing-function',curve))node.style.setProperty('--ve-disclosure-easing',curve);
  // Measure the closed/open starting style before the native click.
  // Never synthesize a click or hold the real open property.
  void getComputedStyle(node,'::details-content').blockSize;
  disclosure.timer=setTimeout(stopDisclosure,720);
  return true;
 }
 function rect(node){
  if(!node?.isConnected||node.closest('[hidden],[inert],dialog:not([open])'))return null;
  const r=node.getBoundingClientRect(),s=getComputedStyle(node);
  return r.width>2&&r.height>2&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight&&s.visibility!=='hidden'&&s.display!=='none'?r:null;
 }
 function solidBackground(node){
  let base=theme()==='light'?[242,235,221,1]:theme()==='oled'?[0,0,0,1]:[33,27,24,1],layers=[];
  for(let n=node;n instanceof HTMLElement;n=n.parentElement){
   const style=getComputedStyle(n),c=rgb(style.backgroundColor);
   if(!c||style.backgroundImage!=='none'&&!n.hasAttribute('data-valentia-gleam'))return null;
   if(c[3]>0)layers.push(c);
   if(c[3]===1)break;
  }
  for(const c of layers.reverse())base=[...base.slice(0,3).map((v,i)=>v*(1-c[3])+c[i]*c[3]),1];
  return base;
 }
 function alpha(host,kind){
  const nodes=kind==='filters'?[...host.querySelectorAll('button:not([hidden])')]:kind==='panel'?[host,...host.querySelectorAll('.number,.list-title,strong,small,.muted')]:[host];
  return Math.min(...nodes.map(n=>opticalAlpha(rgb(getComputedStyle(n).color),solidBackground(n))));
 }
 function release(host){const item=records.get(host);if(!item)return;item.stop();delete host.dataset.valentiaOpticalTheme;restore(host,item.vars);records.delete(host);}
 function stopOptics(){if(enabled||records.size)session.setEnabled(false);enabled=false;for(const host of [...records.keys()])release(host);}
 function selected(){const nodes=nav?.querySelectorAll('button[aria-current="page"]:not([hidden])');return nodes?.length===1?nodes[0]:null;}
 function updateOptics(){
  if(!moving()||doc.querySelector('dialog[open]')||doc.activeElement?.matches('input,textarea')){
   stopOptics();root.dataset.valentiaOptics=motion.matches?'fallback':'suspended';return;
  }
  if(themeKey!==theme()){stopOptics();themeKey=theme();}
  const cards=publicCards(main,nav).filter(host=>!animations.has(host)&&!cardArrivals.has(host)&&rect(host)).slice(0,MAX_CARDS);
  const options=[{host:nav,kind:'filters'},...cards.map(host=>({host,kind:'panel'})),...[...doc.querySelectorAll(COMMANDS)].map(host=>({host,kind:'button'}))],next=[];
  for(const item of options){
   if(next.length>=MAX_OPTICS)break;
   // Stable shell and allowlisted public catalogue. Keep controls native.
   const r=rect(item.host);
   if(!r||item.kind==='panel'&&(r.width>920||r.height>180||r.width*r.height>140000)||item.host.matches(':disabled,[aria-disabled="true"]')||item.kind==='filters'&&!selected())continue;
   const opacity=alpha(item.host,item.kind);
   if(!Number.isFinite(opacity)||opacity<.04)continue;
   next.push({...item,opacity});
  }
  const keep=new Set(next.map(x=>x.host));
  for(const host of [...records.keys()])if(!keep.has(host))release(host);
  let changed=false;
  for(const {host,kind,opacity} of next){
   if(records.has(host)&&host.hasAttribute('data-schola-optics-host')&&!host.querySelector(':scope > [data-schola-optics-canvas]'))release(host);
   const item=records.get(host);
   if(item){if(item.opacity!==opacity){item.opacity=opacity;host.style.setProperty('--ve-optical-alpha',String(opacity));}continue;}
   const saved=vars(host,['--ve-optical-alpha','--glass-selected']);
   host.style.setProperty('--ve-optical-alpha',String(opacity));host.style.setProperty('--glass-selected','var(--stone)');
   try{const stop=session.register(host,kind,{theme:opticalTheme,palette,captureRoot:host,cardMaterial:kind==='panel',touchFeedback:kind==='button'});host.dataset.valentiaOpticalTheme=theme();records.set(host,{stop,vars:saved,opacity});changed=true;}catch{restore(host,saved);}
  }
  if(records.size){if(changed||!enabled){enabled=true;session.setEnabled(true);}}
  else{stopOptics();root.dataset.valentiaOptics='fallback';}
 }
 function stopRim(){if(rim){rim.animation?.cancel();rim.animation=null;}if(nav)delete nav.dataset.valentiaRimMoving;}
 function removeRim(){
  if(!rim)return;stopRim();rim.clip.remove();restore(nav,rim.vars);delete nav.dataset.valentiaRim;rim=null;viewport='';
 }
 function updateRim(){
  const button=selected(),g=rect(nav),r=rect(button);
  if(!g||!r){removeRim();return;}
  const size=innerWidth+'x'+innerHeight,resized=viewport!==size;viewport=size;
  const box=localRimBox(g,r,nav);
  if(!box){removeRim();return;}
  if(!rim){
   const clip=doc.createElement('span'),ring=doc.createElement('span');
   clip.dataset.valentiaRimClip='';clip.setAttribute('aria-hidden','true');clip.setAttribute('data-glass-skip','');clip.inert=true;
   ring.dataset.valentiaRimRing='';clip.append(ring);
   rim={clip,ring,vars:vars(nav,RIM_VARS),box:null,button:null,theme:'',animation:null,groupWidth:g.width,groupHeight:g.height};
   nav.dataset.valentiaRim='';nav.append(clip);
  }
  if(rim.clip.parentElement!==nav){stopRim();rim.box=null;nav.append(rim.clip);}
  const layoutChanged=resized||Math.abs(rim.groupWidth-g.width)>1||Math.abs(rim.groupHeight-g.height)>1;
  if(layoutChanged||rim.button!==button||rim.theme!==theme()||!rim.box||box.some((v,i)=>Math.abs(v-rim.box[i])>.5)){
   const move=!layoutChanged&&shellEffects()&&engine&&rim.box&&rim.button!==button&&rim.theme===theme()&&rim.ring.animate;
   let from=move?rim.box:null;
   if(move&&rim.animation&&rim.ring.isConnected&&rim.ring.parentNode===rim.clip){
    from=localRimBox(g,rim.ring.getBoundingClientRect(),nav)||from;
   }
   const start=rimTransition(from,box);
   stopRim();
   for(let i=0;i<4;i++)nav.style.setProperty(RIM_VARS[i],box[i].toFixed(2)+'px');
   nav.style.setProperty(RIM_VARS[4],getComputedStyle(button).borderTopLeftRadius);
   if(start&&box.some((v,i)=>Math.abs(v-from[i])>.25)){
    const curve=springCurve(engine.stepSpring,engine.SPRINGS.slide);
    const easing=CSS.supports('animation-timing-function',curve)?curve:'cubic-bezier(.2,.8,.2,1)';
    try{
     const item=rim,animation=item.ring.animate([{transform:start},{transform:'none'}],{duration:SELECTION_MS,easing});
     item.animation=animation;nav.dataset.valentiaRimMoving='';
     animation.finished.catch(()=>{}).finally(()=>{if(item.animation===animation){item.animation=null;delete nav.dataset.valentiaRimMoving;}});
    }catch{}
   }
   rim.box=box;rim.button=button;rim.theme=theme();
  }
  rim.groupWidth=g.width;rim.groupHeight=g.height;
 }
 function clearCardArrival(host){
  const item=cardArrivals.get(host);if(!item)return;
  cardArrivals.delete(host);item.animation?.cancel();item.clip.remove();
  delete host.dataset.valentiaCardArrivalStatic;
 }
 function clearCardArrivals(){for(const host of [...cardArrivals.keys()])clearCardArrival(host);}
 function animatePublicCard(host,order){
  if(!shellEffects()||!engine||!isPublicCardLight(main,nav,host)||cardArrivals.size>=MAX_CARD_ARRIVALS||motionCount()>=MAX_MOTIONS||
   host.contains(doc.activeElement)||animations.has(host)||cardArrivals.has(host))return false;
  const r=rect(host),css=getComputedStyle(host);
  if(!r||r.width>920||r.height>180||r.width*r.height>140000||css.display==='contents'||css.display==='inline')return false;
  // Do not change the positioning context of any authored absolute child.
  if(css.position==='static'&&[...host.children].some(n=>['absolute','fixed','sticky'].includes(getComputedStyle(n).position)))return false;
  if(gleam?.node===host)removeGleam();
  if(records.has(host))release(host);
  if(css.position==='static'){
   host.dataset.valentiaCardArrivalStatic='';
   const after=host.getBoundingClientRect();
   if(['left','top','width','height'].some(k=>Math.abs(r[k]-after[k])>.5)){delete host.dataset.valentiaCardArrivalStatic;return false;}
  }
  const clip=doc.createElement('span'),ring=doc.createElement('span');
  clip.dataset.valentiaCardArrivalClip='';ring.dataset.valentiaCardArrivalRing='';
  clip.inert=true;clip.setAttribute('aria-hidden','true');clip.setAttribute('data-glass-skip','');
  clip.append(ring);host.append(clip);
  const item={clip,animation:null,theme:theme()};cardArrivals.set(host,item);
  try{
   const a=ring.animate(cardContourFrames(engine.stepSpring,engine.SPRINGS.press),{duration:CARD_CONTOUR_MS,delay:Math.min(MAX_CARD_ARRIVALS-1,order)*CARD_CONTOUR_STAGGER,easing:'linear',fill:'none'});
   item.animation=a;a.finished.catch(()=>{}).finally(()=>{if(cardArrivals.get(host)===item)clearCardArrival(host);schedule();});
   return true;
  }catch{clearCardArrival(host);return false;}
 }
 function cancel(node){const a=animations.get(node);if(!a)return;animations.delete(node);a.cancel();delete node.dataset.valentiaMotion;}
 function cancelAll(){clearTouchFeedback();clearPreparationRim();clearGuideRim();clearCardArrivals();stopDisclosure();for(const node of [...animations.keys()])cancel(node);stopRim();}
 function animate(node,kind,translate=false){
  if(!moving()||!engine||!node.animate||!rect(node)||motionCount()>=MAX_MOTIONS||node.contains(doc.activeElement)||node.closest('form,#map,#recovery-dialog,#photo-viewer,.registration-card')||node.querySelector('input,textarea,canvas,iframe,img,form,.result-qr')||[...animations.keys()].some(n=>n===node||n.contains(node)||node.contains(n)))return;
  try{
   const accordion=kind==='disclosure',notice=kind==='notice';
   const seconds=accordion?.65:notice?.50:.42;
   const a=node.animate(arriveFrames(engine.stepSpring,accordion?DISCLOSURE_SPRING:notice?TOAST_ARRIVE:engine.SPRINGS.press,{translate,seconds}),{duration:Math.round(seconds*1000),easing:'linear',fill:'none'});
   animations.set(node,a);node.dataset.valentiaMotion=kind;
   a.finished.catch(()=>{}).finally(()=>{if(animations.get(node)===a){animations.delete(node);delete node.dataset.valentiaMotion;}schedule();});
  }catch{}
 }
 function removeGleam(){if(gleamFrame)cancelAnimationFrame(gleamFrame);gleamFrame=0;point=null;if(gleam){restore(gleam.node,gleam.vars);delete gleam.node.dataset.valentiaGleam;delete gleam.node.dataset.valentiaFieldGlint;delete gleam.node.dataset.valentiaCardGlint;delete gleam.node.dataset.valentiaCommandGlint;gleam=null;}}
 function syncCardCommands(keep=[]){
  const next=new Set(keep);
  for(const node of cardCommands)if(!next.has(node)){
   if(gleam?.node===node)removeGleam();
   delete node.dataset.valentiaCardCommand;cardCommands.delete(node);
  }
  for(const node of next)if(!cardCommands.has(node)){node.dataset.valentiaCardCommand='';cardCommands.add(node);}
 }
 function commandLightEligible(node){
  return shellEffects()&&isNativeCommandLight(node)&&!node.closest('[data-valentia-motion]')&&!preparationRim&&!guideRim&&
    (node.parentElement!==nav||Boolean(rim&&rim.button===selected()&&!rim.animation));
 }
 function cancelPendingTap(){pendingTap=null;touchTap.cancel();}
 function clearTouchEcho(){
  const item=touchEcho;touchEcho=null;if(!item)return;
  item.animation?.cancel();item.clip.remove();delete item.node.dataset.valentiaTouchStatic;
 }
 function clearTouchFeedback(){cancelPendingTap();clearTouchEcho();}
 function touchEligible(node){
  if(!node||choice==='classic'||root.dataset.valentiaOptics!=='fallback'||node.matches('[aria-busy="true"]')||
     node.closest('[data-schola-optics-host]')||[motion,transparency,contrast,forced].some(q=>q.matches||matchMedia(q.media).matches))return false;
  const card=node.matches('.list-item');
  if(card){
   if(!shellEffects()||!isPublicCardTouch(main,nav,node)||!cardCommands.has(node)||preparationRim||guideRim||
      animations.has(node)||cardArrivals.has(node)||rim?.animation||node.closest('[data-valentia-motion]'))return false;
  }else if(!commandLightEligible(node))return false;
  return touchEchoBounds(rect(node),card)&&!doc.activeElement?.matches('input,textarea,select,[contenteditable]');
 }
 function animateTouchEcho(node){
  if(!touchEligible(node)||!node.animate)return false;
  clearTouchEcho();
  if(motionCount()>=MAX_MOTIONS)return false;
  const r=rect(node),style=getComputedStyle(node);
  if(!touchEchoBounds(r,node.matches('.list-item'))||style.display==='contents'||style.display==='inline')return false;
  if(style.position==='static'&&[...node.querySelectorAll('*')].some(n=>['absolute','fixed','sticky'].includes(getComputedStyle(n).position)))return false;
  if(style.position==='static'){
   node.dataset.valentiaTouchStatic='';
   const after=node.getBoundingClientRect();
   if(['left','top','width','height'].some(k=>Math.abs(r[k]-after[k])>.5)){delete node.dataset.valentiaTouchStatic;return false;}
  }
  const clip=doc.createElement('span'),ring=doc.createElement('span');
  clip.dataset.valentiaTouchClip='';ring.dataset.valentiaTouchRing='';
  clip.inert=true;clip.setAttribute('aria-hidden','true');clip.setAttribute('data-glass-skip','');
  clip.append(ring);node.append(clip);
  const item={node,clip,animation:null,theme:theme()};touchEcho=item;
  try{
   const animation=ring.animate(touchRimFrames(),{duration:touchPulseMs(TOUCH_PULSE),easing:'linear',fill:'none'});
   item.animation=animation;animation.finished.catch(()=>{}).finally(()=>{if(touchEcho===item)clearTouchEcho();});
   return true;
  }catch{clearTouchEcho();return false;}
 }
 function startTouchTap(event,node){
  if(event.pointerType!=='touch'||event.type!=='pointerdown'||event.button!==0||!touchEligible(node))return;
  const r=rect(node);if(!r)return;
  touchTap.begin(event.pointerId,event.clientX,event.clientY,r);
  pendingTap={node,id:event.pointerId,theme:theme()};
 }
 function finishTouchTap(event){
  const item=pendingTap;if(!item||item.id!==event.pointerId)return;
  pendingTap=null;
  const r=rect(item.node);
  if(event.type==='pointerup'&&event.pointerType==='touch'&&event.isPrimary&&r&&
     item.theme===theme()&&item.node.contains(event.target)&&touchEligible(item.node)&&
     touchTap.finish(item.id,event.clientX,event.clientY,r))animateTouchEcho(item.node);
  touchTap.cancel();
 }
 function checkTouchFeedback(){
  if(pendingTap&&(!rect(pendingTap.node)||!touchEligible(pendingTap.node)||pendingTap.theme!==theme())||
     touchEcho&&(!rect(touchEcho.node)||!touchEligible(touchEcho.node)||touchEcho.theme!==theme()||touchEcho.clip.parentNode!==touchEcho.node))clearTouchFeedback();
 }
 function paintGleam(){
  gleamFrame=0;if(!moving()||!gleam||!point){removeGleam();return;}
  const r=rect(gleam.node);if(!r||!gleam.card&&gleam.node.dataset.scholaOpticsReady){removeGleam();return;}
  if(gleam.command){
   if(!commandLightEligible(gleam.node)){removeGleam();return;}
   const light=cardLightOffsets(r,point.x,point.y);if(!light){removeGleam();return;}
   gleam.node.style.setProperty(COMMAND_GLEAM[0],light.x.toFixed(2)+'px');
   gleam.node.style.setProperty(COMMAND_GLEAM[1],light.y.toFixed(2)+'px');
   gleam.node.dataset.valentiaCommandGlint='';return;
  }
  if(gleam.card){
   if(!shellEffects()||!isPublicCardLight(main,nav,gleam.node)||animations.has(gleam.node)||cardArrivals.has(gleam.node)){removeGleam();return;}
   const light=cardLightOffsets(r,point.x,point.y);if(!light){removeGleam();return;}
   gleam.node.style.setProperty(CARD_GLEAM[0],light.x.toFixed(2)+'px');
   gleam.node.style.setProperty(CARD_GLEAM[1],light.y.toFixed(2)+'px');
   gleam.node.dataset.valentiaCardGlint='';return;
  }
  if(gleam.field){
   if(!shellEffects()||!isNativeGlassField(gleam.node)){removeGleam();return;}
   const light=fieldLightOffsets(r,point.x,point.y);if(!light){removeGleam();return;}
   gleam.node.style.setProperty(FIELD_GLEAM[0],light.x.toFixed(2)+'px');
   gleam.node.style.setProperty(FIELD_GLEAM[1],light.y.toFixed(2)+'px');
   gleam.node.dataset.valentiaFieldGlint='';return;
  }
  const pct=v=>Math.min(100,Math.max(0,v)).toFixed(1)+'%';
  gleam.node.style.setProperty(GLEAM[0],pct((point.x-r.left)*100/r.width));gleam.node.style.setProperty(GLEAM[1],pct((point.y-r.top)*100/r.height));gleam.node.dataset.valentiaGleam='';
 }
 function follow(event){
  if(event.type==='pointerdown')clearTouchFeedback();
  if(event.pointerType==='touch'&&event.type==='pointermove'){
   if(pendingTap?.id===event.pointerId)touchTap.move(event.pointerId,event.clientX,event.clientY);
   return;
  }
  if(!moving()||!event.isPrimary||event.type!=='pointerdown'&&event.pointerType==='touch')return;
  const field=event.target?.closest?.(FIELD_TARGET),node=field||event.target?.closest?.(BUTTONS);
  const card=Boolean(!field&&node?.matches('.list-item')),command=Boolean(!field&&!card&&node?.matches(COMMAND_LIGHT_TARGETS));
  if(!node||!rect(node)||node.closest('form,#recovery-dialog,#photo-viewer,.registration-card,#map')||!card&&node.dataset.scholaOpticsReady||
   node.matches(':disabled,[aria-disabled="true"]')||field&&(!shellEffects()||!isNativeGlassField(field))||
   card&&(!shellEffects()||!isPublicCardLight(main,nav,node)||animations.has(node)||cardArrivals.has(node))||command&&!commandLightEligible(node)){removeGleam();return;}
  if(event.type==='pointerdown'&&event.button!==0)return;
  if(gleam?.node!==node||gleam?.field!==Boolean(field)||gleam?.card!==card||gleam?.command!==command){
   removeGleam();if(!field&&!card&&!command&&getComputedStyle(node).backgroundImage!=='none')return;
   gleam={node,field:Boolean(field),card,command,vars:vars(node,field?FIELD_GLEAM:card?CARD_GLEAM:command?COMMAND_GLEAM:GLEAM)};
  }
  if(command||card)startTouchTap(event,node);
  point={x:event.clientX,y:event.clientY};if(!gleamFrame)gleamFrame=requestAnimationFrame(paintGleam);
 }
 function leave(event){
  if(event.type==='pointerout'&&event.relatedTarget instanceof Node&&(gleam?.node.contains(event.relatedTarget)||pendingTap?.node.contains(event.relatedTarget)))return;
  if(event.type==='pointerup'&&event.pointerType==='mouse')return;
  if(pendingTap&&pendingTap.id!==event.pointerId)return;
  removeGleam();
  if(event.type==='pointerup'||event.type==='pointercancel')finishTouchTap(event);
  else if(pendingTap?.id===event.pointerId)cancelPendingTap();
 }
 function loadEngine(){if(!enginePromise)enginePromise=import('./engine.js').then(api=>{engine=api;schedule();return api;},()=>null);}
 function springVariables(){
  if(!engine||curves)return;
  curves=vars(root,['--ve-press-spring']);
  const curve=springCurve(engine.stepSpring,engine.SPRINGS.press);
  if(CSS.supports('transition-timing-function',curve))root.style.setProperty('--ve-press-spring',curve);
 }
 function render(){
  frame=0;if(disposed)return;
  active=requested();root.dataset.valentiaStyleChoice=choice;root.dataset.valentiaStyle=active?'glass':'classic';if(picker.value!==choice)picker.value=choice;
  if(!active||doc.hidden){
   stopOptics();cancelAll();removeRim();removeGleam();syncCardCommands();if(curves){restore(root,curves);curves=null;}
   stopSweep();visualTheme='';root.dataset.valentiaOptics='classic';themeKey='';listKey=null;guideWasOpen=!!guide?.open;return;
  }
  if(disclosure&&!disclosure.node.isConnected)stopDisclosure();
  if(visualTheme&&visualTheme!==theme()){clearTouchFeedback();stopRim();clearCardArrivals();if(gleam?.field||gleam?.card||gleam?.command)removeGleam();localSweep();}
  visualTheme=theme();
  checkTouchFeedback();
  if(!shellEffects()){stopRim();stopSweep();clearCardArrivals();}
  if(preparationRim&&(!shellEffects()||!preparation.open||!rect(preparation)||preparationRim.theme!==theme()||preparationRim.clip.parentNode!==preparation))clearPreparationRim();
  if(gleam?.field&&(!shellEffects()||!rect(gleam.node)||!isNativeGlassField(gleam.node)))removeGleam();
  if(gleam?.command&&(!rect(gleam.node)||!commandLightEligible(gleam.node)))removeGleam();
  syncCardCommands(publicCards(main,nav).filter(n=>!n.matches(':disabled,[aria-disabled="true"]')));
  if(gleam?.card&&(!shellEffects()||!rect(gleam.node)||!isPublicCardLight(main,nav,gleam.node)||animations.has(gleam.node)||cardArrivals.has(gleam.node)))removeGleam();
  if(motion.matches){cancelAll();removeGleam();}
  else{loadEngine();springVariables();}
  for(const node of animations.keys())if(!node.isConnected)cancel(node);
  for(const [host,item] of cardArrivals)if(!shellEffects()||!isPublicCardLight(main,nav,host)||!rect(host)||item.theme!==theme()||item.clip.parentNode!==host)clearCardArrival(host);
  const first=main?.querySelector('.list-item');
  if(first!==listKey&&engine){
   listKey=first;
   if(first){
    const cards=publicCards(main,nav);
    if(cards.length){
     let order=0;
     for(const card of cards.filter(n=>rect(n)))if(order<MAX_CARD_ARRIVALS&&animatePublicCard(card,order))order++;
    }else{
     // Preserve the existing registered-list entrance; never give it
     // a new public-catalogue optical contour.
     for(const card of [...main.querySelectorAll('.list-item')].filter(n=>rect(n)).slice(0,4)){
      if(gleam?.node===card)removeGleam();
      animate(card,'catalogue',true);
     }
    }
   }
  }
  if(guideRim&&(!guide?.open||guideRim.theme!==theme()||guideRim.clip.parentNode!==guide))clearGuideRim();
  if(guide?.open&&!guideWasOpen){stopOptics();animateGuideRim();}
  guideWasOpen=!!guide?.open;
  updateRim();updateOptics();
  checkTouchFeedback();
  if(gleam?.command&&!commandLightEligible(gleam.node))removeGleam();
 }
 function schedule(){if(!frame&&!disposed)frame=requestAnimationFrame(render);}
 const observer=new MutationObserver(changes=>{
  // Native selection/theme/modal updates invalidate the gesture even
  // before the next rendering frame. Ignore our own decorative children.
  if(pendingTap||touchEcho)checkTouchFeedback();
  if(changes.some(change=>change.type==='attributes'||[...change.addedNodes,...change.removedNodes].some(n=>n.nodeType!==1||!n.matches('[data-valentia-rim-clip],[data-valentia-card-arrival-clip],[data-schola-optics-canvas],[data-valentia-touch-clip]'))))schedule();
 });
 observer.observe(root,{attributes:true,attributeFilter:['data-theme']});
 if(main)observer.observe(main,{childList:true});
 if(nav)observer.observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','aria-current']});
 for(const node of doc.querySelectorAll('dialog,.device-preparation,'+COMMANDS))observer.observe(node,{attributes:true,attributeFilter:['open','hidden','disabled','aria-expanded']});
 picker.addEventListener('change',()=>{clearTouchFeedback();clearPreparationRim();clearCardArrivals();if(gleam?.field||gleam?.card||gleam?.command)removeGleam();if(MODES.has(picker.value)){choice=picker.value;try{localStorage.setItem(STYLE_KEY,choice);}catch{}}if(frame)cancelAnimationFrame(frame);frame=0;render();},{signal});
 for(const q of [motion,transparency,contrast,forced])q.addEventListener('change',()=>{clearTouchFeedback();schedule();},{signal});
 doc.addEventListener('click',event=>{
  if(gleam?.command)removeGleam();
  if(pendingTap&&!pendingTap.node.contains(event.target)||touchEcho&&!touchEcho.node.contains(event.target))clearTouchFeedback();
  const details=event.target?.closest?.('summary')?.parentElement;
  // Only public explanatory disclosures; never the backup/QR/answer form.
  const explanatory=details?.matches('.inscription-translation')||details?.matches('#main details')&&details.querySelector(':scope>summary')?.textContent==='Contexto histórico';
  if((details?.matches('.device-preparation')||explanatory)&&!event.defaultPrevented&&!event.target?.closest?.('button,a,input,select,textarea,[contenteditable]')){
   if(details===preparation)clearPreparationRim();
   intents.set(details,performance.now());
   if(explanatory)startDisclosure(details);
  }
  schedule();
 },{signal,capture:true,passive:true});
 doc.addEventListener('toggle',event=>{
  const details=event.target,time=intents.get(details);intents.delete(details);
  if(details===preparation){
   clearTouchFeedback();
   if(details.open&&time!==undefined&&performance.now()-time<650)animatePreparationRim();
   else clearPreparationRim();
   schedule();return;
  }
  if(disclosure?.node===details){schedule();return;}
  if(details.open&&time!==undefined&&performance.now()-time<650)for(const node of [...details.children].filter(n=>n.matches('p')).slice(0,2))animate(node,'disclosure');
  schedule();
 },{signal,capture:true});
 function interrupt(event){for(const host of [...cardArrivals.keys()])if(host.contains(event.target)||!shellEffects())clearCardArrival(host);if(gleam?.card&&!shellEffects())removeGleam();if(preparationRim&&preparation.contains(event.target))clearPreparationRim();if(guideRim&&guide.contains(event.target))clearGuideRim();if(disclosure?.node.contains(event.target)&&!event.target.closest('summary'))stopDisclosure();for(const node of [...animations.keys()])if(node.contains(event.target))cancel(node);schedule();}
 doc.addEventListener('close',event=>{if(event.target===guide){clearGuideRim();schedule();}},{signal,capture:true});
 doc.addEventListener('scroll',event=>{clearTouchFeedback();clearPreparationRim();clearCardArrivals();if(gleam?.field||gleam?.card||gleam?.command)removeGleam();stopSweep();if(guideRim&&(event.target===guide||guide.contains(event.target)))clearGuideRim();},{signal,capture:true,passive:true});
 function focusTouch(event,target){
  if(pendingTap&&!pendingTap.node.contains(target)||touchEcho&&!touchEcho.node.contains(target))clearTouchFeedback();
  if(gleam?.command)removeGleam();
 }
 doc.addEventListener('focusin',event=>{focusTouch(event,event.target);interrupt(event);},{signal,capture:true});doc.addEventListener('focusout',event=>{focusTouch(event,event.relatedTarget);schedule();},{signal,capture:true});doc.addEventListener('pointerdown',interrupt,{signal,capture:true,passive:true});
 for(const type of ['pointerover','pointermove','pointerdown'])doc.addEventListener(type,follow,{signal,capture:true,passive:true});
 for(const type of ['pointerout','pointerup','pointercancel'])doc.addEventListener(type,leave,{signal,capture:true,passive:true});
 for(const type of ['wheel','touchmove'])doc.addEventListener(type,()=>{clearTouchFeedback();clearCardArrivals();if(gleam?.card||gleam?.command)removeGleam();},{signal,capture:true,passive:true});
 window.addEventListener('resize',()=>{clearTouchFeedback();clearPreparationRim();clearCardArrivals();if(gleam?.field||gleam?.card||gleam?.command)removeGleam();stopSweep();clearGuideRim();stopDisclosure();stopRim();schedule();},{signal,passive:true});
 window.addEventListener('scroll',()=>{clearTouchFeedback();clearPreparationRim();clearCardArrivals();if(gleam?.field||gleam?.card||gleam?.command)removeGleam();stopSweep();schedule();},{signal,passive:true});window.addEventListener('blur',()=>{clearTouchFeedback();stopRim();clearPreparationRim();clearCardArrivals();stopSweep();clearGuideRim();removeGleam();},{signal});doc.addEventListener('visibilitychange',()=>{if(doc.hidden)clearTouchFeedback();schedule();},{signal});
 window.addEventListener('storage',event=>{if(event.key===STYLE_KEY){clearTouchFeedback();try{choice=readStyle(localStorage);}catch{}schedule();}},{signal});
 window.addEventListener('pagehide',()=>{stopSweep();stopOptics();cancelAll();removeRim();removeGleam();syncCardCommands();},{signal});
 window.addEventListener('pageshow',()=>{try{choice=readStyle(localStorage);}catch{}schedule();},{signal});
 render();
 return {dispose(){disposed=true;controller.abort();observer.disconnect();if(frame)cancelAnimationFrame(frame);stopSweep();stopOptics();cancelAll();removeRim();removeGleam();syncCardCommands();if(curves)restore(root,curves);session.dispose();delete root.dataset.valentiaStyle;delete root.dataset.valentiaStyleChoice;delete root.dataset.valentiaOptics;}};
}
if(typeof document!=='undefined')mountValentiaGlass(document.querySelector('#valentia-style'));
