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
