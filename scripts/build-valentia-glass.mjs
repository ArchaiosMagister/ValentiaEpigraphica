// Static Pages: generated JS is checked in so no hosting configuration changes.
// --write is for maintainers updating the pinned local renderer; default verifies.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {compileValentiaGlass} from './compile-valentia-glass.mjs';
const root=resolve(import.meta.dirname,'..');
const temp=await mkdtemp(join(tmpdir(),'valentia-glass-'));
const names=['engine.js','dom-snapshot.js','LICENSE.txt','upstream.json'];
const write=process.argv.includes('--write');
const emit=process.argv.includes('--bootstrap-export');
try{
 await compileValentiaGlass(temp,root);
 for(const name of names){
  const bytes=await readFile(join(temp,'glass',name));
  const path=join(root,'glass',name);
  if(write)await writeFile(path,bytes);
  else assert.deepEqual(await readFile(path),bytes,'Compiled renderer differs: '+name);
  const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(emit&&name.endsWith('.js')){
   const encoded=bytes.toString('base64');
   console.log('VE_GLASS_BLOB '+name+' '+sha+' '+bytes.length+' '+Math.ceil(encoded.length/2048));
   for(let i=0;i<encoded.length;i+=2048)console.log('VE_GLASS_DATA '+name+' '+(i/2048)+' '+encoded.slice(i,i+2048));
  }
 }
 console.log('Valentia renderer reproducible with Node '+process.version);
}finally{await rm(temp,{recursive:true,force:true});}
