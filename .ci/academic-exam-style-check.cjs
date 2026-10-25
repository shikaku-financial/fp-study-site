'use strict';
// Check exam-like display and intentional textbook-level rewrites preserve the scoring contract.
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
assert.equal(tables,325,'22 reauthored true/false questions no longer require source tables');
assert.ok(cleaned>=200,'editorial caveats should be removed from most long academic materials');
const convertedIds=['fp3-017','fp3-031','fp3-036','fp3-063','fp3-065','fp3-066','fp3-067','fp3-071','fp3-072','fp3-074','fp3-124','fp3-135','fp3-141','fp3-142','fp3-143','fp3-144','fp3-037','fp3-069','fp3-070','fp3-131','fp3-132','fp3-133'];
const originalAnswers={'fp3-017':0,'fp3-031':0,'fp3-036':1,'fp3-063':1,'fp3-065':1,'fp3-066':0,'fp3-067':1,'fp3-071':0,'fp3-072':1,'fp3-074':1,'fp3-124':0,'fp3-135':0,'fp3-141':1,'fp3-142':0,'fp3-143':1,'fp3-144':1,'fp3-037':0,'fp3-069':1,'fp3-070':1,'fp3-131':0,'fp3-132':0,'fp3-133':0};
for(const id of convertedIds){
 const q=questions.find(item=>item.id===id);
 assert.ok(q,'missing reauthored exam question '+id);
 assert.equal(view.lookup(q),null,'simple ○× must not force a numerical table '+id);
 assert.ok(q.question.length<155,'exam proposition too long '+id);
 assert.equal(q.answer,originalAnswers[id],'correct answer unexpectedly changed '+id);
 assert.ok(q.choiceExplanations.every(s=>typeof s==='string'&&s.length>=15),'choice reasoning missing '+id);
}
// The previous insurance study text exposed the keyed answer as a direct
// 1,100万円 / 1,200万円 comparison. The actual proposition must require
// product knowledge and must not depend on the removed source table.
const productBasics=['fp3-037','fp3-069','fp3-070','fp3-131','fp3-132','fp3-133'];
for(const id of productBasics){
 const q=questions.find(item=>item.id===id);
 assert.ok(q&&!q.question.includes('〈'),'no table captions in reauthored insurance question '+id);
 assert.ok(!/資料|提示額|独自設例/.test(q.question),'must be answerable without inspection of a data table '+id);
 assert.ok(q.question.split('\n').length===1,'standalone insurance proposition '+id);
 assert.ok(q.explanation.length>=65,'teach the rationale after answering '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','trace scoped source verification '+id);
}
const payout=questions.find(q=>q.id==='fp3-132');
assert.match(payout.question,/現価/,'income-protection item should assess discounted present value');
assert.ok(!/1,100万円|1,200万円/.test(payout.question),'the answer cannot be given away by two amounts');
assert.match(payout.explanation,/将来の年金を現在価値に換算/);
const bond=questions.find(q=>q.id==='fp3-003');
const material=view.lookup(bond);
assert.equal(material.rows.length,3,'FP3 direct-yield calculation still shows three data rows');
assert.equal(material.rows[0][1],'90円','purchase price must remain available');
assert.equal(material.rows[1][1],'1.8％','coupon must remain available');
const govtBond=questions.find(q=>q.id==='fp3-144');
assert.equal(view.lookup(govtBond),null,'rewritten personal government bond question needs no old compound-pricing table');
assert.match(govtBond.question,/変動10年/);
assert.match(govtBond.explanation,/半年ごと/);
assert.match(govtBond.sourceUrl,/mof\.go\.jp/);
const tax=questions.find(q=>q.id==='fp3-004');
assert.ok(view.displayNotes(view.lookup(tax).notes).join('').includes('復興特別所得税'),
 'tax exclusions are part of the exam premises, not editorial notes');
const instructions=questions.find(q=>q.id==='fp3-019');
assert.ok(!view.examStem(instructions,view.lookup(instructions).stem).includes('正しければ〇'),
 'do not repeat instructions inside individual true/false items');
assert.equal(bond.answer,1,'original scoring is unchanged');
console.log('PASS academic exam style: '+tables+' structured items, '+cleaned+' concise displays; critical premises preserved');
