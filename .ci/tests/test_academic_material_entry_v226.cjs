'use strict';
// Verify academic materials stay synchronized with source questions.
// A question re-authored as a self-contained exam statement must not revive stale tables.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.resolve(__dirname,'../..'));
const view=fs.readFileSync(path.join(root,'academic-view.js'),'utf8');
const qsrc=fs.readFileSync(path.join(root,'questions.js'),'utf8');
const src=fs.readFileSync(path.join(root,'practical-materials.js'),'utf8');
const prefix='const ACADEMIC_MATERIALS = ';
const start=src.indexOf(prefix),end=src.indexOf('\n};\n(() =>',start);
assert.ok(start>=0&&end>start,'authored academic materials source');
const expected=JSON.parse(src.slice(start+prefix.length,end+2));
const qs=JSON.parse(vm.runInNewContext(qsrc+'\nJSON.stringify(QUESTIONS)'));
const ctx={window:{}};
vm.runInNewContext(view,ctx);
const lookup=ctx.window.__fpAcademicMaterialView.lookup;
assert.equal(typeof lookup,'function');
let matched=0,stale=0,restored=0,ordinary=0;
for(const [id,source] of Object.entries(expected)){
 const q=qs.find(item=>item.id===id);
 assert.ok(q,'question missing '+id);
 const actual=lookup(q);
 if(q.question!==source.sourceText){
  // Earlier editorial revisions and 34 new 3級 ○× rewrites supersede old authored
  // material snapshots; never display stale tables from the old questions.
  stale++;
  if(actual)restored++;else ordinary++;
  continue;
 }
 matched++;
 assert.ok(actual,'structured view missing '+id);
 assert.equal(actual.stem,source.stem,'stem mismatch '+id);
 assert.deepEqual(JSON.parse(JSON.stringify(actual.notes)),source.notes,'condition notes mismatch '+id);
 if(source.diagram){
  assert.equal(actual.diagram.alt,source.diagram.alt,'diagram accessibility mismatch '+id);
  assert.equal(actual.diagram.svg,source.diagram.svg,'diagram asset mismatch '+id);
 }else{
  assert.equal(actual.title,source.title,'caption mismatch '+id);
  assert.deepEqual(JSON.parse(JSON.stringify(actual.headers)),source.headers,'column headings mismatch '+id);
  assert.deepEqual(JSON.parse(JSON.stringify(actual.rows)),source.rows,'table data mismatch '+id);
 }
}
assert.equal(matched,222,'current authored materials must remain source-identical');
assert.equal(stale,131,'track editorial changes including 58 newly changed exam questions');
assert.equal(restored,13,'revised questions that still have a table must reconstruct from current text');
assert.equal(ordinary,118,'revised standalone questions must not retain stale source tables');
assert.equal(qs.filter(q=>lookup(q)).length,235,'235 current structured materials render');
for(const id of ['fp2-126','fp2-147']) assert.ok(lookup(qs.find(q=>q.id===id)),'batch30 updated numerical material is rebuilt from active question '+id);
assert.equal(lookup(qs.find(q=>q.id==='fp2-040')),null,'batch29 expired policy question must not show obsolete answer table');
assert.ok(lookup(qs.find(q=>q.id==='fp2-121')),'batch29 sinking fund numerical table must be reconstructed from latest text');
for(const id of ['fp2-032','fp2-045']) assert.ok(lookup(qs.find(q=>q.id===id)),'batch28 current exam calculation table must be rebuilt '+id);
assert.equal(lookup(qs.find(q=>q.id==='fp2-014')),null,'batch27 old type comparison table must not be displayed');
assert.ok(lookup(qs.find(q=>q.id==='fp2-010')),'batch27 revised 6-factor table must be reconstructed from current problem');
for(const id of ['fp3-030','fp3-104']) assert.equal(lookup(qs.find(q=>q.id===id)),null,'batch26 old source table must remain stale '+id);
for(const id of ['fp3-095','fp3-114']) assert.equal(lookup(qs.find(q=>q.id===id)),null,'batch25 obsolete definition table must stay absent '+id);
for(const id of ['fp3-094','fp3-040']) assert.equal(lookup(qs.find(q=>q.id===id)),null,'batch24 obsolete descriptive tables must not reappear '+id);
for(const id of ['fp3-045','fp3-093']) assert.equal(lookup(qs.find(q=>q.id===id)),null,'batch23 obsolete source material must stay absent '+id);
assert.equal(lookup(qs.find(q=>q.id==='fp3-091')),null,'batch22 loan payoff question no longer reveals old net worth formula table');
assert.ok(lookup(qs.find(q=>q.id==='fp3-148')),'batch22 weighted portfolio table is rebuilt from the current source');
for(const id of ['fp3-060','fp3-102']) assert.equal(lookup(qs.find(q=>q.id===id)),null,'batch21 old answer-bearing material must not return '+id);
for(const id of ['fp3-106','fp3-107']) assert.equal(lookup(qs.find(q=>q.id===id)),null,'batch20 must not resurrect answer tables '+id);
for(const id of ['fp3-138','fp3-158']) assert.equal(lookup(qs.find(q=>q.id===id)),null,'batch19 must not restore obsolete source '+id);
assert.equal(lookup(qs.find(q=>q.id==='fp3-144')),null,'the re-authored 3級 national bond concept question needs no obsolete bond-pricing table');
assert.ok(!lookup({id:'test',question:'A question.'}),'ordinary text should retain fallback');
const page=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert.match(page,/academic-view\.js\?v=/,'academic renderer must load on regular FP entry');
assert.ok(page.indexOf('academic-view.js')<page.indexOf('app.js'),'renderer should load before academic quiz logic');
console.log('PASS: 222 authored tables/diagrams match source; 13 revised tables reconstructed; 118 standalone questions remain plain text.');
