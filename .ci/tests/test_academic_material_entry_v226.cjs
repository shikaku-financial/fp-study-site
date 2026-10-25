'use strict';
// Verify the lightweight academic parser faithfully reconstructs all published
// authored materials from the unchanged question strings (without duplicating data).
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
  // Twelve earlier editorial revisions intentionally replaced the old authored
  // representation; never show stale tables from a mismatched old question.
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
assert.equal(matched,341,'current authored materials must remain source-identical');
assert.equal(stale,12,'track edited questions whose original material snapshots are no longer current');
assert.equal(restored,6,'revised questions that still have a table must reconstruct from current text');
assert.equal(ordinary,6,'short revised questions must retain plain text instead of stale old tables');
assert.equal(qs.filter(q=>lookup(q)).length,347,'all 347 current structured materials render');
assert.equal(lookup(qs.find(q=>q.id==='fp3-144')).rows.length,5,'bond table must show all five rows');
assert.ok(!lookup({id:'test',question:'A question.'}),'ordinary text should retain fallback');
const page=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert.match(page,/academic-view\.js\?v=/,'academic renderer must load on regular FP entry');
assert.ok(page.indexOf('academic-view.js')<page.indexOf('app.js'),'renderer should load before academic quiz logic');
console.log('PASS: 341 authored tables/diagrams match source; 6 current revised tables reconstructed; 6 short revised questions remain plain text.');
