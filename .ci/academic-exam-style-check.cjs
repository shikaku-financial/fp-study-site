'use strict';
// Check exam-like display without rewriting the published bank's scoring data.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'academic-view.js'),'utf8'),context);
vm.runInNewContext(fs.readFileSync(path.join(root,'questions.js'),'utf8')+'\nthis.bank=QUESTIONS;',context);
const questions=context.bank;
const view=context.window.__fpAcademicMaterialView;
assert.equal(questions.length,360);
assert.equal(questions.filter(q=>q.level==='3'&&q.format==='true_false').length,90);
assert.equal(questions.filter(q=>q.level==='3'&&q.format==='three_choice').length,90);
assert.equal(questions.filter(q=>q.level==='2'&&q.format==='four_choice').length,180);
let tables=0,cleaned=0;
for(const q of questions){
  const doc=view.lookup(q);
  if(!doc)continue;
  tables++;
  const visible=view.displayNotes(doc.notes);
  assert.ok(visible.length<=doc.notes.length,'unexpected added notes '+q.id);
  assert.equal(typeof view.examStem(q,doc.stem),'string');
  if(visible.join('').length<doc.notes.join('').length)cleaned++;
}
assert.equal(tables,347,'all current structured FP academic materials remain available');
assert.ok(cleaned>=200,'editorial caveats should be removed from most long academic materials');
const bond=questions.find(q=>q.id==='fp3-144');
const material=view.lookup(bond);
assert.equal(material.rows.length,5,'bond calculation conditions stay intact');
assert.equal(material.rows[0][1],'100円');
assert.equal(material.rows[1][1],'2円（固定、各年末払い）');
assert.match(view.examStem(bond,material.stem),/残存期間4年の債券の理論価格の下落率/);
assert.deepEqual(Array.from(view.displayNotes(material.notes)),[
 '固定利付・満期一括償還、途中償還権なし。各年の割引率は同じと仮定する。',
 '税金・手数料・信用状態の変化・不履行なし。'
]);
const tax=questions.find(q=>q.id==='fp3-004');
assert.ok(view.displayNotes(view.lookup(tax).notes).join('').includes('復興特別所得税'),
 'tax exclusions are part of the exam premises, not editorial notes');
const instructions=questions.find(q=>q.id==='fp3-019');
assert.ok(!view.examStem(instructions,view.lookup(instructions).stem).includes('正しければ〇'),
 'do not repeat instructions inside individual true/false items');
assert.equal(bond.answer,1,'original scoring is unchanged');
console.log('PASS academic exam style: '+tables+' structured items, '+cleaned+' concise displays; critical premises preserved');
