/* Student-facing appearance only. No competition, QR, map or progress state. */
import {createGlassSession} from './runtime.js';
export const STYLE_KEY='valentia-epigraphica:glass-style-v1';
export const MODES=new Set(['classic','glass','auto']);
export function readStyle(storage){
 try{const value=storage?.getItem(STYLE_KEY);return MODES.has(value)?value:'classic';}catch{return 'classic';}
}
export function wantsGlass(choice,{supported=true,motion=false,transparency=false,contrast=false,forced=false}={}){
 return MODES.has(choice)&&choice!=='classic'&&supported&&!transparency&&!contrast&&!forced&&(choice==='glass'||!motion);
}
export function mountValentiaGlass(picker){
 if(!picker)return null;
 const root=document.documentElement;
 const controller=new AbortController(),signal=controller.signal;
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),transparency=matchMedia('(prefers-reduced-transparency: reduce)'),contrast=matchMedia('(prefers-contrast: more)'),forced=matchMedia('(forced-colors: active)');
 let choice='classic';try{choice=readStyle(localStorage);}catch{}
 const supported=Boolean(window.CSS?.supports?.('backdrop-filter','blur(1px)')||window.CSS?.supports?.('-webkit-backdrop-filter','blur(1px)'));
 const requested=()=>wantsGlass(choice,{supported,motion:motion.matches,transparency:transparency.matches,contrast:contrast.matches,forced:forced.matches});
 const session=createGlassSession({onStatus:s=>root.dataset.valentiaOptics=s});
 const records=new Map();
 const palette={lightNeutral:'#faf5e8',darkNeutral:'#2f2922',lightAccent:'#ead9b8',darkAccent:'#473a30',lightBorder:'#ad895c',darkBorder:'#d4b481'};
 // Never capture the main content or teacher area. Optical textures sample
 // only their own stable navigation/header containers, not QR or student data.
 const nav=document.querySelector('body > nav[aria-label="Secciones"]');
 const theme=document.querySelector('body > header > #theme');
 const help=document.querySelector('.student-tools > #how-it-works');
 const candidates=[
  {host:nav,kind:'filters',captureRoot:nav},
  {host:theme,kind:'button',captureRoot:theme?.closest('header')},
  {host:help,kind:'button',captureRoot:help?.parentElement}
 ].filter(x=>x.host);
 function apply(){
  root.dataset.valentiaStyleChoice=choice;picker.value=choice;
  const enabled=requested();root.dataset.valentiaStyle=enabled?'glass':'classic';
  if(!enabled){
   session.setEnabled(false);for(const release of records.values())release();records.clear();return;
  }
  for(const {host,kind,captureRoot} of candidates)if(!records.has(host)&&host.isConnected)
   records.set(host,session.register(host,kind,{palette,captureRoot,theme:()=>root.dataset.theme||'light'}));
  session.setEnabled(true);
 }
 picker.addEventListener('change',()=>{
  if(MODES.has(picker.value)){choice=picker.value;try{localStorage.setItem(STYLE_KEY,choice);}catch{}}
  apply();
 },{signal});
 for(const query of [motion,transparency,contrast,forced])query.addEventListener('change',apply,{signal});
 apply();
 return {dispose(){controller.abort();for(const release of records.values())release();records.clear();session.dispose();delete root.dataset.valentiaStyle;delete root.dataset.valentiaStyleChoice;delete root.dataset.valentiaOptics;}};
}
if(typeof document!=='undefined')mountValentiaGlass(document.querySelector('#valentia-style'));
