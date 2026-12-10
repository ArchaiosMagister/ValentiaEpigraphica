// Static Pages: generated JS is checked in so no hosting configuration changes.
// --write is for maintainers updating the pinned local renderer; default verifies.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {compileValentiaGlass} from './compile-valentia-glass.mjs';
const root=resolve(import.meta.dirname,'..');
assert.equal(process.version,'v22.23.5','Use the pinned Node version for a reproducible TypeScript transform');
const temp=await mkdtemp(join(tmpdir(),'valentia-glass-'));
const names=['engine.js','dom-snapshot.js','LICENSE.txt','upstream.json'];
const write=process.argv.includes('--write');
try{
 await compileValentiaGlass(temp,root);
 for(const name of names){
  const bytes=await readFile(join(temp,'glass',name));
  const path=join(root,'glass',name);
  if(write)await writeFile(path,bytes);
  else assert.deepEqual(await readFile(path),bytes,'Compiled renderer differs: '+name);
 }
 console.log('Valentia renderer reproducible with Node '+process.version);
}finally{await rm(temp,{recursive:true,force:true});}
