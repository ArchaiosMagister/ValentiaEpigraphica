const assert=require('node:assert/strict');require('../data.js');require('../competition.js');const C=VE_COMP,activities=[...VE_DATA.items,VE_DATA.recap];const records=Object.fromEntries(activities.map(x=>[x.id,{first:x.questions.map(q=>q.correct),graded:x.questions.map(q=>(q.correct+1)%q.options.length)}]));const g={id:'00000000-0000-4000-8000-000000000001',school:'veles',code:'V-123456789ABC',names:['Àlex','Andrea']};const a=C.decode(C.encode(g,records));assert.equal(a.score,31);assert.deepEqual(a.names,g.names);assert.throws(()=>C.encode(g,{}));assert.throws(()=>C.decode('random'));const b=C.validate({...a,id:'00000000-0000-4000-8000-000000000002',first:activities.flatMap(x=>x.questions.map(q=>(q.correct+1)%q.options.length))});const c=C.validate({...a,id:'00000000-0000-4000-8000-000000000003',school:'om',code:'O-123456789ABC'});const r=C.ranks([a,b,c]);assert.equal(r.institutes[0].id,'om');assert.equal(r.institutes[1].count,2);assert.throws(()=>C.validate({...a,first:[99,...a.first.slice(1)]}));assert.throws(()=>C.validate({...a,bank:'other'}));console.log('Protocolo y clasificación OK');
assert.equal(C.admit([g],[],a),a);assert.throws(()=>C.admit([],[],a));assert.throws(()=>C.admit([g],[a],a));assert.throws(()=>C.admit([g],[],a,true));assert.throws(()=>C.admit([g],[],{...a,names:['Otro','Grupo']}));assert.equal(C.group({...g,school:'om'}),null);assert.match(C.makeCode('om'),/^M[ACDEFHJKMNPQRTUVWXY3479]{7}$/);for(const school of ['om','veles'])for(let i=0;i<100;i++){const code=C.makeCode(school);assert.equal(code.length,8);assert.ok(C.codeFor(school,code));assert.ok(!C.codeFor(school==='om'?'veles':'om',code));}assert.ok(!C.codeFor('veles','V0OI1LAA'));const orders=activities.flatMap(x=>x.questions.map((q,i)=>C.optionOrder(g.code,x.id,i,q.options.length)));assert.ok(orders.some(o=>o.join()!=='0,1,2'));for(const o of orders)assert.deepEqual(o.slice().sort(),[0,1,2]);assert.deepEqual(C.optionOrder(g.code,1,0,3),C.optionOrder(g.code,1,0,3));

const qrGroup={...g,qr:true,code:C.makeCode('veles')};
const qrPayload=C.encodeRegistration(qrGroup),registered=C.decodeRegistration(qrPayload);
assert.deepEqual(registered,qrGroup);assert.deepEqual(C.admitRegistration([],registered),registered);
assert.throws(()=>C.decodeRegistration(C.encode(g,records)));assert.throws(()=>C.decode(qrPayload));
assert.throws(()=>C.admitRegistration([registered],registered));assert.throws(()=>C.admitRegistration([],registered,true));
assert.throws(()=>C.admitRegistration([registered],{...registered,id:crypto.randomUUID(),code:C.makeCode('veles')}));
const qrResult=C.decode(C.encode(qrGroup,records));assert.deepEqual(C.admit([registered],[],qrResult),qrResult);
assert.throws(()=>C.admit([registered],[],{...qrResult,id:crypto.randomUUID()}));
assert.throws(()=>C.admit([registered],[],{...qrResult,qr:false}));
const oldActivities=[...VE_LEGACY_DATA.items,VE_LEGACY_DATA.recap];
const oldText=JSON.stringify(oldActivities.map(x=>[x.id,x.questions.map(q=>[q.text,q.options,q.correct])]));
let oldHash=2166136261;for(const ch of oldText)oldHash=Math.imul(oldHash^ch.charCodeAt(0),16777619);
const oldResult=C.validate({...a,bank:(oldHash>>>0).toString(36),first:oldActivities.flatMap(x=>x.questions.map(q=>q.correct))});
assert.equal(oldResult.bank,'17548qr');assert.equal(C.fingerprint,'n0533s');assert.notEqual(oldResult.bank,C.fingerprint);assert.equal(oldResult.score,31);
assert.equal(C.ranks([oldResult]).groups[0].score,31);
assert.throws(()=>C.admit([registered],[oldResult],qrResult));assert.throws(()=>C.ranks([oldResult,qrResult]));
console.log('Inscripción QR, identidad de grupo y bancos históricos OK');

