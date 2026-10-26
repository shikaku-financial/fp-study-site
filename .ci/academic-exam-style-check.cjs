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
assert.equal(tables,235,'235 academic questions retain structured source materials');
// Four additional standalone rewrites retire four formerly structured source materials.
assert.ok(cleaned>=152,'editorial caveats should be removed from remaining long academic materials');
// 2026 household-tax questions must test conditions, not hand out the statutory threshold in source tables.
for(const [id,answer] of Object.entries({'fp3-076':1,'fp3-077':0,'fp3-155':1})){
 const q=questions.find(item=>item.id===id);
 assert.ok(q&&q.level==='3'&&q.format==='true_false','2026 household item '+id);
 assert.equal(q.answer,answer,'unchanged correct key '+id);
 assert.equal(q.taxYear,2026,'2026 tax year '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','fixed study law baseline '+id);
 assert.equal(q.choices.length,2,'true-false choices '+id);
 assert.equal(view.lookup(q),null,'no answer-revealing source table '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'one independent true-false statement '+id);
 assert.ok(q.question.length<160,'exam style length '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','2026 tax rule checked '+id);
 assert.ok(q.choiceExplanations.every(t=>t.length>=30),'explained each answer '+id);
}
assert.match(questions.find(q=>q.id==='fp3-076').explanation,/62万円.*配偶者特別控除/s,'2026 spouse income threshold');
assert.match(questions.find(q=>q.id==='fp3-077').explanation,/38万円以上/,'2026 overseas-dependent exception');
assert.match(questions.find(q=>q.id==='fp3-155').explanation,/16歳以上/,'2026 dependent age minimum');
// Check that 2026 life-insurance rules are assessed rather than revealed by a table.
for(const id of ['fp3-078','fp3-079']){
 const q=questions.find(item=>item.id===id);
 assert.ok(q && q.level==='3' && q.format==='true_false','2026 deduction item '+id);
 assert.equal(q.answer,1,'incorrect proposition should be answered false '+id);
 assert.equal(q.choices.length,2,'true/false structure '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','fixed statute baseline '+id);
 assert.equal(q.taxYear,2026,'2026 income tax year '+id);
 assert.equal(view.lookup(q),null,'old answer-revealing deduction table removed '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'independent proposition '+id);
 assert.ok(q.question.length<160,'realistic single proposition '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','checked date '+id);
 assert.equal(q.sourceUrl,'https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1140.htm','official authority '+id);
 assert.ok(q.choiceExplanations.every(s=>s.length>=30),'reason both responses '+id);
}
assert.match(questions.find(q=>q.id==='fp3-078').explanation,/全体.*12万円/,'combined annual limit unchanged');
assert.match(questions.find(q=>q.id==='fp3-079').explanation,/上限5万円/,'old-only ceiling');
assert.match(questions.find(q=>q.id==='fp3-079').explanation,/適用限度額は4万円/,'combined ceiling');
// Applied 3級 cases: permitted extra floor-area, retirement document handover,
// and dividend-credit eligibility under the selected tax regime.
const batch17={'fp3-026':[1,'30㎡'],'fp3-048':[2,'退職の日以後1か月以内'],'fp3-049':[1,'総合課税']};
for(const [id,[key,correct]] of Object.entries(batch17)){
 const q=questions.find(x=>x.id===id);
 assert.ok(q&&q.level==='3'&&q.format==='three_choice','exam item '+id);
 assert.equal(q.answer,key,'answer index preserved '+id);
 assert.equal(q.choices[key],correct,'proper response '+id);
 assert.equal(q.choices.length,3,'exactly three distractors '+id);
 assert.equal(new Set(q.choices).size,3,'distinct responses '+id);
 assert.equal(q.choiceExplanations.length,3,'reasons per answer '+id);
 assert.equal(view.lookup(q),null,'obsolete explanatory source table removed '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'independent stem '+id);
 assert.ok(q.question.length<155,'exam-like stem '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','statutory baseline '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','scoped verification date '+id);
 assert.ok(q.choiceExplanations.every(x=>x.length>=26),'meaningful incorrect responses '+id);
}
const floorReduction=questions.find(q=>q.id==='fp3-026');
const site=Number(floorReduction.question.match(/敷地面積([0-9]+)㎡/)[1]);
const maxRate=Number(floorReduction.question.match(/上限が([0-9]+)％/)[1]);
const actualFloor=Number(floorReduction.question.match(/延べ面積が([0-9]+)㎡/)[1]);
assert.equal(floorReduction.choices[floorReduction.answer],Math.max(0,actualFloor-site*maxRate/100)+'㎡','floor-area reduction verified from inputs');
const retirement=questions.find(q=>q.id==='fp3-048');
assert.match(retirement.explanation,/退職の日以後1か月以内/,'one-month deadline');
assert.match(retirement.explanation,/税務署への提出範囲/,'distinguish employee handover');
const dividend=questions.find(q=>q.id==='fp3-049');
assert.match(dividend.explanation,/総合課税.*申告分離課税/s,'dividend credit depends on tax choice');
assert.equal(dividend.sourceUrl,'https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1250.htm','official dividend-credit source');
// FP3 contextual interpretation: PBR vs PER and physical/property insurance distinctions.
for(const [id,answer] of Object.entries({'fp3-101':2,'fp3-140':0})){
 const q=questions.find(item=>item.id===id);
 assert.ok(q&&q.level==='3'&&q.format==='three_choice','batch18 FP3 item '+id);
 assert.equal(q.answer,answer,'batch18 scoring index '+id);
 assert.equal(q.choices.length,3,'three responses '+id);
 assert.equal(new Set(q.choices).size,3,'unique responses '+id);
 assert.equal(q.choiceExplanations.length,3,'per-response explanation '+id);
 assert.equal(view.lookup(q),null,'remove irrelevant answer-bearing data table '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'self-contained stem '+id);
 assert.ok(q.question.length<145,'moderate exam stem length '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','law baseline '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','verified source timestamp '+id);
 assert.ok(q.choiceExplanations.every(x=>x.length>=26),'reasons for right and wrong options '+id);
}
const indicators=questions.find(q=>q.id==='fp3-101');
const aPrice=Number(indicators.question.match(/株価は1株([0-9,]+)円/)[1].replace(/,/g,''));
const aBps=Number(indicators.question.match(/BPS）は([0-9,]+)円/)[1].replace(/,/g,''));
const aEps=Number(indicators.question.match(/EPS）は([0-9,]+)円/)[1].replace(/,/g,''));
const indicatorLabel=`PBR：${aPrice/aBps}倍、PER：${aPrice/aEps}倍`;
assert.equal(indicators.choices[indicators.answer],indicatorLabel,'PBR and PER independently calculated');
const motor=questions.find(q=>q.id==='fp3-140');
assert.match(motor.question,/他人の塀.*契約自動車も損傷/,'different insured interest categories');
assert.match(motor.choices[motor.answer],/相手の塀：対物賠償保険／自分の車：車両保険/,'third-party and own car correctly classified');
assert.match(motor.explanation,/約款.*免責/,'individual coverage conditions still apply');
// Batch30: use capital-recovery rather than sinking-fund factor; compare
// the maturity-sensitive price changes of two zero-coupon bonds.
// Local scope avoids colliding with previous independent test declarations.
{
 const keys={'fp2-126':3,'fp2-147':3};
 for(const [id,answer] of Object.entries(keys)){
  const q=questions.find(x=>x.id===id);
  assert.ok(q&&q.level==='2'&&q.format==='four_choice','batch30 item '+id);
  assert.equal(q.answer,answer,'keep original answer position '+id);
  assert.equal(q.lawReferenceDate,'2026-04-01','retain site law basis '+id);
  assert.equal(q.sourceCheckedDate,'2026-10-26','date of scoped primary-source verification '+id);
  assert.equal(q.choices.length,4,'FP2 four-choice integrity '+id);
  assert.equal(new Set(q.choices).size,4,'unique distractors '+id);
  assert.equal(q.choiceExplanations.length,4,'explain all answer options '+id);
  assert.ok(q.choiceExplanations.every(t=>t.length>=35),'material reasoning for distractors '+id);
  assert.ok(view.lookup(q),'retain mathematical source table '+id);
 }
 const withdrawal=questions.find(x=>x.id==='fp2-126');
 const values=withdrawal.question.match(/金融資産([0-9,]+)万円.*毎年末に([0-9]+)回同額/);
 const rate=withdrawal.question.match(/年([0-9]+)％の年1回複利/);
 const factor=withdrawal.question.match(/資本回収係数 \/ ([0-9.]+)/);
 assert.ok(values&&rate&&factor,'present value, number of payments, fixed rate and factor given');
 const principal=Number(values[1].replace(/,/g,'')),num=Number(values[2]),r=Number(rate[1])/100,coef=Number(factor[1]);
 assert.equal(principal,1000,'1,000万円 opening funds');
 assert.equal(num,5,'5 end-of-year withdrawals');
 assert.ok(Math.abs(coef-r/(1-(1+r)**(-num)))<0.0001,'factor from independent compound interest formula');
 const annual=principal*coef;
 assert.ok(Math.abs(annual-212.2)<1e-9,'table factor annual amount in man-yen');
 assert.equal(withdrawal.choices[withdrawal.answer],'212万2,000円','displayed factor used for keyed withdrawal amount');
 assert.equal(withdrawal.choices[0],'192万2,000円','sinking-fund confusion distractor');
 assert.equal(withdrawal.choices[1],'200万円','interest-free withdrawal distractor');
 assert.match(withdrawal.explanation,/1,000万円×0.2122＝212.2万円/,'explain applied factor');
 const bond=questions.find(x=>x.id==='fp2-147');
 assert.match(bond.question,/残存期間は1年、Bは5年/,'different remaining maturities');
 assert.match(bond.question,/年2％から年3％へ上昇/,'identical yield shift');
 assert.match(bond.question,/理論価格＝100円÷（1＋要求利回り）の残存年数乗/,'source table retains general formula');
 const price=(n,y)=>100/(1+y)**n;
 const shorter=price(1,0.02)-price(1,0.03);
 const longer=price(5,0.02)-price(5,0.03);
 assert.ok(Math.abs(shorter-0.9518370455)<0.0000001,'1-year discount-bond loss');
 assert.ok(Math.abs(longer-4.3122025446)<0.0000001,'5-year discount-bond loss');
 assert.ok(longer>shorter,'5-year higher sensitivity under identical assumptions');
 assert.equal(bond.choices[bond.answer],'Bの方がAよりも理論価格の下落額が大きい','correct maturity comparison');
 assert.match(bond.explanation,/約0.95円.*約4.31円/,'quantify discount-bond differences');
 assert.match(bond.sourceUrl,/^https:\/\/www\.jsda\.or\.jp\//,'official securities association evidence');
}
// Batch29: compute the sinking-fund deposit rather than just naming a
// factor; distinguish post-premium whole-life coverage from expired policies.
{
const sources={'fp2-121':0,'fp2-040':2};
for(const [id,index] of Object.entries(sources)){
 const q=questions.find(z=>z.id===id);
 assert.ok(q&&q.level==='2'&&q.format==='four_choice','batch29 FP2 format '+id);
 assert.equal(q.answer,index,'keep historical grading '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','site reference unchanged '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-26','review timestamp '+id);
 assert.equal(q.choices.length,4,'four alternatives '+id);
 assert.equal(new Set(q.choices).size,4,'distinct alternatives '+id);
 assert.equal(q.choiceExplanations.length,4,'per-option rationale '+id);
 assert.ok(q.choiceExplanations.every(t=>t.length>=30),'reason for each distractor '+id);
}
const annual=questions.find(z=>z.id==='fp2-121');
assert.ok(view.lookup(annual),'keep numerical coefficient table for application question');
assert.match(annual.question,/10年後に600万円.*年3％.*毎年末に10回/s,'goal, annual return, period and payment timing');
const data=annual.question.match(/減債基金係数 \/ ([0-9.]+)/);
assert.ok(data,'sinking-fund factor is available in the displayed table');
const factor=Number(data[1]);
const exactFactor=(0.03)/(Math.pow(1.03,10)-1);
assert.ok(Math.abs(factor-exactFactor)<0.00005,'rounded annual factor independently checked');
const annualDeposit=600*factor; // 10,000-yen units
assert.equal(annualDeposit,52.32,'annual savings amount from provided factor');
assert.equal(annual.choices[annual.answer],'52万3,200円','correct answer derived from table');
assert.equal(annual.choices[1],'70万3,200円','capital-recovery misuse remains a distractor');
assert.equal(annual.choices[2],'446万4,600円','present-value misuse remains a distractor');
assert.equal(annual.choices[3],'806万3,400円','future-value misuse remains a distractor');
assert.match(annual.explanation,/600万円×0.0872＝52万3,200円/,'formula and calculation taught');
const after=questions.find(z=>z.id==='fp2-040');
assert.equal(view.lookup(after),null,'old term/endowment/whole-life comparison table must not disclose answer');
assert.equal(after.question.split(String.fromCharCode(10)).length,1,'self-contained scenario');
assert.match(after.question,/50歳時.*60歳で保険料の払込みが完了.*一生涯の死亡保障800万円.*60歳で満了し更新しない.*65歳で死亡/s,'premiums paid, benefit coverage, policy expiry and death timing explicit');
assert.equal(after.choices[after.answer],'800万円','only remaining death benefit is whole life');
assert.match(after.explanation,/終身保険.*死亡保障が一生涯.*800万円/s,'explain coverage after premium payments complete');
assert.match(after.explanation,/養老保険.*満期保険金400万円.*死亡保険金には合算しません/s,'exclude maturity payout from death claim');
assert.match(after.sourceUrl,/^https:\/\/www\.jili\.or\.jp\//,'official non-commercial insurance guidance');
}
// Batch28: compute final value of five end-of-year contributions and a
// one-year bond's discounted fixed coupon plus principal from the stem values.
{
  for(const id of ['fp2-032','fp2-045']){
    const q=questions.find(x=>x.id===id);
    assert.ok(q&&q.level==='2'&&q.format==='four_choice','batch28 FP2 item '+id);
    assert.equal(q.answer,0,'preserved grading index '+id);
    assert.equal(q.lawReferenceDate,'2026-04-01','unchanged law baseline '+id);
    assert.equal(q.sourceCheckedDate,'2026-10-26','source and arithmetic audit date '+id);
    assert.equal(q.choices.length,4,'four choices '+id);
    assert.equal(q.choiceExplanations.length,4,'all options explained '+id);
    assert.equal(new Set(q.choices).size,4,'distinct distractors '+id);
    assert.ok(q.choiceExplanations.every(t=>t.length>=32),'explain each incorrect calculation '+id);
    assert.ok(view.lookup(q),'retain source material needed for calculation '+id);
  }
  const annuity=questions.find(x=>x.id==='fp2-032');
  assert.match(annuity.question,/5回目の積立直後の税引前元利合計額/,'final cumulative savings rather than coefficient name');
  assert.doesNotMatch(annuity.question,/係数名の選択/,'remove obsolete question instructions');
  const a=annuity.question.match(/毎年末に([0-9]+)万円ずつ([0-9]+)回.*年([0-9]+)％/s);
  const factor=annuity.question.match(/年金終価係数 \/ ([0-9.]+)/);
  assert.ok(a&&factor,'annual contribution, count, yield, and coefficient in the givens');
  const [contribution,numberOfPayments,interestPct]=a.slice(1).map(Number);
  const listedFactor=Number(factor[1]);
  assert.equal(numberOfPayments,5,'five end-year payments');
  const independentlyComputedFactor=((1+interestPct/100)**numberOfPayments-1)/(interestPct/100);
  assert.ok(Math.abs(independentlyComputedFactor-listedFactor)<0.0001,'rounded annuity coefficient is mathematically plausible');
  const futureValueYen=contribution*10000*listedFactor;
  assert.equal(Math.round(futureValueYen),1561200,'correct amount independently computed');
  assert.equal(annuity.choices[annuity.answer],'156万1,200円','future value keyed in original index');
  assert.equal(annuity.choices[1],'141万4,050円','present annuity value should be wrong');
  assert.equal(annuity.choices[2],'33万1,230円','one-time coefficient should be wrong');
  assert.equal(annuity.choices[3],'6万3,660円','capital recovery coefficient should be wrong');

  const bond=questions.find(x=>x.id==='fp2-045');
  const cash=bond.question.match(/1年後に額面([0-9]+)円の償還と固定利子([0-9]+)円/);
  const yields=bond.question.match(/要求利回りが年([0-9]+)％から年([0-9]+)％に上昇/);
  assert.ok(cash&&yields,'bond principal, fixed coupon and both market yields provided');
  const redemption=Number(cash[1]),coupon=Number(cash[2]),oldYield=Number(yields[1]),newYield=Number(yields[2]);
  assert.equal(redemption+coupon,102,'coupon and principal summed once');
  assert.equal((redemption+coupon)/(1+oldYield/100),100,'old price matches face value');
  assert.ok(newYield>oldYield,'market yield rises');
  const value=(redemption+coupon)/(1+newYield/100);
  assert.equal(value.toFixed(2),'99.03','discount with new market yield');
  assert.equal(bond.choices[bond.answer],'約'+value.toFixed(2)+'円','bond price keyed at unchanged position');
  assert.equal(bond.choices[1],'100.00円','stale yield distractor');
  assert.equal(bond.choices[2],'102.00円','undiscounted cash flow distractor');
  assert.equal(bond.choices[3],'103.00円','coupon versus market yield distractor');
  assert.match(bond.explanation,/102÷1.03＝約99.0291円/,'derivation explained');
  assert.match(bond.sourceUrl,/^https:\/\/www\.j-flec\.go\.jp\//,'financial literacy official education source');
}
// Batch27: FP2 four-choice calculations must preserve grading indexes
// and teach when a compound lump-sum future factor is applicable.
{
for(const [id,index] of Object.entries({'fp2-010':2,'fp2-014':2})){
 const q=questions.find(x=>x.id===id);
 assert.ok(q&&q.level==='2'&&q.format==='four_choice','batch27 FP2 question '+id);
 assert.equal(q.answer,index,'unchanged historical answer index '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','unchanged site statute baseline '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-26','scoped verification date '+id);
 assert.equal(q.choices.length,4,'four exam options '+id);
 assert.equal(new Set(q.choices).size,4,'each exam choice distinct '+id);
 assert.equal(q.choiceExplanations.length,4,'explain every choice '+id);
 assert.ok(q.choiceExplanations.every(t=>t.length>=28),'substantive distractor reasons '+id);
}
const future=questions.find(x=>x.id==='fp2-010');
const futureMaterials=view.lookup(future);
assert.ok(futureMaterials,'keep coefficient source material for a real numeric exam calculation');
assert.match(future.question,/4年後の税引前元利合計額/,'future value not coefficient label');
assert.match(future.question,/表中の数値をそのまま用い/,'rounded displayed factor defines numerical answer');
assert.ok(!future.question.includes('係数名の選択'),'obsolete name-lookup instruction removed');
const p=future.question.match(/現在の([0-9]+)万円を年([0-9]+)％.*([0-9]+)年間/);
const coef=future.question.match(/終価係数 \/ ([0-9.]+)/);
assert.ok(p&&coef,'present capital, return, duration and future-value coefficient specified');
const capital=Number(p[1]),years=Number(p[3]),rate=Number(p[2]),givenFactor=Number(coef[1]);
assert.equal(years,4,'4 annual compounding periods');
assert.equal(rate,3,'annual quoted rate');
assert.ok(Math.abs(givenFactor-(1+rate/100)**years)<0.0001,'rounded factor independently checked');
const futureAmount=capital*givenFactor; // amount in 10,000-yen units
assert.equal(Math.round(futureAmount*1000),225100,'future yen-thousands calculated');
assert.equal(future.choices[future.answer],'225万1,000円','computed answer at the original grading index');
assert.equal(future.choices[0],'177万7,000円','current-value factor as distractor');
assert.equal(future.choices[1],'836万7,200円','annuity factor as distractor');
assert.equal(future.choices[3],'47万8,000円','sinking fund factor as distractor');
const insurance=questions.find(x=>x.id==='fp2-014');
assert.equal(view.lookup(insurance),null,'outdated answer-disclosing type table must not display');
assert.equal(insurance.question.split(String.fromCharCode(10)).length,1,'four-choice scenario is self-contained');
assert.match(insurance.question,/定期保険.*養老保険.*終身保険/,'all three contract types stated');
assert.match(insurance.question,/10年後、Aさんが生存.*終身保険は有効/,'maturity and continued coverage conditions explicit');
assert.match(insurance.choices[insurance.answer],/養老保険から満期保険金500万円.*終身保険の死亡保障300万円.*継続/,'endowment payout and whole life coverage distinguished');
assert.match(insurance.explanation,/満期保険金.*死亡保険金.*同時に受け取ることはできません/,'death and survival benefits not simultaneous');
assert.match(insurance.sourceUrl,/^https:\/\/www\.jili\.or\.jp\//,'primary life-insurance public foundation');
}
// Batch26: jurisdiction and start of the renunciation window depend on
// decedent residence and when the heir learned of their inheritance,
// while fund strategy is classified by objective rather than realized return.
for(const [id,index] of Object.entries({'fp3-030':1,'fp3-104':0})){
 const q=questions.find(z=>z.id===id);
 assert.ok(q&&q.level==='3'&&q.format==='three_choice','batch26 question '+id);
 assert.equal(q.answer,index,'historical answer position '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','fixed 2026 legal reference date '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-26','source review date '+id);
 assert.equal(q.choices.length,3,'three answer choices '+id);
 assert.equal(new Set(q.choices).size,3,'distinct choices '+id);
 assert.equal(q.choiceExplanations.length,3,'every choice explained '+id);
 assert.ok(q.choiceExplanations.every(x=>x.length>=35),'explain misleading alternatives '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'not an answer-bearing source table '+id);
 assert.equal(view.lookup(q),null,'obsolete structured source material must not render '+id);
 assert.ok(q.question.length<205,'self-contained mobile friendly scenario '+id);
}
const waiver=questions.find(z=>z.id==='fp3-030');
assert.match(waiver.question,/2026年1月5日に死亡.*最後の住所地は大阪市.*東京都在住.*3月10日に.*初めて知り/s,'decedent address differs from heir; knowledge differs from death');
assert.match(waiver.choices[waiver.answer],/Aさんの最後の住所地の家庭裁判所.*相続開始を知った時から3か月以内/,'correct jurisdiction and knowledge-based 3-month window');
assert.match(waiver.choiceExplanations[0],/住所地.*最後の住所地.*死亡日.*知った時/s,'first distractor must explain both mistakes');
assert.match(waiver.sourceUrl,/^https:\/\/www\.courts\.go\.jp\//,'court primary source');
const objectives=questions.find(z=>z.id==='fp3-104');
assert.match(objectives.question,/Aは指数とできるだけ同じ値動き.*Bは運用担当者が銘柄を独自に選んで指数を上回る.*Bの成績が指数を下回った/s,'both objectives and underperformance specified');
assert.match(objectives.choices[objectives.answer],/Aはインデックス型、Bはアクティブ型.*分類は変わらない/,'do not reclassify strategy based on historical results');
assert.match(objectives.explanation,/指数を上回る成果.*実際に指数を下回った.*インデックス型/s,'explain distinction between objective and outcome');
assert.match(objectives.sourceUrl,/^https:\/\/www\.imaj\.or\.jp\//,'fund trade group source');
// Batch25: recover real planning shortfall and directly capitalized price
// independently from the values specified in the application questions.
for(const [id,index] of Object.entries({'fp3-095':1,'fp3-114':2})){
 const q=questions.find(x=>x.id===id);
 assert.ok(q&&q.level==='3'&&q.format==='three_choice','batch25 item '+id);
 assert.equal(q.answer,index,'preserve historical answer position '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','unchanged legal reference date '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-26','source check recorded '+id);
 assert.equal(q.choices.length,3,'all choice options '+id);
 assert.equal(new Set(q.choices).size,3,'unique options '+id);
 assert.equal(q.choiceExplanations.length,3,'all distractor explanations '+id);
 assert.ok(q.choiceExplanations.every(t=>t.length>=35),'substantive rationales '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'self-contained application item '+id);
 assert.equal(view.lookup(q),null,'old answer-oriented material is not rendered '+id);
 assert.ok(q.question.length<205,'question is readable on mobile '+id);
}
const eventGap=questions.find(q=>q.id==='fp3-095');
const p=eventGap.question.match(/預貯金([0-9]+)万円.*2027年末と2028年末にそれぞれ([0-9]+)万円.*積立後.*進学費用([0-9]+)万円と住宅改修費用([0-9]+)万円/s);
assert.ok(p,'event timing, annual savings and two costs explicitly stated');
const [opening,annual,education,renovation]=p.slice(1).map(Number);
const available=opening+annual*2,expense=education+renovation,shortfall=expense-available;
assert.equal(available,290,'2027 and 2028 savings incorporated exactly once');
assert.equal(expense,370,'both life event outflows counted');
assert.equal(shortfall,80,'shortfall recomputed from actual stem');
assert.equal(eventGap.choices[eventGap.answer],shortfall+'万円','computed correct answer');
assert.equal(eventGap.choices[0],expense-opening+'万円','incorrectly ignores contributions');
assert.equal(eventGap.choices[2],available+'万円','available funds is not a shortfall');
const cap=questions.find(q=>q.id==='fp3-114');
const c=cap.question.match(/年間純収益は([0-9]+)万円.*還元利回りは年([0-9]+)％/);
assert.ok(c,'annual stabilized income and capitalization rate both supplied');
const noi=Number(c[1]),rate=Number(c[2]),capitalized=noi/(rate/100);
assert.equal(capitalized,4000,'independently calculate direct capitalization');
assert.equal(cap.choices[cap.answer],capitalized.toLocaleString('en-US')+'万円','capitalized price keyed');
assert.equal(cap.choices[0],(noi*rate).toLocaleString('en-US')+'万円','rate-as-multiplier distractor');
assert.equal(cap.choices[1],noi+'万円','annual income is not the whole property price');
assert.match(cap.explanation,/240万円÷0.06＝4,000万円/,'state formula and calculation');
assert.match(cap.sourceUrl,/^https:\/\/www\.mlit\.go\.jp\//,'official ministry primary method');
// Batch24: distinguish repayment schedule trade-offs and income protection
// without disclosing the keyed policy or repayment method in a source table.
for(const [id,correct] of Object.entries({'fp3-094':1,'fp3-040':2})){
 const q=questions.find(x=>x.id===id);
 assert.ok(q&&q.level==='3'&&q.format==='three_choice','batch24 item '+id);
 assert.equal(q.answer,correct,'unchanged answer index '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','2026 law baseline '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-26','bounded source check '+id);
 assert.equal(q.choices.length,3,'three choices '+id);
 assert.equal(new Set(q.choices).size,3,'unique choices '+id);
 assert.equal(q.choiceExplanations.length,3,'each option explained '+id);
 assert.ok(q.choiceExplanations.every(v=>v.length>=40),'full distractor reasoning '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'standalone stem '+id);
 assert.equal(view.lookup(q),null,'no obsolete answer-bearing source table '+id);
 assert.ok(q.question.length<220,'exam style length '+id);
}
const repayment=questions.find(q=>q.id==='fp3-094');
assert.match(repayment.question,/同額・同期間・同じ固定金利/,'equal financing assumptions explicit');
assert.match(repayment.question,/元利均等返済.*元金均等返済/,'both types distinguished');
assert.match(repayment.choices[repayment.answer],/元金均等返済.*返済開始当初.*大きい.*総支払利息は少ない/,'principal-equal type initial and total interest comparison');
assert.match(repayment.explanation,/元金残高が早く減り.*総支払利息|元金残高が早く減り.*利息/s,'explain interest difference from amortization');
assert.equal(repayment.sourceUrl,'https://www.smtb.jp/personal/loan/house/about/repayment','primary official bank explanation');
const survivor=questions.find(q=>q.id==='fp3-040');
assert.match(survivor.question,/今後15年間.*毎月一定額.*満期.*総額は原則少なく/s,'income support scenario includes duration and declining aggregate');
assert.equal(survivor.choices[survivor.answer],'収入保障保険','monthly survivor income by income-protection term insurance');
assert.match(survivor.explanation,/最低保証期間/,'avoid implying all income protection policies end immediately');
assert.match(survivor.explanation,/満期生存保険金/,'distinguish endowment maturity');
assert.equal(survivor.sourceUrl,'https://www.jili.or.jp/knows_learns/kind/main/40.html','Life Insurance Culture Center main policy definition');
// Batch23: currency round-trip profit/loss and the spending needed to
// turn a deficit into a target surplus are calculated from actual givens.
for(const [id,answer] of Object.entries({'fp3-045':2,'fp3-093':2})){
 const q=questions.find(x=>x.id===id);
 assert.ok(q&&q.level==='3'&&q.format==='three_choice','batch23 item '+id);
 assert.equal(q.answer,answer,'unchanged answer position '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','fixed site law date '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-26','new source/math check date '+id);
 assert.equal(q.choices.length,3,'three choices '+id);
 assert.equal(new Set(q.choices).size,3,'distinct options '+id);
 assert.equal(q.choiceExplanations.length,3,'per-answer explanations '+id);
 assert.ok(q.choiceExplanations.every(t=>t.length>=29),'explain each outcome '+id);
 assert.equal(view.lookup(q),null,'no obsolete source table '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'standalone, exam-like stem '+id);
 assert.ok(q.question.length<210,'avoid overlong conditions '+id);
}
const fxRound=questions.find(q=>q.id==='fp3-045');
const fxParams=fxRound.question.match(/([0-9,]+)米ドルを、1米ドル＝([0-9]+)円のTTS.*1米ドル＝([0-9]+)円のTTB/s);
assert.ok(fxParams,'foreign currency units and both buy/sell rates must be supplied');
const [units,tts,ttb]=fxParams.slice(1).map(x=>Number(x.replace(/,/g,'')));
assert.ok(tts>ttb&&units>0,'verify rates make a loss');
const fxPnL=units*(ttb-tts);
assert.equal(fxPnL,-2000,'independent TTS/TTB profit-loss calculation');
assert.equal(fxRound.choices[fxRound.answer],Math.abs(fxPnL).toLocaleString('en-US')+'円の損失','loss is correct choice');
assert.match(fxRound.explanation,/151,000円.*149,000円.*－2,000円/s,'explain principal and receipts');
assert.match(fxRound.sourceUrl,/bk\.mufg\.jp\/tameru\/gaika/,'official bank FX guidance');
const cashflow=questions.find(q=>q.id==='fp3-093');
const household=cashflow.question.match(/年間手取り収入([0-9]+)万円、生活費([0-9]+)万円、その他支出([0-9]+)万円.*年間収支を([0-9]+)万円の黒字/s);
assert.ok(household,'all budget inputs and goal are present');
const [income,living,other,target]=household.slice(1).map(Number);
const baseline=income-living-other;
assert.equal(baseline,-30,'baseline cashflow deficit independently derived');
const required=target-baseline;
assert.equal(required,60,'minimum improvement to target surplus independently derived');
assert.equal(cashflow.choices[cashflow.answer],required+'万円','correct improvement choice');
assert.equal(cashflow.choices[0],-baseline+'万円','breakeven-only distractor');
assert.equal(cashflow.choices[1],(required+target)+'万円','excessive-cut distractor');
// Batch22: paying down principal reduces assets and liabilities equally;
// unequal portfolio weights require a weighted, not arithmetic, mean.
for(const [id,index] of Object.entries({'fp3-091':0,'fp3-148':1})){
 const q=questions.find(x=>x.id===id);
 assert.ok(q&&q.level==='3'&&q.format==='three_choice','batch22 item '+id);
 assert.equal(q.answer,index,'unchanged answer position '+id);
 assert.equal(q.choices.length,3,'three options '+id);
 assert.equal(new Set(q.choices).size,3,'unique choices '+id);
 assert.equal(q.choiceExplanations.length,3,'per-choice explanations '+id);
 assert.ok(q.choiceExplanations.every(t=>t.length>=30),'explain each distractor '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','fixed baseline '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-26','scoped verification date '+id);
}
const homeBalance=questions.find(q=>q.id==='fp3-091');
assert.equal(view.lookup(homeBalance),null,'do not resurrect old formula-bearing source table');
assert.equal(homeBalance.question.split(String.fromCharCode(10)).length,1,'standalone debt-payment case');
assert.ok(homeBalance.question.length<=150,'exam-like concise question');
const b=homeBalance.question.match(/資産は([0-9,]+)万円、負債は住宅ローン残高([0-9,]+)万円.*預貯金([0-9,]+)万円.*ローン元本([0-9,]+)万円/);
assert.ok(b,'source gives assets, liabilities and both matched repayment amounts');
const [assets,debt,cashOut,principalPaid]=b.slice(1).map(x=>Number(x.replace(/,/g,'')));
assert.equal(cashOut,principalPaid,'principal-only payment reduces assets and debt equally');
const netBefore=assets-debt,netAfter=assets-cashOut-(debt-principalPaid);
assert.equal(netBefore,800,'before repayment balance sheet');
assert.equal(netAfter,netBefore,'net assets unchanged by principal-only repayment');
assert.equal(homeBalance.choices[homeBalance.answer],netAfter.toLocaleString('en-US')+'万円（変化なし）','calculated answer');
assert.equal(homeBalance.choices[1],(netAfter-cashOut).toLocaleString('en-US')+'万円（200万円減少）','cash-only distractor');
assert.equal(homeBalance.choices[2],(netAfter+principalPaid).toLocaleString('en-US')+'万円（200万円増加）','debt-only distractor');
const weighted=questions.find(q=>q.id==='fp3-148');
assert.ok(view.lookup(weighted),'preserve the useful portfolio data table');
assert.ok(!weighted.question.includes('計算式 /'),'do not disclose calculation directly in source materials');
const weightMatch=weighted.question.match(/投資比率 \/ A：([0-9]+)％、B：([0-9]+)％/);
const rateMatch=weighted.question.match(/年間期待収益率 \/ A：([0-9]+)％、B：([0-9]+)％/);
assert.ok(weightMatch&&rateMatch,'two-asset weights and annual rates');
const [wa,wb]=weightMatch.slice(1).map(Number),[ra,rb]=rateMatch.slice(1).map(Number);
assert.equal(wa+wb,100,'weights total 100 percent');
assert.notEqual(wa,wb,'non-equal allocation forces actual weighting');
const weightedValue=(wa*ra+wb*rb)/100;
assert.equal(weightedValue,4,'independently calculate weighted expected return');
assert.equal(weighted.choices[weighted.answer],weightedValue+'％','expected return follows inputs');
assert.equal(weighted.choices[0],(ra+rb)/2+'％','unweighted-average distractor');
assert.equal(weighted.choices[2],(ra+rb)+'％','naive sum distractor');
// Batch21: distinguish lifetime gift from succession on death and
// calculate both coupon income and redemption gain from independent inputs.
for(const [id,key] of Object.entries({'fp3-060':2,'fp3-102':2})){
 const q=questions.find(x=>x.id===id);
 assert.ok(q&&q.level==='3'&&q.format==='three_choice','batch21 question '+id);
 assert.equal(q.answer,key,'preserve scoring index '+id);
 assert.equal(q.choices.length,3,'three options '+id);
 assert.equal(new Set(q.choices).size,3,'unique options '+id);
 assert.equal(q.choiceExplanations.length,3,'explain each answer '+id);
 assert.ok(q.choiceExplanations.every(v=>v.length>=29),'substantive rationale '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'no answer-bearing source table '+id);
 assert.ok(q.question.length<150,'compact application question '+id);
 assert.equal(view.lookup(q),null,'old source material must not show '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','fixed site law basis '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-26','audit timestamp '+id);
}
const lifetime=questions.find(q=>q.id==='fp3-060');
assert.match(lifetime.question,/無償.*承諾.*死亡.*承継/s,'compare accepted gift contract with succession');
assert.equal(lifetime.choices[lifetime.answer],'生前：贈与／死亡後：相続','distinct legal transfer sources');
assert.match(lifetime.explanation,/民法549条.*民法882条/s,'Civil Code legal bases explained');
const bondReturn=questions.find(q=>q.id==='fp3-102');
const bondGivens=bondReturn.question.match(/債券を([0-9]+)万円で購入し、1年後の満期に([0-9]+)万円で償還.*合計([0-9]+)万円の利息/);
assert.ok(bondGivens,'investment principal, redemption and interest given');
const [price,redemption,coupon]=bondGivens.slice(1).map(Number);
const capitalGain=redemption-price;
const totalReturn=capitalGain+coupon;
assert.equal(capitalGain,5,'independently verify redemption gain');
assert.equal(totalReturn,9,'independently verify total bond earnings');
assert.equal(bondReturn.choices[bondReturn.answer],totalReturn+'万円','correct answer derived from scenario');
assert.equal(bondReturn.choices[0],coupon+'万円','interest-only distractor');
assert.equal(bondReturn.choices[1],capitalGain+'万円','capital-gain-only distractor');
// Batch20: verify two independent 2026 income-eligibility case questions.
for(const [id,key] of Object.entries({'fp3-106':1,'fp3-107':1})){
 const q=questions.find(x=>x.id===id);
 assert.ok(q&&q.level==='3'&&q.format==='three_choice','batch20 question '+id);
 assert.equal(q.answer,key,'unchanged answer location '+id);
 assert.equal(q.taxYear,2026,'2026 income tax year '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','2026 legal baseline '+id);
 assert.equal(q.choices.length,3,'three answer options '+id);
 assert.equal(new Set(q.choices).size,3,'distinct answer options '+id);
 assert.equal(q.choiceExplanations.length,3,'all answer options explained '+id);
 assert.ok(q.choiceExplanations.every(t=>t.length>=32),'substantive distractor explanations '+id);
 assert.equal(view.lookup(q),null,'answer-bearing original source table is stale '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'standalone scenario '+id);
 assert.ok(q.question.length<230,'concise scenario '+id);
 assert.match(q.question,/2026年分.*12月1日施行/,'year and effective-date distinction '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','source review recorded '+id);
}
const deps=questions.find(q=>q.id==='fp3-106');
const dep=deps.question.match(/配偶者Aの合計所得金額は([0-9]+)万円、17歳の子Bは([0-9]+)万円、18歳の子Cは([0-9]+)万円/);
assert.ok(dep,'income conditions and eligible dependent ages are explicit');
const depEligible=['A','B','C'].filter((_,i)=>Number(dep[i+1])<=62);
assert.deepEqual(depEligible,['A','B'],'2026 dependent threshold includes 62 and excludes 64');
assert.equal(deps.choices[deps.answer],depEligible.join('と'),'dependent correct option calculated from givens');
const students=questions.find(q=>q.id==='fp3-107');
const vals=students.question.match(/Aが勤労所得([0-9]+)万円とそれ以外([0-9]+)万円、Bが勤労所得([0-9]+)万円とそれ以外([0-9]+)万円、Cが勤労所得([0-9]+)万円とそれ以外([0-9]+)万円/);
assert.ok(vals,'student working/nonworking incomes explicit');
const qualifying=['A','B','C'].filter((_,i)=>{
 const work=Number(vals[1+2*i]),other=Number(vals[2+2*i]);
 return work>0&&work+other<=89&&other<=10;
});
assert.deepEqual(qualifying,['B'],'independently check 89-total and 10-nonworking caps');
assert.equal(students.choices[students.answer],qualifying.join('と')+'のみ','student correct answer follows both limits');
assert.match(students.explanation,/83万円.*11万円.*87万円.*9万円.*90万円/s,'explain why each scenario succeeds or fails');
// Batch19: verify both insurance limitation periods and independently calculate
// the retirement-income deduction rather than only matching a memorized unit.
for(const [id,key] of Object.entries({'fp3-138':0,'fp3-158':2})){
 const q=questions.find(x=>x.id===id);
 assert.ok(q&&q.level==='3'&&q.format==='three_choice','batch19 item '+id);
 assert.equal(q.answer,key,'unchanged scoring index '+id);
 assert.equal(q.choices.length,3,'three options '+id);
 assert.equal(new Set(q.choices).size,3,'unique options '+id);
 assert.equal(q.choiceExplanations.length,3,'per-choice explanation '+id);
 assert.ok(q.choiceExplanations.every(t=>t.length>=27),'reason for each option '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'self-contained exam stem '+id);
 assert.ok(q.question.length<150,'moderate stem length '+id);
 assert.equal(view.lookup(q),null,'old answer-bearing source table removed '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','legal reference date '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','scoped source check date '+id);
}
const claimLimit=questions.find(q=>q.id==='fp3-138');
assert.match(claimLimit.question,/保険給付請求権.*保険料請求権/,'two different claims compared');
assert.equal(claimLimit.choices[claimLimit.answer],'保険給付：3年間／保険料：1年間','Insurance Act Article 95(1),(2) statutory periods');
assert.match(claimLimit.explanation,/95条1項.*3年間.*2項.*1年間/s,'both statutory paragraphs explained');
assert.equal(claimLimit.sourceUrl,'https://laws.e-gov.go.jp/law/420AC0000000056','official legal text');
const retireCalc=questions.find(q=>q.id==='fp3-158');
const serviceYears=Number(retireCalc.question.match(/勤続([0-9]+)年/)[1]);
const standardDeduction=serviceYears<=20?Math.max(80,40*serviceYears):800+70*(serviceYears-20);
assert.equal(standardDeduction,1010,'independently check 23-year case');
assert.equal(retireCalc.choices[retireCalc.answer],standardDeduction.toLocaleString('en-US')+'万円','retirement deduction calculated from question');
assert.equal(retireCalc.choices[0],'800万円','20-year-only distractor');
assert.equal(retireCalc.choices[1],(40*serviceYears).toLocaleString('en-US')+'万円','wrong 40-man-yen-only distractor');
assert.equal(retireCalc.taxYear,2026,'specified tax year');
assert.equal(retireCalc.sourceUrl,'https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1420.htm','NTA formula');
// Prevent two numeric-only duplicates: recover invested principal vs future savings
// and limit ordinary adoptees for estate-tax deduction when biological children exist.
const qRecovery=questions.find(q=>q.id==='fp3-092');
const qAdoption=questions.find(q=>q.id==='fp3-179');
for(const [q,id,key] of [[qRecovery,'fp3-092',0],[qAdoption,'fp3-179',1]]){
 assert.ok(q&&q.level==='3'&&q.format==='three_choice','FP3 new scenario '+id);
 assert.equal(q.answer,key,'stable scoring position '+id);
 assert.equal(q.choices.length,3,'three distinct options '+id);
 assert.equal(new Set(q.choices).size,3,'no duplicate distractors '+id);
 assert.equal(q.choiceExplanations.length,3,'choice-specific reasoning '+id);
 assert.equal(view.lookup(q),null,'unnecessary numeric table removed '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'short independent question '+id);
 assert.ok(q.question.length<160,'exam style concision '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','fixed legal baseline '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','limited source audit timestamp '+id);
 assert.ok(q.choiceExplanations.every(t=>t.length>25),'each distractor explained '+id);
}
assert.equal(qRecovery.choices[qRecovery.answer],'資本回収係数');
assert.match(qRecovery.question,/元本600万円.*毎年の受取額/,'capital recovery direction');
const annualCapitalRecovery=0.03/(1-Math.pow(1.03,-6));
assert.ok(Math.abs(annualCapitalRecovery-0.1846)<0.0001,'six-year three-percent recovery factor');
assert.match(qRecovery.explanation,/年金現価係数.*年金終価係数/s,'differentiate annuity factors');
const adopted=qAdoption.question.match(/実子([0-9]+)人と普通養子([0-9]+)人/);
assert.ok(adopted,'biological and ordinary adopted children specified');
const countedChildren=Number(adopted[1])+Math.min(Number(adopted[2]),1);
assert.equal(qAdoption.choices[qAdoption.answer],(3000+600*countedChildren).toLocaleString('en-US')+'万円','2026 estate-tax deduction counts one ordinary adoptee');
assert.match(qAdoption.explanation,/普通養子.*1人.*4,200万円/s,'adoption exception clear');
// Exam application: compare the width-based and designated FAR ceilings; qualifying
// corner-site bonus is a percentage-point increase, not a multiplier of the site area.
const qFloor=questions.find(q=>q.id==='fp3-054');
const qCorner=questions.find(q=>q.id==='fp3-166');
for(const [q,id,key] of [[qFloor,'fp3-054',1],[qCorner,'fp3-166',2]]){
 assert.ok(q&&q.level==='3'&&q.format==='three_choice','building rule item '+id);
 assert.equal(q.answer,key,'unchanged scoring index '+id);
 assert.equal(q.choices.length,3,'three genuine options '+id);
 assert.equal(q.choiceExplanations.length,3,'rationales for all options '+id);
 assert.equal(view.lookup(q),null,'no stale basic-ratio source table '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'standalone exam stem '+id);
 assert.ok(q.question.length<150,'exam stem concise '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','law reference date '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','scoped review date '+id);
 assert.ok(q.sourceUrl.startsWith('https://'),'public authority '+id);
 assert.ok(q.choiceExplanations.every(x=>x.length>=30),'why each choice is right or wrong '+id);
}
const roadM=Number(qFloor.question.match(/幅員は([0-9]+)m/)[1]);
const coefficient=Number(qFloor.question.match(/係数は([0-9.]+)/)[1]);
const designated=Number(qFloor.question.match(/指定容積率は([0-9]+)％/)[1]);
const legalFar=Math.min(designated,roadM*coefficient*100);
assert.equal(qFloor.choices[qFloor.answer],legalFar+'％','verify stricter road-width restriction');
const siteArea=Number(qCorner.question.match(/敷地面積([0-9]+)㎡/)[1]);
const buildingRate=Number(qCorner.question.match(/指定建ぺい率([0-9]+)％/)[1]);
const cornerRate=buildingRate+10;
assert.equal(qCorner.choices[qCorner.answer],siteArea*cornerRate/100+'㎡','verify designated corner-site bonus');
assert.match(qFloor.explanation,/160％/,'explain width restriction');
assert.match(qCorner.explanation,/10パーセントポイント/,'distinguish plus 10 points');
// Related taxation exercises now assess different stages of liability, while property
// yield uses the conventional net-operating-income/total-acquisition-cost calculation.
const mathBatch14={'fp3-022':[1,'240万円'],'fp3-050':[0,'4万円'],'fp3-113':[2,'4％']};
for(const [id,[answer,correctChoice]] of Object.entries(mathBatch14)){
 const q=questions.find(q=>q.id===id);
 assert.ok(q && q.format==='three_choice' && q.level==='3','quality calculation '+id);
 assert.equal(q.answer,answer,'answer key preserved '+id);
 assert.equal(q.choices[answer],correctChoice,'correct independently calculated value '+id);
 assert.equal(q.choices.length,3,'FP3 multiple-choice 3 options '+id);
 assert.equal(q.choiceExplanations.length,3,'distractor explanation coverage '+id);
 assert.equal(view.lookup(q),null,'old overlong source table absent '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'self-contained stem '+id);
 assert.ok(q.question.length<145,'concise exam prompt '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','law baseline '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','current source check date '+id);
 assert.ok(q.choiceExplanations.every(x=>x.length>=28),'meaningful distractors '+id);
}
assert.match(questions.find(q=>q.id==='fp3-022').explanation,/所得控除120万円.*税額控除10万円/s,'income versus tax credit');
assert.match(questions.find(q=>q.id==='fp3-050').explanation,/17万円.*10万円.*3万円.*4万円/s,'tax-credit and withholding ordering');
assert.match(questions.find(q=>q.id==='fp3-113').explanation,/168万円.*4,200万円.*4％/s,'net annual income over total acquisition expense');
// New exam-style three-choice items must require rule application, not data copied from a table.
const revisedThreeChoices={'fp3-150':2,'fp3-170':1,'fp3-180':2};
for(const [id,key] of Object.entries(revisedThreeChoices)){
 const q=questions.find(x=>x.id===id);
 assert.ok(q && q.format==='three_choice' && q.level==='3','three-choice item exists '+id);
 assert.equal(q.answer,key,'scoring key unchanged '+id);
 assert.equal(q.choices.length,3,'three options '+id);
 assert.equal(q.choiceExplanations.length,3,'choice explanations '+id);
 assert.equal(view.lookup(q),null,'no stale answer-indicating table '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'self-contained exam-style stem '+id);
 assert.ok(q.question.length<170,'concise exam stem '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','law baseline '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','source reviewed '+id);
 assert.ok(q.sourceUrl.startsWith('https://'),'official reference '+id);
 assert.ok(q.choiceExplanations.every(x=>x.length>=35),'specific rationale for all choices '+id);
}
const qNewNisa=questions.find(q=>q.id==='fp3-150');
assert.match(qNewNisa.choices[qNewNisa.answer],/20年間.*無期限/,'old and new NISA contrasted');
const qFixedTax=questions.find(q=>q.id==='fp3-170');
assert.equal(qFixedTax.choices[qFixedTax.answer],'売主Bさん','January 1 registered seller is liable');
const qBareTitle=questions.find(q=>q.id==='fp3-180');
assert.equal(qBareTitle.choices[qBareTitle.answer],'底地','landowner side is bare title');
const batch10Answers={'fp3-057':0,'fp3-123':1,'fp3-153':0};
for(const [id,answer] of Object.entries(batch10Answers)){
 const q=questions.find(item=>item.id===id);
 assert.ok(q && q.level==='3' && q.format==='true_false','batch10 question exists '+id);
 assert.equal(q.answer,answer,'batch10 answer key '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','batch10 legal baseline '+id);
 assert.equal(q.choices.length,2,'batch10 true-false contract '+id);
 assert.equal(view.lookup(q),null,'no obsolete source table '+id);
 assert.equal(q.question.split(String.fromCharCode(10)).length,1,'self-contained stem '+id);
 assert.ok(q.question.length<180&&!/[〈〉]/.test(q.question),'concise and independent '+id);
 assert.ok(q.choiceExplanations.every(t=>typeof t==='string'&&t.length>=15),'specific wrong-answer reasons '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','source scoped check date '+id);
 assert.ok(q.sourceUrl.startsWith('https://'),'credible reference URL '+id);
}
const batch9Answers={'fp3-161':0,'fp3-163':0,'fp3-171':0,'fp3-174':1};
for(const [id,answer] of Object.entries(batch9Answers)){
 const q=questions.find(item=>item.id===id);
 assert.ok(q && q.level==='3' && q.format==='true_false','batch9 question exists '+id);
 assert.equal(q.answer,answer,'batch9 answer key '+id);
 assert.equal(q.lawReferenceDate,'2026-04-01','batch9 statutory baseline '+id);
 assert.equal(q.choices.length,2,'batch9 true-false contract '+id);
 assert.equal(view.lookup(q),null,'no obsolete source tables '+id);
 assert.ok(q.question.split(String.fromCharCode(10)).length===1 && !/[〈〉]/.test(q.question) && q.question.length<165,'short independent exam stem '+id);
 assert.ok(q.choiceExplanations.every(x=>typeof x==='string'&&x.length>=15),'reason for each answer '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','batch9 scoped review date '+id);
 assert.ok(q.sourceUrl.startsWith('https://'),'batch9 official source '+id);
}

const convertedIds=['fp3-011','fp3-019','fp3-020','fp3-038','fp3-047','fp3-052','fp3-085','fp3-088','fp3-165','fp3-007','fp3-024','fp3-032','fp3-051','fp3-062','fp3-082','fp3-017','fp3-031','fp3-036','fp3-063','fp3-065','fp3-066','fp3-067','fp3-071','fp3-072','fp3-074','fp3-124','fp3-135','fp3-141','fp3-142','fp3-143','fp3-144','fp3-042','fp3-061','fp3-075','fp3-083','fp3-121','fp3-122','fp3-131','fp3-132','fp3-133','fp3-151','fp3-152','fp3-154','fp3-162','fp3-164','fp3-172','fp3-037','fp3-069','fp3-070','fp3-068','fp3-134'];
const originalAnswers={'fp3-011':1,'fp3-019':1,'fp3-020':0,'fp3-038':1,'fp3-047':0,'fp3-052':1,'fp3-085':0,'fp3-088':0,'fp3-165':0,'fp3-007':0,'fp3-024':0,'fp3-032':0,'fp3-051':1,'fp3-062':0,'fp3-082':0,'fp3-017':0,'fp3-031':0,'fp3-036':1,'fp3-063':1,'fp3-065':1,'fp3-066':0,'fp3-067':1,'fp3-071':0,'fp3-072':1,'fp3-074':1,'fp3-124':0,'fp3-135':0,'fp3-141':1,'fp3-142':0,'fp3-143':1,'fp3-144':1,'fp3-042':0,'fp3-061':0,'fp3-075':0,'fp3-083':0,'fp3-121':1,'fp3-122':1,'fp3-131':0,'fp3-132':0,'fp3-133':0,'fp3-151':0,'fp3-152':1,'fp3-154':0,'fp3-162':0,'fp3-164':1,'fp3-172':1,'fp3-037':0,'fp3-069':1,'fp3-070':1,'fp3-068':0,'fp3-134':0};
for(const id of convertedIds){
 const q=questions.find(item=>item.id===id);
 assert.ok(q,'missing reauthored exam question '+id);
 assert.equal(view.lookup(q),null,'simple ○× must not force a numerical table '+id);
 assert.ok(q.question.length<155,'exam proposition too long '+id);
 assert.equal(q.answer,originalAnswers[id],'correct answer unexpectedly changed '+id);
 assert.ok(q.choiceExplanations.every(s=>typeof s==='string'&&s.length>=15),'choice reasoning missing '+id);
}
const conceptIds=['fp3-011','fp3-019','fp3-020','fp3-038','fp3-047','fp3-052','fp3-085','fp3-088','fp3-165'];
for(const id of conceptIds){
 const q=questions.find(x=>x.id===id);
 assert.ok(q,'missing concept rewrite '+id);
 assert.ok(!q.question.includes(String.fromCharCode(10)),'one self-contained proposition '+id);
 assert.ok(!/資料の|〈|下記の表/.test(q.question),'no answer-revealing data in stem '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','primary source review date '+id);
 assert.ok(q.sourceUrl.startsWith('https://'),'official reference '+id);
 assert.ok(q.explanation.length>=65,'concept explanation must identify the governing rule '+id);
 assert.equal(q.choices.length,2,'3級 true/false choices must remain two '+id);
}

for(const id of ['fp3-037','fp3-069','fp3-070']){
 const q=questions.find(x=>x.id===id);
 assert.equal(q.question.split('\n').length,1,'exam question does not need the old answer-bearing table '+id);
 assert.ok(!/資料|提示額/.test(q.question),'question should stand on knowledge, not the source table '+id);
 assert.ok(q.explanation.length>=65,'answer explanation must justify the insurance rule '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','official source checked for reauthored question '+id);
}
const insuranceChoiceKey={'fp3-013':0,'fp3-014':0,'fp3-097':2,'fp3-099':2,'fp3-136':0};
for(const [id,answer] of Object.entries(insuranceChoiceKey)){
 const q=questions.find(item=>item.id===id);
 assert.ok(q,'missing insurance choice '+id);
 assert.equal(q.format,'three_choice');
 assert.equal(q.choices.length,3);
 assert.equal(q.answer,answer);
 assert.equal(view.lookup(q),null,'no stale answer table '+id);
 assert.ok(q.question.length<155&&!/資料の|〈/.test(q.question));
 assert.equal(q.choiceExplanations.length,3);
 assert.equal(q.sourceCheckedDate,'2026-10-25');
}
const inheritanceKeys={'fp3-027':0,'fp3-086':1,'fp3-087':0,'fp3-089':1,'fp3-090':1};
for(const [id,answer] of Object.entries(inheritanceKeys)){
 const q=questions.find(x=>x.id===id);
 assert.ok(q&&q.level==='3'&&q.format==='true_false','inheritance format '+id);
 assert.equal(q.answer,answer,'key unchanged '+id);
 assert.equal(view.lookup(q),null,'superseded source table must stay hidden '+id);
 assert.ok(q.question.length<=115&&!q.question.includes('資料'),'authentic concise text '+id);
 assert.ok(q.explanation.length>=50&&q.choiceExplanations.length===2,'reasoned answer '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','primary source checked '+id);
}
// Six examples that previously displayed an arithmetic result now require
// knowledge of the correct definitions, not copying the answer from a table.
for(const id of ['fp3-007','fp3-024','fp3-032','fp3-051','fp3-062','fp3-082']){
 const q=questions.find(item=>item.id===id);
 assert.ok(q.question.length<=155,'short independent statement '+id);
 assert.equal(view.lookup(q),null,'no old answer-bearing numeric table '+id);
 assert.ok(!/[\n〈〉]/.test(q.question),'no structured numeric prompt '+id);
 assert.ok(q.explanation.length>=75,'must teach conceptual reasoning '+id);
 assert.equal(q.sourceCheckedDate,'2026-10-25','source check date '+id);
 assert.equal(q.choiceExplanations.length,2,'reasoning for each response '+id);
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
assert.ok(!view.examStem(instructions,instructions.question).includes('正しければ〇'),
 'do not repeat instructions inside individual true/false items');
assert.equal(bond.answer,1,'original scoring is unchanged');
console.log('PASS academic exam style: '+tables+' structured items, '+cleaned+' concise displays; critical premises preserved');
