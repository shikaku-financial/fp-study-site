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
assert.equal(tables,308,'39 exam-style true/false questions no longer require source tables');
assert.ok(cleaned>=200,'editorial caveats should be removed from most long academic materials');
const convertedIds=['fp3-017','fp3-031','fp3-036','fp3-063','fp3-065','fp3-066','fp3-067','fp3-071','fp3-072','fp3-074','fp3-124','fp3-135','fp3-141','fp3-142','fp3-143','fp3-144','fp3-042','fp3-061','fp3-075','fp3-083','fp3-121','fp3-122','fp3-131','fp3-132','fp3-133','fp3-151','fp3-152','fp3-154','fp3-162','fp3-164','fp3-172','fp3-037','fp3-069','fp3-070'];
const originalAnswers={'fp3-017':0,'fp3-031':0,'fp3-036':1,'fp3-063':1,'fp3-065':1,'fp3-066':0,'fp3-067':1,'fp3-071':0,'fp3-072':1,'fp3-074':1,'fp3-124':0,'fp3-135':0,'fp3-141':1,'fp3-142':0,'fp3-143':1,'fp3-144':1,'fp3-042':0,'fp3-061':0,'fp3-075':0,'fp3-083':0,'fp3-121':1,'fp3-122':1,'fp3-131':0,'fp3-132':0,'fp3-133':0,'fp3-151':0,'fp3-152':1,'fp3-154':0,'fp3-162':0,'fp3-164':1,'fp3-172':1,'fp3-037':0,'fp3-069':1,'fp3-070':1};
for(const id of convertedIds){
 const q=questions.find(item=>item.id===id);
 assert.ok(q,'missing reauthored exam question '+id);
 assert.equal(view.lookup(q),null,'simple ○× must not force a numerical table '+id);
 assert.ok(q.question.length<155,'exam proposition too long '+id);
 assert.equal(q.answer,originalAnswers[id],'correct answer unexpectedly changed '+id);
 assert.ok(q.choiceExplanations.every(s=>typeof s==='string'&&s.length>=15),'choice reasoning missing '+id);
}
// Knowledge-based insurance questions must not leak answers in a table or
// rely on comparing two displayed figures. The older q132 has also already
// been rewritten upstream as a source-grounded, standalone proposition.
for(const id of ['fp3-037','fp3-069','fp3-070','fp3-132']){
 const q=questions.find(x=>x.id===id);
 assert.ok(q,'missing insurance item '+id);
 assert.equal(view.lookup(q),null,'non-numeric insurance knowledge question '+id);
 assert.ok(q.question.length<150 && !/資料|〈/.test(q.question),'exam-style short insurance proposition '+id);
 assert.ok(!/1,100万円|1,200万円/.test(q.question),'no direct payout comparisons '+id);
 assert.ok(q.explanation.length>60,'must explain underlying product mechanism '+id);
}
for(const id of ['fp3-037','fp3-069','fp3-070']){
 const q=questions.find(x=>x.id===id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','dated source check for '+id);
}
// Five inheritance items are now short self-contained propositions, not table puzzles.
const inheritanceKeys={'fp3-027':0,'fp3-086':1,'fp3-087':0,'fp3-089':1,'fp3-090':1};
for(const [id,answer] of Object.entries(inheritanceKeys)){
 const q=questions.find(x=>x.id===id);
 assert.ok(q&&q.level==='3'&&q.format==='true_false','keep inheritance item and format '+id);
 assert.equal(q.answer,answer,'inheritance answer contract '+id);
 assert.equal(view.lookup(q),null,'superseded inheritance table must not render '+id);
 assert.ok(q.question.length<=110,'short single inheritance assertion '+id);
 assert.ok(!q.question.includes('資料'),'no unneeded reference text '+id);
 assert.ok(q.explanation.length>=55,'substantial explanation '+id);
 assert.equal(q.choiceExplanations.length,2,'reason per response '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','source check date '+id);
}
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