assert.deepEqual(C.decode('VE2:'+encodeURIComponent(JSON.stringify(oldResult))),oldResult);
const longGroup={...qrGroup,names:Array.from({length:6},(_,i)=>'漢'.repeat(39)+i)};
const longRegistration=C.encodeRegistration(longGroup);
assert.ok(longRegistration.length<1500);assert.deepEqual(C.decodeRegistration(longRegistration),longGroup);
const longResult=C.encode(longGroup,records);assert.ok(longResult.length<1500);assert.equal(C.decode(longResult).score,31);
assert.throws(()=>C.decodeRegistration('VE-R1:!!!'));assert.throws(()=>C.decode('VE3:!!!'));
console.log('QR compacto UTF-8 y compatibilidad VE2 OK');

const solo={...g,id:'00000000-0000-4000-8000-000000000009',code:'V-ABCDEF123456',names:['Lucía'],qr:true};
assert.deepEqual(C.decodeRegistration(C.encodeRegistration(solo)),solo);
const soloResult=C.decode(C.encode(solo,records));
assert.equal(C.admit([solo],[],soloResult),soloResult);
assert.equal(C.mode(soloResult),'individual');
assert.throws(()=>C.admit([solo],[],{...soloResult,names:['Lucía','Ana']}));
assert.equal(C.group({...solo,names:[]}),null);
const categories=C.modeRanks([a,soloResult],[g,solo]);
assert.deepEqual(categories.map(s=>s.mode),['group','individual']);
assert.deepEqual(categories.map(s=>s.groups.length),[1,1]);
assert.deepEqual(categories.map(s=>s.institutes.find(i=>i.id==='veles').count),[1,1]);
console.log('Modalidades individual y grupo, QR compatibles y clasificaciones separadas OK');

const order=[31,30,29,28,27,26].map((score,i)=>({score,names:['Alumno '+i]}));
assert.deepEqual(C.individualHonours(order).shown,order.slice(0,4));
assert.equal(C.individualHonours(order).cutoffTie,false);
const tied=order.map((x,i)=>i===4?{...x,score:28}:x);
assert.deepEqual(C.individualHonours(tied).shown,tied.slice(0,3));
assert.equal(C.individualHonours(tied).cutoffTie,true);
assert.equal(C.individualHonours(Array(5).fill(order[0])).shown.length,0);

const stats=C.learningStats([a,b]);
assert.equal(stats.count,2);assert.equal(stats.questions.length,31);assert.equal(stats.inscriptions.length,9);
assert.ok(stats.questions.every(q=>q.correct===1&&q.total===2));
assert.equal(stats.categories.reduce((n,x)=>n+x.total,0),62);
assert.equal(C.learningStats([oldResult]).categories.length,0);
assert.throws(()=>C.learningStats([a,oldResult]));
const csv=C.resultCSV([a,soloResult,{...soloResult,names:['=1+1']}]);
assert.ok(csv.startsWith('\uFEFF'));assert.match(csv,/Lucía/);assert.match(csv,/"'=1\+1"/);
assert.ok(!csv.includes(soloResult.code));assert.equal(csv.split('\r\n').length,5);
