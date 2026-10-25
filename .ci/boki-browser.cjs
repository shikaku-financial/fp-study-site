'use strict';
// Source-level integration test in CI; real desktop browser engines with mobile viewports.
// Does not represent physical iPhone Safari testing.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const D=require('../boki-data.js'),E=require('../boki-extra.js'),C=require('../boki-core.js');
for(const level of ['3','2'])D[level].forms={'2':E[level]};
const BASE=process.env.BOKI_TEST_URL||'http://127.0.0.1:8766/boki.html',KEY='fll-boki-progress';
async function run(engineName){
 const engine=engineName==='webkit'?webkit:chromium;
 const browser=await engine.launch({headless:true,...(engineName==='chromium'?{args:['--no-sandbox']}: {})});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ja-JP'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept().catch(e=>errors.push(e.message)));
 const click=action=>page.locator('button[data-action="'+action+'"]').click();
 const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
 async function choose(level,form){
  await page.locator('button[data-action="level"][data-level="'+level+'"]').click();
  assert.equal(await page.locator('button[data-action="level"][data-level="'+level+'"]').evaluate(el=>el===document.activeElement),true,'level selection retains keyboard focus');
  await page.locator('#boki-form').selectOption(form);
  assert.equal(await page.locator('#boki-form').evaluate(el=>el===document.activeElement),true,'form selection retains keyboard focus');
  assert.equal(await page.locator('#boki-form').inputValue(),form);
 }
 async function assertFits(width){
  await page.setViewportSize({width,height:844});
  const size=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(size.scroll<=size.width+2,engineName+' document overflow '+JSON.stringify(size));
  for(const region of await page.locator('.boki-scroll').all()){
   assert.equal(await region.getAttribute('tabindex'),'0');
   const metrics=await region.evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth,viewport:innerWidth}));
   assert.ok(metrics.client<=metrics.viewport,'table must stay inside viewport');
   const geometry=await region.evaluate(el=>{
    const table=el.querySelector('table');
    const clipped=[...el.querySelectorAll('input,select')].filter(control=>{
      const b=control.getBoundingClientRect();
      return b.width>0 && (b.left<-2 || b.right>innerWidth+2);
    }).map(control=>({field:control.getAttribute('data-field')||control.getAttribute('data-side'),
      label:control.getAttribute('aria-label')}));
    const bodyRows=[...(table?.tBodies?.[0]?.rows||[])];
    const last=bodyRows.at(-1)?.cells[bodyRows.at(-1).cells.length-1];
    return {layout:table?.className,client:el.clientWidth,scroll:el.scrollWidth,
      clipped,rightmost:last?.getBoundingClientRect().toJSON(),
      lastLabel:last?.dataset.colLabel};
   });
   assert.ok(geometry.scroll<=geometry.client+2,engineName+' table must not hide values to the right @'+width+': '+JSON.stringify(geometry));
   assert.deepEqual(geometry.clipped,[],engineName+' Boki answer controls clipped @'+width+': '+JSON.stringify(geometry));
   if(geometry.layout.includes('boki-table-cards')){
    assert.ok(geometry.lastLabel && geometry.rightmost?.width>0 &&
       geometry.rightmost?.right<=width+2,'matrix last column hidden @'+width+': '+JSON.stringify(geometry));
   }
  }
 }
 async function fillItem(item){
  if(item.type==='journal'){
   for(const side of ['debit','credit'])for(let row=0;row<item[side].length;row++){
    const [account,amount]=item[side][row];
    await page.locator('select[data-side="'+side+'"][data-row="'+row+'"]').selectOption(account);
    await page.locator('input[data-side="'+side+'"][data-row="'+row+'"]').fill(String(amount));
   }
  }else for(const f of item.fields){if(f.type==='choice')await page.locator('select[data-field="'+f.id+'"]').selectOption(f.answer);else await page.locator('input[data-field="'+f.id+'"]').fill(String(f.answer));}
 }
 try{
  await page.goto(BASE,{waitUntil:'load'});
  assert.equal(await page.locator('h1').count(),1);
  // A search visitor landing on either guide must reach the selected grade.
  // Separate browser contexts keep all exam/storage assertions independent.
  for(const grade of ['3','2']){
   const guideContext=await browser.newContext({viewport:{width:320,height:780},isMobile:true,hasTouch:true,locale:'ja-JP'});
   try{
    const guidePage=await guideContext.newPage();
    await guidePage.goto(new URL('boki'+grade+'-study.html',BASE).href,{waitUntil:'load'});
    assert.equal(await guidePage.locator('h1').count(),1,'grade guide main heading');
    const width=await guidePage.evaluate(()=>({view:innerWidth,document:document.documentElement.scrollWidth}));
    assert.ok(width.document<=width.view+2,'grade guide must fit mobile viewport '+grade+': '+JSON.stringify(width));
    await guidePage.locator('.info-cta').first().click();
    assert.equal(new URL(guidePage.url()).searchParams.get('level'),grade,'grade query retained');
    assert.equal(await guidePage.locator('button[data-action="level"][data-level="'+grade+'"]').getAttribute('aria-pressed'),'true','grade preselected');
    assert.equal(await guidePage.locator('.boki-kpis strong').first().innerText(),grade==='3'?'60分':'90分','correct grade time displayed');
    assert.equal(await guidePage.evaluate(()=>localStorage.getItem('fll-boki-progress')),null,'opening a grade guide must not create an attempt');
    await guidePage.locator('button[data-action="exam"]').click();
    const stored=await guidePage.evaluate(()=>JSON.parse(localStorage.getItem('fll-boki-progress')));
    assert.equal(String(stored.active.level),grade,'direct grade starts correct exam');
    assert.equal(stored.active.mode,'exam','direct grade opens standard exam, not auto-start from link');
    console.log('PASS '+engineName+': Boki'+grade+' guide -> grade preselection -> exact exam');
   }finally{await guideContext.close();}
  }

  const hub=await context.newPage();
  try{
   await hub.goto(new URL('index.html',BASE).href,{waitUntil:'load'});
   assert.equal(await hub.locator('.hub-lead').evaluate(el=>getComputedStyle(el).fontSize),'15px','hub intro at phone viewport');
   await hub.setViewportSize({width:900,height:844});
   assert.equal(await hub.locator('.hub-lead').evaluate(el=>getComputedStyle(el).fontSize),'16px','hub intro at desktop viewport');
  }finally{await hub.close();}

  assert.equal(await page.locator('#boki-form option').count(),2);
  assert.equal(await page.locator('button[data-action="review"]').count(),0,'review hidden before any mistakes');
  await assertFits(320);await assertFits(390);
  for(const level of ['3','2'])for(const form of ['1','2']){
   await choose(level,form);await click('exam');
   const exam=C.examFor(D,level,form),items=C.allItems(exam);
   const promptStyle=await page.locator('.boki-prompt').evaluate(el=>({
    font:getComputedStyle(el).fontSize,space:getComputedStyle(el).whiteSpace,line:parseFloat(getComputedStyle(el).lineHeight)
   }));
   assert.equal(promptStyle.font,'15px','Boki phone question matches hub font');
   assert.equal(promptStyle.space,'pre-line','sentence newlines remain visible');
   assert.ok(promptStyle.line>=25 && promptStyle.line<=30,'Boki mobile line height remains readable without excess spacing');
   await page.setViewportSize({width:900,height:844});
   assert.equal(await page.locator('.boki-prompt').evaluate(el=>getComputedStyle(el).fontSize),'16px','Boki desktop question matches hub');
   await page.setViewportSize({width:390,height:844});
   await page.evaluate(()=>window.scrollTo(0,0)); // restore exam heading visibility after the responsive resize

   assert.equal((await saved()).active.form,form);
   const firstDeadline=(await saved()).active.deadline;
   const journal=page.locator('.boki-journal-table');
   assert.equal(await journal.count(),1,'first item must be a journal');
   assert.equal(await journal.locator('thead th').count(),4,'keep debit/credit original table semantics');
   const journalLabels=await journal.locator('tbody tr').first().locator('td').evaluateAll(cells=>cells.map(c=>c.dataset.colLabel));
   assert.deepEqual(journalLabels,['借方科目','借方金額（円）','貸方科目','貸方金額（円）']);
   await assertFits(320);await assertFits(390);
   assert.ok(await page.locator('.boki-scroll-hint').isVisible(),'mobile table scroll hint');
   const heading=await page.locator('#boki-heading').boundingBox(),toolbar=await page.locator('.boki-session-top').boundingBox();
   assert.ok(heading.y>=toolbar.y+toolbar.height,'question heading must not be hidden behind sticky toolbar');
   for(let i=0;i<items.length;i++){
    const item=items[i];
    const shown=await page.locator('.boki-prompt').textContent();
    assert.equal(shown,item.prompt.replace(/。(?!\s|$)/g,'。\n'),'Boki rendering must not alter source characters '+item.id);

    assert.equal(await page.locator('.boki-solution').count(),0,'exam must not reveal answers early');
    await fillItem(item);
    if(item.type==='table'){
     const sheets=page.locator('.boki-scroll table');
     for(const sheet of await sheets.all()){
      const info=await sheet.evaluate(t=>({columns:t.tHead?.rows[0]?.cells.length,
        layout:t.className,firstLabel:t.tBodies[0]?.rows[0]?.cells[0]?.dataset.colLabel,
        lastLabel:t.tBodies[0]?.rows[0]?.cells[t.tBodies[0].rows[0].cells.length-1]?.dataset.colLabel}));
      assert.equal(info.layout,info.columns<=2?'boki-table-compact':'boki-table-cards','table layout must match column count '+item.id);
      assert.ok(info.firstLabel&&info.lastLabel,'each table value must expose a column label '+item.id);
     }
     await assertFits(320);await assertFits(390);
     for(const f of item.fields){const field=page.locator((f.type==='choice'?'select':'input')+'[data-field="'+f.id+'"]');assert.equal(await field.inputValue(),String(f.answer));}
    }
    if(i===0){
     await click('flag');assert.equal(await page.locator('#boki-flag').getAttribute('aria-pressed'),'true');
     assert.equal(await page.locator('#boki-flag').evaluate(el=>el===document.activeElement),true,'keyboard focus retained after flag');
    }
    // Resume a populated table from the exact published assets and saved session.
    if(item===items.find(q=>q.type==='table')){
     await click('pause');await page.reload({waitUntil:'load'});await click('resume');
     const state=await saved();assert.equal(state.active.level,level);assert.equal(state.active.form,form);assert.equal(state.active.index,i);assert.equal(state.active.deadline,firstDeadline);
     for(const f of item.fields){const field=page.locator((f.type==='choice'?'select':'input')+'[data-field="'+f.id+'"]');assert.equal(await field.inputValue(),String(f.answer));}
    }
    if(i<items.length-1)await click('next');
   }
   await click('finish');assert.match(await page.locator('.boki-summary').innerText(),/100\s*\/\s*100点/);
   assert.equal(await page.locator('button[data-action="result-review"]').count(),0,'perfect score must not offer empty review');
   const state=await saved();assert.equal(state.active,null);assert.equal(state.history[0].form,form);assert.equal(state.history[0].level,level);
   await page.locator('.boki-result details').first().locator('summary').click();assert.ok(await page.locator('.boki-solution').count()>0);
   const explanation=page.locator('.boki-solution .boki-explanation').first();
   const explanationStyle=await explanation.evaluate(el=>({
    font:getComputedStyle(el).fontSize,space:getComputedStyle(el).whiteSpace,text:el.textContent
   }));
   assert.equal(explanationStyle.font,'15px','Boki explanation matches hub font on phone');
   assert.equal(explanationStyle.space,'pre-line','worked calculation explanation retains breaks');
   assert.equal(explanationStyle.text,items[0].explanation.replace(/。(?!\s|$)/g,'。\n'),'Boki explanation content and numbers unchanged');

   await assertFits(320);await assertFits(390);
   await click('home');assert.equal(await page.locator('button[data-action="review"]').count(),0,'perfect form has no review target');console.log('PASS '+engineName+': level '+level+' form '+form+' all inputs, table resume, deadline, grading and responsive layout');
  }
  // Test same-side account duplication in a real mobile browser, including reload.
   await choose('3','1');await click('practice');
   await page.locator('select[data-side="debit"][data-row="0"]').selectOption('仕入');
   await page.locator('input[data-side="debit"][data-row="0"]').fill('24000');
   await page.locator('select[data-side="debit"][data-row="1"]').selectOption('仕入');
   await page.locator('input[data-side="debit"][data-row="1"]').fill('24000');
   await page.locator('select[data-side="credit"][data-row="0"]').selectOption('買掛金');
   await page.locator('input[data-side="credit"][data-row="0"]').fill('48000');
   await page.locator('#boki-journal-duplicate-warning').waitFor({state:'visible'});
   assert.match(await page.locator('#boki-journal-duplicate-warning').innerText(),/同じ勘定科目が重複/);
   await click('pause');await page.reload({waitUntil:'load'});await click('resume');
   assert.match(await page.locator('#boki-journal-duplicate-warning').innerText(),/重複/,'saved duplicate must warn on resume');
   await click('check');
   assert.match(await page.locator('.result .boki-inline-warning').innerText(),/同じ勘定科目が重複/);
   assert.ok((await page.locator('.result strong').first().innerText()).includes('0 / 3点'),'summed duplicate amounts must score zero');
   await click('pause');await click('discard');
   // Empty attempt and wrong-only retry keep the selected form.
  await choose('3','2');await click('exam');await click('finish');assert.match(await page.locator('.boki-summary').innerText(),/0\s*\/\s*100点/);assert.equal(await page.locator('button[data-action="result-review"]').count(),1,'incorrect result must offer review');await click('result-review');
  assert.equal((await saved()).active.form,'2');assert.equal((await saved()).active.ids.length,18);await click('pause');await click('discard');
  assert.equal(await page.locator('button[data-action="review"]').count(),1,'wrong answers enable review on the selected form');
  // Expired drafts grade once on resume, using the saved answers.
  await choose('2','2');await click('exam');await fillItem(E['2'].sections[0].items[0]);await click('pause');
  await page.evaluate(key=>{const s=JSON.parse(localStorage.getItem(key));s.active.deadline=Date.now()-1;localStorage.setItem(key,JSON.stringify(s));},KEY);
  await page.reload({waitUntil:'load'});await click('resume');assert.match(await page.locator('.boki-summary').innerText(),/4\s*\/\s*100点/);assert.equal((await saved()).active,null);
  await click('home');
  // A second mobile tab's newer saved session must not be overwritten.
  await choose('3','1');await click('practice');
  const otherTab=await context.newPage();await otherTab.goto(BASE,{waitUntil:'load'});
  await otherTab.evaluate(key=>{const s=JSON.parse(localStorage.getItem(key));s.active.flags['b3-j01']=true;localStorage.setItem(key,JSON.stringify(s));},KEY);
  // WebKit may propagate localStorage asynchronously across processes; synchronize before comparing snapshots.
  await page.waitForFunction(key=>{try{return JSON.parse(localStorage.getItem(key))?.active?.flags?.['b3-j01']===true;}catch{return false;}},KEY,{timeout:10000});
  await otherTab.close();const newer=await saved();
  await page.locator('input[data-side="debit"][data-row="0"]').fill('48000');
  assert.deepEqual(await saved(),newer,'stale tab must not overwrite another tab');
  assert.match(await page.locator('#boki-notice').innerText(),/別のタブ/);
  await page.reload({waitUntil:'load'});await click('resume');assert.equal((await saved()).active.flags['b3-j01'],true);
  await click('pause');await click('discard');
  // Exercise a storage quota error without a false "saved" claim.
  await choose('3','1');await click('practice');
  const before=(await saved()).active.answers;
  await page.evaluate(()=>{window.__bokiOriginalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='fll-boki-progress')throw new DOMException('quota','QuotaExceededError');return window.__bokiOriginalSetItem.call(this,k,v);};});
  await page.locator('input[data-side="debit"][data-row="0"]').fill('48000');
  assert.match(await page.locator('#boki-notice').innerText(),/保存に失敗/);
  assert.deepEqual((await saved()).active.answers,before,'failed writes must not modify durable answers');
  await click('pause');
  assert.equal(await page.locator('button[data-action="pause"]').count(),1,'failed save must keep question screen open');
  assert.equal(await page.locator('input[data-side="debit"][data-row="0"]').inputValue(),'48000','unsaved field remains editable after failed save');
  assert.match(await page.locator('#boki-notice').innerText(),/保存に失敗/);
  await page.evaluate(()=>{Storage.prototype.setItem=window.__bokiOriginalSetItem;});
  await click('pause');
  assert.equal(await page.locator('button[data-action="resume"]').count(),1,'successful retry returns to home');
  assert.equal((await saved()).active.answers['b3-j01'].debit[0][1],'48000','retry durably saves answer before leaving');
  await page.reload({waitUntil:'load'});
  await click('resume');
  assert.equal(await page.locator('input[data-side="debit"][data-row="0"]').inputValue(),'48000','saved answer resumes after reload');

  // A storage outage while finalizing must not discard the draft or show an unsaved result.
  const preFinish=await saved();
  await page.evaluate(()=>{window.__bokiOriginalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='fll-boki-progress')throw new DOMException('quota','QuotaExceededError');return window.__bokiOriginalSetItem.call(this,k,v);};});
  await click('finish');
  assert.deepEqual(await saved(),preFinish,'failed final save leaves durable draft unchanged');
  assert.equal(await page.locator('button[data-action="finish"]').count(),1,'failed final save keeps answer screen');
  assert.match(await page.locator('#boki-notice').innerText(),/保存に失敗/);
  await page.evaluate(()=>{Storage.prototype.setItem=window.__bokiOriginalSetItem;});
  await click('finish');
  assert.equal((await saved()).history.length,preFinish.history.length+1,'retry creates one saved result');
  assert.equal((await saved()).active,null);
  assert.equal(await page.locator('.boki-result').count(),1);
  await page.reload({waitUntil:'load'});
  assert.equal((await saved()).history.length,preFinish.history.length+1,'reload preserves one result');
  assert.deepEqual(errors,[],'uncaught browser errors');
  console.log('PASS '+engineName+': strict duplicate warnings, form-isolated review, expired resume and quota failure');
 }finally{await context.close();await browser.close();}
}
(async()=>{for(const name of ['chromium','webkit'])await run(name);})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
