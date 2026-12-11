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
