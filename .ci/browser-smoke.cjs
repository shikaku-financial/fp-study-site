'use strict';
// RC1 browser smoke: real Chromium/WebKit DOM, touch/mobile viewport. Not iPhone Safari hardware.
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const BASE = process.env.FP_LAB_TEST_URL || 'http://127.0.0.1:8765/fp.html';
async function main(){
  const engineName = process.env.FP_LAB_BROWSER || 'chromium';
  assert.ok(['chromium','webkit'].includes(engineName),'unknown browser engine');
  const engine = engineName==='webkit'?webkit:chromium;
  const browser = await engine.launch({headless:true,...(engineName==='chromium'?{args:['--no-sandbox']}: {})});
  const ctx = await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,locale:'ja-JP'});
  const page = await ctx.newPage();
  const jsErrors = [];
  page.on('pageerror', error => jsErrors.push(error.message));
  page.on('dialog', dialog => { dialog.accept().catch(e => jsErrors.push('dialog: '+e.message)); });
  const visible = async selector => assert.equal(await page.locator(selector).isVisible(),true,selector+' is not visible');
  async function step(name,run){
    await run(); console.log('PASS browser: '+name);
  }
  try{
    await page.goto(BASE,{waitUntil:'load',timeout:45000});
    await step('mobile home and 60-question exam available',async()=>{
      await visible('#home');
      assert.equal(await page.locator('script[src*="practical-questions.js"]').count(),0,'academic entry should not load practical questions');
      assert.equal(await page.locator('script[src*="practical.js"]').count(),0,'academic entry should not load practical controller');
      await page.locator('#startFull').waitFor({state:'visible'});
      assert.equal(await page.locator('#startFull').isEnabled(),true,'FP3 60-question exam should be available');
      assert.match(await page.locator('#count').innerText(),/180問/);
    });
    await step('academic tables and family diagrams render before the practical bundle',async()=>{
      const visibleAssets=await page.evaluate(()=>({
        parser:typeof window.__fpAcademicMaterialView?.lookup,
        practicalLoaded:!!document.querySelector('script[src*="practical-materials.js"]'),
        authored:QUESTIONS.filter(q=>window.__fpAcademicMaterialView.lookup(q)).length
      }));
      assert.deepEqual(visibleAssets,{parser:'function',practicalLoaded:false,authored:235},
        'all authored academic materials must work without loading the large practical library');
      for(const width of [320,390]){
        await page.setViewportSize({width,height:780});
        const info=await page.evaluate(()=>{
          const article=document.createElement('article');
          article.className='card';article.id='academic-mobile-fixture';
          const content=document.createElement('div');content.className='question-text';
          article.append(content);document.querySelector('main').append(article);
          const q=QUESTIONS.find(item=>item.id==='fp3-003');
          window.__fpAcademicMaterialView.render(content,q);
          const table=article.querySelector('table');
          const wrap=table.closest('.material-table-wrap');
          const cells=[...table.tBodies[0].rows].map(row=>[...row.cells].map(c=>c.textContent.trim()));
          const res={
            headings:[...table.tHead.rows[0].cells].map(c=>c.textContent.trim()),
            cells,title:table.caption.textContent.trim(),
            tableWidth:table.getBoundingClientRect().width,available:wrap.clientWidth,
            horizontalScroll:wrap.scrollWidth,viewport:innerWidth,
            bodyWidth:document.documentElement.scrollWidth
          };
          article.remove();return res;
        });
        assert.deepEqual(info.headings,['項目','内容'],'bond direct-yield table headings');
        assert.equal(info.cells.length,3,'three bond direct-yield rows');
        assert.equal(info.cells[0][1],'90円','bond purchase price');
        assert.equal(info.cells[1][1],'1.8％','bond coupon percentage');
        assert.ok(info.tableWidth<=info.available+2 && info.horizontalScroll<=info.available+2 &&
          info.bodyWidth<=width+2,'bond yield table fits screen '+width+': '+JSON.stringify(info));
      }
      const family=await page.evaluate(()=>{
        const box=document.createElement('div'),q=QUESTIONS.find(item=>item.id==='fp3-006');
        window.__fpAcademicMaterialView.render(box,q);
        return {image:box.querySelector('.material-diagram-image')?.getAttribute('alt'),
          notes:box.querySelector('.academic-material-notes')?.textContent};
      });
      assert.match(family.image,/配偶者はB/,'family relationship visual accessible');
      assert.match(family.notes,/相続放棄/,'family notes present');
      await page.setViewportSize({width:390,height:844});
    });
    await step('all FP academic numeric cells stay inside narrow phone tables',async()=>{
      for(const width of [320,390,430]){
        await page.setViewportSize({width,height:780});
        const report=await page.evaluate(()=>{
          const qlist=QUESTIONS.filter(q=>window.__fpAcademicMaterialView.lookup(q));
          const staging=document.createElement('section');
          staging.className='card question-text';
          staging.style.margin='0';
          document.querySelector('main').append(staging);
          const errors=[];let count=0,stacked=0,three=0,checkedCells=0;
          try{
            for(const q of qlist){
              window.__fpAcademicMaterialView.render(staging,q);
              const table=staging.querySelector('table.academic-mobile-table');
              if(!table)continue;count++;
              const wrap=table.closest('.material-table-wrap');
              const columns=table.tHead.rows[0].cells.length;
              const isStacked=table.classList.contains('academic-mobile-stacked');
              if(isStacked)stacked++;
              if(columns===3){three++;if(!isStacked)errors.push(q.id+' 3-column not stacked');}
              const rect=table.getBoundingClientRect();
              if(table.scrollWidth>table.clientWidth+2 ||
                wrap.scrollWidth>wrap.clientWidth+2 ||
                rect.right>innerWidth+2)errors.push(q.id+' table overflow '+JSON.stringify({
                  cols:columns,stacked:isStacked,table:table.scrollWidth,client:table.clientWidth,
                  wrap:wrap.scrollWidth,available:wrap.clientWidth,right:rect.right}));
              for(const cell of table.querySelectorAll('tbody :is(th,td)')){
                checkedCells++;
                const b=cell.getBoundingClientRect();
                if(cell.scrollWidth>cell.clientWidth+2 ||
                   b.right>innerWidth+2)errors.push(q.id+' cell overflow '+JSON.stringify({
                     label:cell.dataset.colLabel,value:cell.textContent.slice(0,36),
                     scroll:cell.scrollWidth,client:cell.clientWidth,right:b.right}));
              }
            }
          }finally{staging.remove();}
          return {count,stacked,three,checkedCells,viewport:innerWidth,errors:errors.slice(0,16)};
        });
        assert.equal(report.count,233,'233 structured source tables expected (two family-only diagrams)');
        assert.equal(report.three,5,'all five academic three-column tables audited');
        assert.ok(report.checkedCells>1800,'every academic table cell measured');
        assert.deepEqual(report.errors,[],'numeric value overflow at '+width+': '+JSON.stringify(report));
        console.log('PASS academic numeric-fit '+width+'px: '+report.count+
          ' source tables, '+report.checkedCells+' cells, '+report.stacked+' stacked layouts');
      }
      await page.setViewportSize({width:390,height:844});
    });
    await step('practical bundle retries after an interrupted intermediate script',async()=>{
      const retryPage=await ctx.newPage();
      try {
        let materialRequests=0;
        await retryPage.route('**/practical-materials.js*',route=>{
          materialRequests++;
          return materialRequests===1?route.abort('failed'):route.continue();
        });
        await retryPage.goto(BASE,{waitUntil:'load',timeout:45000});
        await retryPage.locator('#openPractical').click();
        await retryPage.waitForFunction(()=>document.getElementById('practicalLoadStatus').textContent.includes('読み込めませんでした'));
        assert.equal(await retryPage.locator('script[src*="practical-questions.js"]').count(),1,'successful question script retained after failure');
        assert.equal(await retryPage.locator('#openPractical').isEnabled(),true,'retry stays available');
        await retryPage.locator('#openPractical').click();
        await retryPage.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
        assert.equal(materialRequests,2,'interrupted material script requested only once more');
        assert.equal(await retryPage.locator('script[src*="practical-questions.js"]').count(),1,'do not re-run global question declarations');
        assert.equal(await retryPage.locator('script[src*="practical-materials.js"]').count(),1,'failed script is replaced by successful retry');
        assert.equal(await retryPage.locator('script[src*="practical.js"]').count(),1,'controller initialized exactly once');
        assert.equal(await retryPage.locator('#practicalLoadStatus').textContent(),'','error message cleared on success');
        assert.equal(await retryPage.locator('#openPractical').isEnabled(),true);
        assert.ok(await retryPage.locator('#prTracks .pr-track').count()>0,'practical tracks work after retry');
      } finally { await retryPage.close(); }
    });
    await step('FP level comparison table scrolls within mobile viewport',async()=>{
      const article=await ctx.newPage();
      try{
        await article.setViewportSize({width:320,height:780});
        await article.goto(new URL('fp-level-comparison.html',BASE).href,{waitUntil:'load',timeout:45000});
        assert.equal(await article.locator('h1').count(),1,'comparison must have one heading');
        const metrics=await article.locator('.comparison-table-scroll').evaluate(el=>({
          scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,
          focusable:el.tabIndex===0,
          tableRows:el.querySelectorAll('tbody tr').length,
          documentOverflow:document.documentElement.scrollWidth>window.innerWidth+2
        }));
        assert.ok(metrics.focusable&&metrics.tableRows>=4,'comparison table accessible: '+JSON.stringify(metrics));
        assert.ok(metrics.scrollWidth>metrics.clientWidth+5,'comparison table should scroll horizontally: '+JSON.stringify(metrics));
        assert.ok(!metrics.documentOverflow,'mobile page itself must not overflow: '+JSON.stringify(metrics));
        for(const grade of ['fp2-study.html','fp3-study.html']){
          await article.goto(new URL(grade,BASE).href,{waitUntil:'load',timeout:45000});
          assert.ok(await article.locator('a[href="fp-level-comparison.html"]').count()>=1,grade+' comparison link missing');
        }
      }finally{await article.close();}
    });
    await step('official exam commentary is accessible on narrow mobile screens',async()=>{
      const article=await ctx.newPage();
      try{
        await article.goto(new URL('fp-official-202605-explanations.html',BASE).href,{waitUntil:'load',timeout:45000});
        assert.equal(await article.locator('h1').count(),1,'official commentary must have a single h1');
        assert.equal(await article.locator('section[id^="fp3-q"]').count(),20,'official FP3 answer explanations missing');
        assert.equal(await article.locator('section[id^="fp2-q"]').count(),8,'official FP2 answer explanations missing');
        assert.equal(await article.locator('#fp2-q8 ol li').count(),4,'all FP2 option reasons must be visible');
        assert.ok(await article.locator('a[href="https://www.jafp.or.jp/exam/mohan/files/g3_202605_qa.pdf"]').count()>0,'official original link missing');
        for(const width of [320,390]){
          await article.setViewportSize({width,height:780});
          const metrics=await article.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,visible:!!document.getElementById('fp3-q20')?.getClientRects().length}));
          assert.ok(metrics.visible,'article must be rendered at mobile width '+width);
          assert.ok(metrics.scrollWidth<=metrics.width+2,'mobile commentary should not overflow: '+JSON.stringify(metrics));
        }
      }finally{await article.close();}
    });
    await step('FP guide links open the intended grade without starting a quiz',async()=>{
      const article=await ctx.newPage();
      try{
        for(const grade of ['2','3']){
          await article.goto(new URL('fp'+grade+'-study.html',BASE).href,{waitUntil:'load',timeout:45000});
          const entry=article.locator('a.info-cta[href="fp.html?level='+grade+'"]').first();
          assert.equal(await entry.count(),1,'grade-specific entry link missing for FP'+grade);
          await entry.click();
          await article.locator('#level'+grade+'[aria-pressed="true"]').waitFor();
          assert.match(await article.locator('#stats').innerText(),new RegExp('FP'+grade+'級：'));
          assert.equal(await article.locator('#quiz').isVisible(),false,'entry must not auto-start academic quiz');
          await article.reload({waitUntil:'load'});
          assert.equal(await article.locator('#level'+grade).getAttribute('aria-pressed'),'true','grade query must work after reload');
        }
        await article.goto(new URL('fp-level-comparison.html',BASE).href,{waitUntil:'load',timeout:45000});
        for(const grade of ['2','3']) assert.equal(await article.locator('a.info-cta[href="fp.html?level='+grade+'"]').count(),1,'missing comparison entry FP'+grade);
        await article.goto(BASE,{waitUntil:'load'});
        assert.equal(await article.locator('#level3').getAttribute('aria-pressed'),'true','unparameterized home default changed');
      }finally{await article.close();}
    });
    await step('Practical guide enters course selection without starting or overwriting a draft',async()=>{
      const article=await ctx.newPage();
      try{
        await article.goto(new URL('practical-tracks.html',BASE).href,{waitUntil:'load',timeout:45000});
        const rows=article.locator('.comparison-table-scroll tbody tr');
        assert.equal(await rows.count(),4,'practical comparison must explain 4 official formats');
        for(const level of ['2','3']){
          const entry=article.locator('a.info-cta[href="fp.html?view=practical&level='+level+'"]');
          assert.equal(await entry.count(),1,'missing practical entry for FP'+level);
          await entry.click();
          await article.locator('#practicalHome').waitFor({state:'visible',timeout:10000}); // WebKit navigation may resolve before practical.js completes its entry view.
          assert.equal(await article.locator('#prSelectLevel'+level).getAttribute('aria-pressed'),'true','wrong practical grade');
          assert.equal(await article.locator('#practicalExam').isVisible(),false,'must not auto-start practical exam');
          await article.goBack({waitUntil:'load'});
        }
        await article.goto(new URL('fp.html?view=practical&level=2',BASE).href,{waitUntil:'load',timeout:45000});
        await article.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
        assert.equal(await article.locator('#prSelectLevel2').getAttribute('aria-pressed'),'true','grade must persist in URL after fresh load');
        await article.reload({waitUntil:'load'});
        await article.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
        assert.equal(await article.locator('#practicalHome').isVisible(),true,'practical entry must survive reload');
        await article.goto(BASE,{waitUntil:'load'});
        assert.equal(await article.locator('#home').isVisible(),true,'no URL flag should retain regular home');
      }finally{await article.close();}
    });
    await step('FP3 academic answer and feedback',async()=>{
      await page.locator('#shuffle').uncheck();
      await page.locator('#startPractice').click();
      await visible('#quiz');
      // Runtime styles must match the real FLL intro, not only CSS source strings.
      const hub=await ctx.newPage();
      try{
        await hub.goto(new URL('index.html',BASE).href,{waitUntil:'load'});
        const phoneHub=await hub.locator('.hub-lead').evaluate(el=>getComputedStyle(el).fontSize);
        const phoneQuestion=await page.locator('#question').evaluate(el=>getComputedStyle(el).fontSize);
        assert.equal(phoneHub,'15px');
        assert.equal(phoneQuestion,phoneHub,'phone question matches FLL intro');
        await hub.setViewportSize({width:900,height:844});
        await page.setViewportSize({width:900,height:844});
        const wideHub=await hub.locator('.hub-lead').evaluate(el=>getComputedStyle(el).fontSize);
        const wideQuestion=await page.locator('#question').evaluate(el=>getComputedStyle(el).fontSize);
        assert.equal(wideHub,'16px');
        assert.equal(wideQuestion,wideHub,'desktop question matches FLL intro');
      }finally{
        await page.setViewportSize({width:390,height:844});
        await hub.close();
      }
      assert.equal(await page.locator('#choices button').count(),2,'first FP3 question is ○×');
      await page.locator('#choices button').first().click();
      await page.locator('#submit').click();
      await visible('#feedback');
      const explanationStyle=await page.locator('#feedback .fp-explanation').first().evaluate(el=>({
        font:getComputedStyle(el).fontSize,space:getComputedStyle(el).whiteSpace,text:el.textContent
      }));
      assert.equal(explanationStyle.font,'15px','academic explanation matches FLL intro font on phone');
      assert.equal(explanationStyle.space,'pre-line','academic explanation respects sentence breaks');
      assert.match(explanationStyle.text,/。\n/,'multiple explanation sentences are visibly separated');
      await page.locator('#goHomePractice').click();
      await visible('#home');
    });
    await step('FP2 four-option practice',async()=>{
      await page.locator('#level2').click();
      await page.locator('#startPractice').click();
      await visible('#quiz');
      assert.equal(await page.locator('#choices button').count(),4,'first FP2 question is 4-option');
      await page.locator('#choices button').first().click();
      await page.locator('#submit').click();
      await visible('#feedback');
      await page.locator('#goHomePractice').click();
      await visible('#home');
    });
    await step('FP3 full mock save, reload, resume, grade and retry',async()=>{
      await page.locator('#level3').click();
      await page.locator('#startFull').click();
      await visible('#exam');
      assert.equal(await page.locator('#examNav button').count(),60);
      await page.locator('#examChoices button').first().click();
      await page.locator('#examNext').click();
      assert.match(await page.locator('#examProgress').innerText(),/2 \/ 60/);
      await page.locator('#examLeave').click();
      await visible('#home');
      await page.reload({waitUntil:'load'});
      await visible('#resumeExam');
      await page.locator('#resumeExam').click();
      await visible('#exam');
      assert.match(await page.locator('#examProgress').innerText(),/2 \/ 60/);
      await page.locator('#examFinish').click();
      await visible('#examResult');
      assert.match(await page.locator('#examSummary').innerText(),/60問/);
      await page.locator('#examRetry').click();
      await visible('#exam');
      assert.equal(await page.locator('#examNav button').count(),60);
      await page.locator('#examLeave').click();
      await visible('#home');
    });
    await step('FP2 full mock also starts',async()=>{
      await page.locator('#level2').click();
      await page.locator('#startFull').click();
      await visible('#exam');
      assert.equal(await page.locator('#examChoices button').count(),4);
      assert.equal(await page.locator('#examNav button').count(),60);
      await page.locator('#examFinish').click();
      await visible('#examResult');
      await page.locator('#examResultHome').click();
      await visible('#home');
    });
    await step('all eight practical courses render on mobile',async()=>{
      await page.locator('#openPractical').click();
      await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
      assert.equal(await page.locator('script[src*="practical-questions.js"]').count(),1,'exactly one deferred question bundle');
      assert.equal(await page.locator('script[src*="practical.js"]').count(),1,'exactly one deferred controller');
      for(const [level,count] of [['3',3],['2',5]]){
        await page.locator('#prSelectLevel'+level).click();
        assert.equal(await page.locator('#prTracks .pr-track').count(),count,'FP'+level+' course count');
        for(let i=0;i<count;i++){
          const title=await page.locator('#prTracks .pr-track').nth(i).locator('h4').innerText();
          await page.locator('#prTracks .pr-track').nth(i).locator('button.primary').click();
          await visible('#practicalExam');
          assert.ok((await page.locator('#prQuestion').innerText()).trim().length>0,'blank question: '+title);
          assert.equal(await page.locator('#prQuestion').evaluate(el=>getComputedStyle(el).fontSize),'15px','practical question matches FLL intro mobile font');
          assert.ok((await page.locator('#prCaseText').innerText()).trim().length>0,'blank case: '+title);
          assert.match(await page.locator('#prProgress').innerText(),/^1\//);
          await page.locator('#prSaveExit').click();
          await visible('#practicalHome');
        }
      }
    });
    await step('practical draft reopens after reload; result and review work',async()=>{
      await page.reload({waitUntil:'load'});
      await page.locator('#openPractical').click();
      await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
      await visible('#prResume');
      await page.locator('#prResume').click();
      await visible('#practicalExam');
      await page.locator('#prSubmit').click();
      await visible('#practicalResult');
      assert.match(await page.locator('#prSummary').innerText(),/問中/);
      await page.locator('#prAll').click();
      assert.ok(await page.locator('#prReviews details').count()>0,'review list empty');
      const prExplanation=page.locator('#prReviews .fp-explanation').first();
      assert.equal(await prExplanation.evaluate(el=>getComputedStyle(el).fontSize),'15px','practical explanation matches mobile intro font');
      assert.equal(await prExplanation.evaluate(el=>getComputedStyle(el).whiteSpace),'pre-line','practical explanation wraps sentences');
      await page.locator('#prResultHome').click();
      await visible('#practicalHome');
    });
    await step('FP2 JAFP mixed-choice, numeric and multi-numeric inputs persist and grade',async()=>{
      // FP2 Japan FP Association practice: q1=4-part multi_choice, q4=numeric, q5=multi_numeric.
      await visible('#practicalHome');
      await page.locator('#prSelectLevel2').click();
      await page.locator('#prTracks .pr-track').first().locator('button.primary').click();
      await visible('#practicalExam');
      assert.equal(await page.locator('#prMultiNumeric .pr-sub-answer').count(),4,'four answer fields in JAFP2 q1');
      for(const [i,correctIndex] of [1,0,0,1].entries()){
        // The partial answer rerenders the fieldset after each click.
        await page.locator('#prMultiNumeric .pr-sub-answer').nth(i).locator('button').nth(correctIndex).click();
        assert.equal(await page.locator('#prMultiNumeric .pr-sub-answer').nth(i).locator('button').nth(correctIndex).getAttribute('aria-pressed'),'true','q1 choice '+i);
      }
      await page.locator('#prSaveExit').click();
      await visible('#practicalHome');
      await page.reload({waitUntil:'load'});
      await page.locator('#openPractical').click();
      await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
      await page.locator('#prResume').click();
      await visible('#practicalExam');
      assert.match(await page.locator('#prProgress').innerText(),/^1\/40問/);
      for(const [i,correctIndex] of [1,0,0,1].entries()){
        assert.equal(await page.locator('#prMultiNumeric .pr-sub-answer').nth(i).locator('button').nth(correctIndex).getAttribute('aria-pressed'),'true','saved choice '+i);
      }
      for(let i=0;i<3;i++)await page.locator('#prNext').click();
      assert.match(await page.locator('#prProgress').innerText(),/^4\/40問/);
      await visible('#prNumberInput');
      await page.locator('#prNumberInput').fill('12,34');
      assert.equal(await page.locator('#prNumberInput').getAttribute('aria-invalid'),'true','malformed grouped number rejected');
      await page.locator('#prNumberInput').fill('２．１４２');
      assert.equal(await page.locator('#prNumberInput').getAttribute('aria-invalid'),'false','fullwidth decimal accepted');
      await page.locator('#prNext').click();
      assert.match(await page.locator('#prProgress').innerText(),/^5\/40問/);
      assert.equal(await page.locator('#prMultiNumeric .pr-sub-answer input').count(),2);
      await page.locator('#prSubInput0').fill('３８．１');
      await page.locator('#prSubInput1').fill('１．６４');
      assert.equal(await page.locator('#prSubInput0').getAttribute('aria-invalid'),'false');
      assert.equal(await page.locator('#prSubInput1').getAttribute('aria-invalid'),'false');
      await page.locator('#prSaveExit').click();
      await page.reload({waitUntil:'load'});
      await page.locator('#openPractical').click();
      await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
      await page.locator('#prResume').click();
      await visible('#practicalExam');
      assert.match(await page.locator('#prProgress').innerText(),/^5\/40問/);
      assert.equal(await page.locator('#prSubInput0').inputValue(),'３８．１');
      assert.equal(await page.locator('#prSubInput1').inputValue(),'１．６４');
      await page.locator('#prPrev').click();
      assert.equal(await page.locator('#prNumberInput').inputValue(),'２．１４２');
      await page.locator('#prNext').click();
      await page.locator('#prSubmit').click();
      await visible('#practicalResult');
      assert.match(await page.locator('#prSummary').innerText(),/40問中3問正解/);
      assert.equal(await page.locator('#prRetryMistakes').isVisible(),true,'review action visible with incorrect practical answers');
      assert.equal(await page.locator('#prRetryMistakes').isEnabled(),true,'review action enabled for incorrect answers');
      await page.locator('#prAll').click();
      await page.locator('#prReviews details').first().locator('summary').first().click();
      assert.match(await page.locator('#prReviews details').first().innerText(),/正解/);
      await page.locator('#prResultHome').click();
      await visible('#practicalHome');
    });
    await step('FP2 Kinzai kana wordbank supports hiragana and survives reload',async()=>{
      await page.locator('#prSelectLevel2').click();
      // Japan FP Association is first; Kinzai individual consultation is second.
      await page.locator('#prTracks .pr-track').nth(1).locator('button.primary').click();
      await visible('#practicalExam');
      assert.match(await page.locator('#prQuestion').innerText(),/語群/);
      assert.equal(await page.locator('#prMultiNumeric .pr-sub-answer input').count(),3);
      // Word-bank codes: ア=1, エ=4, キ=7.
      for(const [i,val] of ['あ','え','き'].entries()){
        await page.locator('#prSubInput'+i).fill(val);
        assert.equal(await page.locator('#prSubInput'+i).getAttribute('aria-invalid'),'false','kana input '+i);
      }
      await page.locator('#prSaveExit').click();
      await page.reload({waitUntil:'load'});
      await page.locator('#openPractical').click();
      await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
      await page.locator('#prResume').click();
      await visible('#practicalExam');
      for(const [i,val] of ['あ','え','き'].entries())assert.equal(await page.locator('#prSubInput'+i).inputValue(),val);
      await page.locator('#prSubmit').click();
      await visible('#practicalResult');
      assert.match(await page.locator('#prSummary').innerText(),/15問中1問正解/);
      await page.locator('#prResultHome').click();
      await visible('#practicalHome');
    });
    await step('practical finish does not offer an already-graded orphan draft or duplicate history',async()=>{
      await visible('#practicalHome');
      await page.locator('#prSelectLevel3').click();
      await page.locator('#prTracks .pr-track').first().locator('button.primary').click();
      await visible('#practicalExam');
      // Simulate a storage error that occurs only after the final result has been stored.
      await page.evaluate(()=>{
        const original=Storage.prototype.removeItem;
        Storage.prototype.removeItem=function(key){
          if(key==='fp-training-practical-v12-draft')throw new Error('simulated draft cleanup failure');
          return original.call(this,key);
        };
      });
      await page.locator('#prSubmit').click();
      await visible('#practicalResult');
      const before=await page.evaluate(()=>({
        orphan:!!localStorage.getItem('fp-training-practical-v12-draft'),
        results:JSON.parse(localStorage.getItem('fp-training-practical-v12-results')).attempts.length,
      }));
      assert.equal(before.orphan,true,'simulated cleanup failure leaves draft');
      await page.locator('#prResultHome').click();
      await visible('#practicalHome');
      assert.equal(await page.locator('#prResume').isVisible(),false,'completed attempt must not appear as resumable');
      await page.reload({waitUntil:'load'});
      await page.locator('#openPractical').click();
      await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
      assert.equal(await page.locator('#prResume').isVisible(),false,'completed attempt stays hidden after reload');
      await page.locator('#prSelectLevel3').click();
      await page.locator('#prTracks .pr-track').first().locator('button.primary').click();
      await visible('#practicalExam');
      await page.locator('#prSubmit').click();
      await visible('#practicalResult');
      const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('fp-training-practical-v12-results')).attempts);
      assert.equal(after.length,before.results+1,'new attempt creates exactly one more history record');
      assert.notEqual(after[0].id,after[1].id,'attempt IDs remain distinct');
    });
    await step('every practical question renders with matching input controls across all 8 courses',async()=>{
      await page.locator('#prResultHome').click();
      await visible('#practicalHome');
      // Unlike the first-question smoke above, visit all 240 practical questions (including both 15-question Kinzai sets).
      // Check *current* source data against the real rendered screen to catch silently blank/incorrectly wired questions.
      const tracks=await page.evaluate(()=>PRACTICAL_TRACKS.map(t=>({id:t.id,level:t.level})));
      assert.equal(tracks.length,8,'expected eight practical courses');
      let checked=0;
      const signatures=new Set();
      for(const tr of tracks){
        await page.locator('#prSelectLevel'+tr.level).click();
        const inLevel=tracks.filter(t=>t.level===tr.level);
        const trackIndex=inLevel.findIndex(t=>t.id===tr.id);
        assert.ok(trackIndex>=0);
        const cards=page.locator('#prTracks .pr-track');
        assert.equal(await cards.count(),inLevel.length,'course card count for FP'+tr.level);
        const records=await page.evaluate(track=>PRACTICAL_QUESTIONS.filter(q=>q.track===track).map(q=>({
          id:q.id,question:q.question,caseTitle:q.caseTitle,kind:q.kind,
          count:q.kind==='choice'?q.choices.length:(q.subAnswers||[]).length
        })),tr.id);
        const perSet=tr.id.startsWith('kinzai')&&records.length>=30?15:records.length;
        const sets=records.length/perSet;
        assert.equal(Number.isInteger(sets),true,'incomplete practical set '+tr.id);
        for(let set=0;set<sets;set++){
          const button=cards.nth(trackIndex).locator(set===0?'button.primary':'button.pr-second-set');
          await button.click();
          await visible('#practicalExam');
          for(let i=0;i<perSet;i++){
            const q=records[set*perSet+i];
            const questionText=await page.locator('#prQuestion').textContent();
            assert.equal(questionText,String(q.question).replace(/。(?!\s|$)/g,'。\n'),'mismatched render '+q.id);
            const progress=await page.locator('#prProgress').innerText();
            assert.match(progress,new RegExp('^'+(i+1)+'/'+perSet+'問'),'bad progress '+q.id);
            assert.ok((await page.locator('#prCaseText').innerText()).trim().length>0,'blank case material '+q.id);
            assert.ok((await page.locator('#prCaseTitle').innerText()).includes(q.caseTitle),'wrong case title '+q.id);
            if(q.kind==='choice'){
              assert.equal(await page.locator('#prChoices button').count(),q.count,'choice control count '+q.id);
              await visible('#prChoices');
            }else if(q.kind==='numeric'){
              await visible('#prNumberInput');
              assert.equal(await page.locator('#prNumberInput').getAttribute('inputmode'),'decimal','numeric inputmode '+q.id);
            }else{
              await visible('#prMultiNumeric');
              assert.equal(await page.locator('#prMultiNumeric .pr-sub-answer').count(),q.count,'subanswer control count '+q.id);
            }
            assert.ok(!signatures.has(q.id),'practical ID rendered twice: '+q.id);
            signatures.add(q.id);checked++;
            if(i<perSet-1)await page.locator('#prNext').click();
          }
          await page.locator('#prSaveExit').click();
          await visible('#practicalHome');
        }
        console.log('PASS exhaustive practical: '+tr.id+' '+records.length+' questions');
      }
      assert.equal(checked,240,'all practical questions must be rendered exactly once');
      console.log('PASS exhaustive practical: '+checked+' unique question screens checked');
    });
    await step('all 360 academic questions render, grade and persist in real mobile browsers',async()=>{
      // The practical 240-question sweep ran above. Complete RC1 screen/answer coverage for the academic 360.
      await page.locator('#prBackHome').click();
      await visible('#home');
      const seen=new Set();
      for(const level of ['3','2']){
        await page.locator('#level'+level).click();
        await page.locator('#category').selectOption('すべての分野');
        await page.locator('#shuffle').uncheck();
        await page.locator('#practiceCount').selectOption('all');
        const records=await page.evaluate(target=>QUESTIONS.filter(q=>q.level===target).map(q=>({
          id:q.id,category:q.category,choices:q.choices,answer:q.answer,explanation:q.explanation
        })),level);
        assert.equal(records.length,180,'academic level '+level+' must contain 180 questions');
        await page.locator('#startPractice').click();
        await visible('#quiz');
        let wrong=0;
        for(let i=0;i<records.length;i++){
          const q=records[i];
          assert.ok(!seen.has(q.id),'academic question rendered twice: '+q.id);
          seen.add(q.id);
          assert.equal(await page.locator('#qprogress').innerText(),(i+1)+' / 180問','progress '+q.id);
          assert.ok((await page.locator('#qmeta').innerText()).includes(q.category),'wrong category '+q.id);
          assert.ok((await page.locator('#question').innerText()).trim().length>0,'blank academic material '+q.id);
          assert.equal(await page.locator('#choices button').count(),q.choices.length,'wrong choice count '+q.id);
          const choices=await page.locator('#choices button').allTextContents();
          assert.deepEqual(choices,q.choices,'choice text/order mismatch '+q.id);
          const selected=i%7===0?(q.answer+1)%q.choices.length:q.answer;
          if(selected!==q.answer)wrong++;
          await page.locator('#choices button').nth(selected).click();
          await page.locator('#submit').click();
          await visible('#feedback');
          const feedback=await page.locator('#feedback').innerText();
          assert.ok(feedback.replace(/\s/g,'').includes(q.explanation.replace(/\s/g,'')),'missing explanation '+q.id);
          assert.ok(feedback.includes(q.choices[q.answer]),'missing correct answer '+q.id);
          assert.ok(feedback.includes(selected===q.answer?'正解です！':'不正解です'),'incorrect feedback '+q.id);
          await page.locator('#next').click();
        }
        await visible('#finish');
        assert.match(await page.locator('#summary').innerText(),new RegExp('180問中 '+(180-wrong)+'問正解'));
        await page.locator('#finishHome').click();
        await visible('#home');
        const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem('fp-training-v12')||'{}'));
        for(const q of records){
          assert.ok(persisted[q.id],'answer not persisted for '+q.id);
          assert.equal(typeof persisted[q.id].correct,'boolean','answer correctness invalid '+q.id);
        }
        assert.ok((await page.locator('#stats').innerText()).includes('解答済み 180問'),'incomplete stats level '+level);
        console.log('PASS exhaustive academic: FP'+level+' '+records.length+' unique rendered/graded/stored; wrong='+wrong);
      }
      assert.equal(seen.size,360,'all 360 academic questions must render once');
      await page.reload({waitUntil:'load'});
      await visible('#home');
      for(const level of ['3','2']){
        await page.locator('#level'+level).click();
        assert.ok((await page.locator('#stats').innerText()).includes('解答済み 180問'),'academic save not preserved after reload FP'+level);
      }
      console.log('PASS exhaustive academic: 360 unique question screens and saved grade records checked');
    });
    await step('compact 320–430px mobile viewports keep primary actions inside the visible page',async()=>{
      // Small iPhone-class widths are different from the existing 390px sweep.
      // Material tables may scroll INSIDE .material-table-wrap, but the whole page must not scroll sideways.
      async function check(stage,width,selectors){
        const layout=await page.evaluate(()=>({
          innerWidth:window.innerWidth,
          htmlScrollWidth:document.documentElement.scrollWidth,
          bodyScrollWidth:document.body.scrollWidth,
          topOffenders:[...document.querySelectorAll('body *')].filter(el=>{
            const b=el.getBoundingClientRect();
            return b.width>0 && (b.left<-2 || b.right>window.innerWidth+2) &&
              getComputedStyle(el).display!=='none';
          }).slice(0,6).map(el=>({tag:el.tagName,id:el.id,cls:String(el.className).slice(0,80)}))
        }));
        assert.ok(layout.htmlScrollWidth<=layout.innerWidth+2,
          'whole-page horizontal overflow '+stage+' @'+width+': '+JSON.stringify(layout));
        for(const selector of selectors){
          const element=page.locator(selector).first();
          assert.equal(await element.isVisible(),true,'required control hidden '+stage+' '+selector+' @'+width);
          const rect=await element.boundingBox();
          assert.ok(rect && rect.x>=-2 && rect.x+rect.width<=layout.innerWidth+2,
            'control clipped '+stage+' '+selector+' @'+width+': '+JSON.stringify(rect));
        }
      }
      for(const width of [320,360,390,430]){
        await page.setViewportSize({width,height:780});
        await visible('#home');
        await check('academic home',width,['#startPractice','#startFull','#openPractical']);
        await page.locator('#openPractical').click();
        await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
        await check('practical course select',width,['#prSelectLevel2','#prSelectLevel3']);
        await page.locator('#prSelectLevel2').click();
        // After JAFP2 and Kinzai2-personal, Kinzai2-business opens on numeric input.
        await page.locator('#prTracks .pr-track').nth(2).locator('button.primary').click();
        await visible('#practicalExam');
        await check('practical numeric input',width,['#prNumberInput','#prNext','#prSaveExit']);
        await page.locator('#prNumberInput').fill('２，０００');
        assert.equal(await page.locator('#prNumberInput').getAttribute('aria-invalid'),'false',
          'fullwidth grouped number accepted at '+width+'px');
        // If the material itself is wide, verify it is horizontally scrollable in its own wrapper.
        const wrappers=page.locator('#prCaseText .material-table-wrap');
        for(let i=0;i<await wrappers.count();i++){
          const dims=await wrappers.nth(i).evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth,overflow:getComputedStyle(el).overflowX}));
          if(dims.scroll>dims.client+1)assert.equal(dims.overflow,'auto','wide material must scroll inside wrapper @'+width);
        }
        await page.locator('#prSaveExit').click();
        await visible('#practicalHome');
        await page.locator('#prBackHome').click();
        await visible('#home');
        console.log('PASS compact viewport: '+width+'px');
      }
      await page.setViewportSize({width:390,height:844});
    });
    await step('FP2 supplemental conditions are visually distinct and keep four answers',async()=>{
      await visible('#home');
      await page.locator('#openPractical').click();
      await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
      await page.locator('#prSelectLevel2').click();
      await page.locator('#prTracks .pr-track').first().locator('button.primary').click();
      await visible('#practicalExam');
      assert.match(await page.locator('#prProgress').innerText(),/^1\/40問/);
      const prompt=page.locator('#prQuestion');
      const main=prompt.locator('.pr-question-primary');
      const support=prompt.locator('.pr-question-conditions');
      assert.equal(await main.count(),1,'numbered question has a primary instruction');
      assert.equal(await support.count(),1,'numbered condition text has a supporting block');
      const rendered=await prompt.textContent();
      const source=await page.evaluate(()=>PRACTICAL_QUESTIONS.find(q=>q.id==='pr-jafp2-001').question.replace(/。(?!\s|$)/g,'。\n'));
      assert.equal(rendered,source,'visual split must preserve question content and punctuation');
      assert.match(await support.textContent(),/①は同種の代理交渉/);
      assert.match(await support.textContent(),/③は仮定事例/);
      assert.equal(await page.locator('#prMultiNumeric fieldset').count(),4,'all four ○× answer fields must remain');
      assert.equal(await page.locator('#prMultiNumeric fieldset.pr-binary-choice').count(),4,
        'all four yes/no rows use the compact layout without losing fieldsets');
      assert.equal(await page.locator('#prMultiNumeric fieldset.pr-binary-choice > button').count(),8,
        'two answer buttons for each judgment');
      for(const width of [320,390]){
        await page.setViewportSize({width,height:780});
        const styles=await prompt.evaluate(el=>{
          const main=el.querySelector('.pr-question-primary'),support=el.querySelector('.pr-question-conditions');
          return {primary:Number.parseInt(getComputedStyle(main).fontWeight,10),
            supporting:Number.parseInt(getComputedStyle(support).fontWeight,10),
            supportingSize:Number.parseFloat(getComputedStyle(support).fontSize),
            primarySize:Number.parseFloat(getComputedStyle(main).fontSize),
            lineHeight:Number.parseFloat(getComputedStyle(support).lineHeight),
            page:document.documentElement.scrollWidth,viewport:innerWidth};
        });
        assert.ok(styles.primary>=600&&styles.supporting<=400,
          'conditions must be less bold than the question '+width+': '+JSON.stringify(styles));
        assert.ok(styles.supportingSize>=14&&styles.supportingSize<styles.primarySize&&
          styles.page<=styles.viewport+2,'readable supporting block at '+width+': '+JSON.stringify(styles));
        const binary=await page.locator('#prMultiNumeric .pr-binary-choice').first().evaluate(fieldset=>{
          const choices=[...fieldset.querySelectorAll(':scope > button')];
          const cards=choices.map(b=>b.getBoundingClientRect().toJSON());
          const row=fieldset.getBoundingClientRect().toJSON();
          return {cards,row,viewport:innerWidth,page:document.documentElement.scrollWidth};
        });
        assert.ok(binary.cards.length===2 &&
          binary.cards.every(b=>b.height>=44&&b.width>=44&&b.left>=-2&&b.right<=width+2) &&
          Math.abs(binary.cards[0].top-binary.cards[1].top)<2 &&
          binary.row.right<=width+2 && binary.page<=width+2,
          'yes/no controls must remain in one readable mobile row at '+width+': '+JSON.stringify(binary));
      }
      await page.locator('#prSaveExit').click();
      await visible('#practicalHome');
      await page.locator('#prBackHome').click();
      await visible('#home');
      await page.setViewportSize({width:390,height:844});
    });
    await step('FP2 rental income tables keep numeric column while reducing cell wrapping',async()=>{
      await visible('#home');
      await page.locator('#openPractical').click();
      await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
      await page.locator('#prSelectLevel2').click();
      await page.locator('#prTracks .pr-track').first().locator('button.primary').click();
      await visible('#practicalExam');
      for(let i=0;i<10;i++)await page.locator('#prNext').click();
      assert.match(await page.locator('#prProgress').innerText(),/^11\/40問/);
      assert.equal(await page.locator('#prQuestion .pr-question-conditions').count(),0,
        'short unit only should remain in the question and not create an isolated note');
      assert.match(await page.locator('#prQuestion').innerText(),/単位は万円。/,
        'short unit remains readable and unchanged');
      const tables=page.locator('#prCaseText table.material-table-three-compact');
      assert.equal(await tables.count(),2,'two rental income and expense sheets need 3-column fitting');
      const allText=await page.locator('#prCaseText').innerText();
      for(const value of ['360','96','84','18','24','16','62'])
        assert.ok(allText.includes(value),'rental amount absent '+value);
      for(const width of [320,390]){
        await page.setViewportSize({width,height:780});
        for(const table of await tables.all()){
          const geometry=await table.evaluate(el=>{
            const w=el.closest('.material-table-wrap');
            const second=el.tHead.rows[0].cells[1];
            return {total:el.getBoundingClientRect().width,client:w.clientWidth,
              scroll:w.scrollWidth,numberWidth:second.getBoundingClientRect().width,
              nowrap:getComputedStyle(second).whiteSpace,
              page:document.documentElement.scrollWidth,viewport:innerWidth};
          });
          assert.ok(geometry.total<=geometry.client+2&&geometry.scroll<=geometry.client+2 &&
            geometry.numberWidth>=32&&geometry.nowrap==='nowrap'&&geometry.page<=geometry.viewport+2,
            'rental table must show all 3 columns @'+width+': '+JSON.stringify(geometry));
        }
      }
      await page.locator('#prSaveExit').click();
      await visible('#practicalHome');
      await page.locator('#prBackHome').click();
      await visible('#home');
      await page.setViewportSize({width:390,height:844});
    });
    await step('JAFP2 investment distribution values remain readable at 320px and 390px',async()=>{
      // Reported iPhone screenshot: FP2 JAFP practical question 3, "分配時の資料".
      await visible('#home');
      await page.locator('#openPractical').click();
      await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
      await page.locator('#prSelectLevel2').click();
      await page.locator('#prTracks .pr-track').first().locator('button.primary').click();
      await visible('#practicalExam');
      await page.locator('#prNext').click();
      await page.locator('#prNext').click();
      assert.match(await page.locator('#prProgress').innerText(),/^3\/40問/);
      const table=page.locator('#prCaseText table.material-table-distribution');
      const markedCount=await table.count();
      if(markedCount!==1){
        const dom=await page.locator('#prCaseText').evaluate(root=>
          [...root.querySelectorAll('table')].map(t=>({
            caption:t.caption?.textContent?.trim()||'',
            headings:[...t.querySelectorAll('thead th')].map(h=>h.textContent.trim()),
            classes:t.className
          })));
        console.error('Distribution table DOM:',JSON.stringify(dom));
      }
      assert.equal(markedCount,1,'target only the distribution amount table');
      assert.deepEqual(await table.locator('thead th').allTextContents(),['項目','金額・単位']);
      const values=await table.locator('tbody tr td:last-child').allTextContents();
      for(const amount of ['10,500円','500円','10,200円'])
        assert.ok(values.some(v=>v.includes(amount)),'missing amount '+amount);
      const units=await table.locator('tbody .distribution-amount-unit').allTextContents();
      assert.equal(units.length,3,'all three display units must stay visible');
      assert.ok(units.every(unit=>unit.trim()),'display unit must not be blank');
      // The earlier "購入時の資料" table must keep its original layout.
      assert.ok(await page.locator('#prCaseText table.material-table:not(.material-table-distribution)').count()>0);
      for(const width of [320,390]){
        await page.setViewportSize({width,height:780});
        const sizes=await table.evaluate(el=>{
          const header=el.tHead?.rows[0]?.cells;
          const cells=[...el.tBodies[0].rows].map(row=>row.cells[row.cells.length-1]);
          const rect=el.getBoundingClientRect();
          return {
            ratio:header[1].getBoundingClientRect().width/rect.width,
            tableFits:rect.width<=(el.closest('.material-table-wrap')?.clientWidth||window.innerWidth)+2,
            nowrap:cells.every(c=>getComputedStyle(c.querySelector('.distribution-amount-value')).whiteSpace==='nowrap'),
            rightAligned:cells.every(c=>getComputedStyle(c).textAlign==='right'),
            fits:cells.every(c=>c.scrollWidth<=c.clientWidth+2),
            unitsVisible:cells.every(c=>c.querySelector('.distribution-amount-unit')?.getBoundingClientRect().height>0),
            unitsReadable:cells.every(c=>{
              const el=c.querySelector('.distribution-amount-unit');
              const st=getComputedStyle(el);
              return parseFloat(st.fontSize)>=13 && parseInt(st.fontWeight,10)>=600 &&
                st.whiteSpace==='nowrap' && el.scrollWidth<=el.clientWidth+2;
            }),
            wholePageOverflow:document.documentElement.scrollWidth>window.innerWidth+2
          };
        });
        assert.ok(sizes.ratio>=0.44 && sizes.ratio<=0.53,'amount column needs near-half width @'+width+': '+JSON.stringify(sizes));
        assert.ok(sizes.tableFits&&sizes.nowrap&&sizes.rightAligned&&sizes.fits&&sizes.unitsVisible&&sizes.unitsReadable&&!sizes.wholePageOverflow,
          'distribution amount visibility @'+width+': '+JSON.stringify(sizes));
      }
      await page.locator('#prSaveExit').click();
      await visible('#practicalHome');
      await page.locator('#prBackHome').click();
      await visible('#home');
      await page.setViewportSize({width:390,height:844});
    });
    await step('FP2 source tables fit iPhone width and expose every financial value',async()=>{
      await visible('#home');
      await page.locator('#openPractical').click();
      await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
      await page.locator('#prSelectLevel2').click();
      await page.locator('#prTracks .pr-track').first().locator('button.primary').click();
      await visible('#practicalExam');
      for(let i=0;i<4;i++)await page.locator('#prNext').click();
      assert.match(await page.locator('#prProgress').innerText(),/^5\/40問/);
      const shareTable=page.locator('#prCaseText table.material-table-unit-pair');
      assert.equal(await shareTable.count(),1,'three-column share data should become two columns');
      assert.deepEqual(await shareTable.locator('thead th').allTextContents(),['項目','数値・単位']);
      assert.ok((await shareTable.locator('tbody').innerText()).includes('2,860'),'share price hidden');
      assert.ok((await shareTable.locator('tbody').innerText()).includes('円／株'),'per-share unit hidden');
      for(const width of [320,360,390,430]){
        await page.setViewportSize({width,height:780});
        const geometry=await shareTable.evaluate(table=>{
          const wrap=table.closest('.material-table-wrap');
          const cell=table.tBodies[0].rows[0].cells[1];
          return {width:table.getBoundingClientRect().width,available:wrap.clientWidth,
            content:cell.innerText,scroll:wrap.scrollWidth,
            pageScroll:document.documentElement.scrollWidth,viewport:window.innerWidth};
        });
        assert.ok(geometry.width<=geometry.available+2 &&
          geometry.scroll<=geometry.available+2 &&
          geometry.pageScroll<=geometry.viewport+2,
          'share table must fit '+width+'px: '+JSON.stringify(geometry));
      }
      await page.locator('#prNext').click();
      assert.match(await page.locator('#prProgress').innerText(),/^6\/40問/);
      const dividendTable=page.locator('#prCaseText table.material-table-mobile-cards');
      assert.equal(await dividendTable.count(),1,'five-column dividend sheet should become mobile cards');
      assert.equal(await dividendTable.locator('thead th').count(),5,'preserve all original headings');
      const dividendValues=await dividendTable.locator('tbody').innerText();
      for(const amount of ['120,000','18,378','6,000','50,000'])assert.ok(dividendValues.includes(amount),'missing dividend value '+amount);
      for(const width of [320,360,390,430]){
        await page.setViewportSize({width,height:780});
        const mobile=await dividendTable.evaluate(table=>{
          const wrap=table.closest('.material-table-wrap');
          const last=table.tBodies[0].rows[1].cells[4];
          const rect=last.getBoundingClientRect();
          return {display:getComputedStyle(table).display,
            lastColumnLabel:last.dataset.columnLabel,displayedValue:last.textContent.trim(),
            lastCellVisible:rect.width>0&&rect.left>=0&&rect.right<=innerWidth+2,
            tableWidth:table.getBoundingClientRect().width,scroll:wrap.scrollWidth,
            available:wrap.clientWidth,pageScroll:document.documentElement.scrollWidth,viewport:innerWidth};
        });
        assert.ok(mobile.display==='block' && mobile.lastColumnLabel==='元本払戻金' &&
          mobile.displayedValue==='50,000' && mobile.lastCellVisible &&
          mobile.tableWidth<=mobile.available+2 && mobile.scroll<=mobile.available+2 &&
          mobile.pageScroll<=mobile.viewport+2,
          'rightmost dividend value must remain visible @'+width+': '+JSON.stringify(mobile));
        const saleTable=page.locator('#prCaseText table.material-table:not(.material-table-mobile-cards)').first();
        const sale=await saleTable.evaluate(table=>({scroll:table.closest('.material-table-wrap').scrollWidth,
          available:table.closest('.material-table-wrap').clientWidth}));
        assert.ok(sale.scroll<=sale.available+2,'two-column sales table should fit @'+width+': '+JSON.stringify(sale));
      }
      await page.locator('#prSaveExit').click();
      await visible('#practicalHome');
      await page.locator('#prBackHome').click();
      await visible('#home');
      await page.setViewportSize({width:390,height:844});
    });
    await step('FP2 insurance benefit schedules keep values and conditions legible on phones',async()=>{
      await visible('#home');
      await page.locator('#openPractical').click();
      await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
      await page.locator('#prSelectLevel2').click();
      await page.locator('#prTracks .pr-track').first().locator('button.primary').click();
      await visible('#practicalExam');
      for(let i=0;i<12;i++)await page.locator('#prNext').click();
      assert.match(await page.locator('#prProgress').innerText(),/^13\/40問/);
      const schedules=page.locator('#prCaseText table.material-table-benefit-rows');
      assert.equal(await schedules.count(),2,'both coverage A and B should use mobile benefit rows');
      const captions=await schedules.locator('caption').allTextContents();
      assert.ok(captions.some(v=>v.includes('契約A')) && captions.some(v=>v.includes('契約B')),'both coverage titles present');
      const tableA=schedules.nth(0),tableB=schedules.nth(1);
      assert.deepEqual(await tableA.locator('thead th').allTextContents(),['保障','金額','支払対象・開始日']);
      assert.equal(await tableA.locator('tbody tr').count(),4);
      assert.equal(await tableB.locator('tbody tr').count(),2);
      for(const value of ['500万円','1,200万円','日額1万円','日額3,000円','入院5日目から','入院1日目から']){
        const all=(await schedules.allInnerTexts()).join('\n');
        assert.ok(all.includes(value),'coverage or starting date not visible '+value);
      }
      for(const width of [320,390,430]){
        await page.setViewportSize({width,height:780});
        for(const sheet of await schedules.all()){
          const data=await sheet.evaluate(table=>{
            const wrap=table.closest('.material-table-wrap');
            const trs=[...table.tBodies[0].rows];
            const each=trs.map(row=>{
              const name=row.cells[0],amount=row.cells[1],condition=row.cells[2];
              const n=name.getBoundingClientRect(),a=amount.getBoundingClientRect(),d=condition.getBoundingClientRect();
              return {coverage:name.textContent,amount:amount.textContent,
                nowrap:getComputedStyle(amount).whiteSpace,
                nameAndValueTogether:Math.abs(n.top-a.top)<4,
                conditionBeneath:d.top>=Math.max(n.bottom,a.bottom)-2,
                amountVisible:a.width>0&&a.right<=window.innerWidth+2,
                conditionVisible:d.width>0&&d.right<=window.innerWidth+2,
                amountFits:amount.scrollWidth<=amount.clientWidth+2};
            });
            return {layout:getComputedStyle(table).display,table:table.getBoundingClientRect().width,
              available:wrap.clientWidth,scroll:wrap.scrollWidth,
              document:document.documentElement.scrollWidth,viewport:innerWidth,each};
          });
          assert.ok(data.layout==='block'&&data.table<=data.available+2 &&
            data.scroll<=data.available+2&&data.document<=data.viewport+2&&
            data.each.every(row=>row.nowrap==='nowrap'&&row.nameAndValueTogether&&
              row.conditionBeneath&&row.amountVisible&&row.conditionVisible&&row.amountFits),
            'insurance schedules must show amount and eligibility without overflow @'+width+': '+JSON.stringify(data));
        }
      }
      await page.locator('#prSaveExit').click();
      await visible('#practicalHome');
      await page.locator('#prBackHome').click();
      await visible('#home');
      await page.setViewportSize({width:390,height:844});
    });
    await step('FP3 cash-flow matrix presents later years without horizontal scrolling',async()=>{
      await visible('#home');
      await page.locator('#openPractical').click();
      await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
      await page.locator('#prSelectLevel3').click();
      await page.locator('#prTracks .pr-track').first().locator('button.primary').click();
      await visible('#practicalExam');
      await page.locator('#prNext').click();
      const matrix=page.locator('#prCaseText table.material-table-mobile-cards');
      assert.equal(await matrix.count(),1,'cash-flow matrix needs compact mobile layout');
      for(const width of [320,390]){
        await page.setViewportSize({width,height:780});
        const info=await matrix.evaluate(table=>{
          const wrap=table.closest('.material-table-wrap');
          const last=table.tBodies[0].rows[0].cells[4];
          return {lastLabel:last.dataset.columnLabel,lastValue:last.textContent.trim(),
            lastRect:last.getBoundingClientRect().toJSON(),scroll:wrap.scrollWidth,
            available:wrap.clientWidth,body:document.documentElement.scrollWidth,viewport:innerWidth};
        });
        assert.equal(info.lastLabel,'3年後','year three missing on card');
        assert.equal(info.lastValue,'618','year three value altered');
        assert.ok(info.lastRect.width>0 && info.lastRect.right<=width+2 &&
          info.scroll<=info.available+2 && info.body<=info.viewport+2,
          'cash-flow rightmost column hidden @'+width+': '+JSON.stringify(info));
      }
      await page.locator('#prSaveExit').click();
      await visible('#practicalHome');
      await page.locator('#prBackHome').click();
      await visible('#home');
      await page.setViewportSize({width:390,height:844});
    });
    await step('perfect practical result hides review action but keeps full explanations',async()=>{
      // This synthetic history exists only in the isolated browser smoke profile.
      const previous=await page.evaluate(()=>{
        const key='fp-training-practical-v12-results',prior=localStorage.getItem(key);
        const q=PRACTICAL_QUESTIONS.find(item=>item.kind==='choice');
        if(!q)throw Error('No choice-format practical question for result UI smoke');
        const data=prior?JSON.parse(prior):{attempts:[]};
        data.attempts.unshift({id:'test-perfect-practical',track:q.track,mode:'retry',
          questions:[q],answers:[q.answer],correct:1,finishedAt:Date.now()});
        localStorage.setItem(key,JSON.stringify(data));
        return prior;
      });
      await page.reload({waitUntil:'load'});
      await page.locator('#openPractical').click();
      await page.locator('#practicalHome').waitFor({state:'visible',timeout:15000});
      await page.locator('#prHistoryList .pr-history-entry').first().getByRole('button',{name:'答え合わせ'}).click();
      await visible('#practicalResult');
      assert.match(await page.locator('#prSummary').innerText(),/1問中1問正解/);
      assert.equal(await page.locator('#prRetryMistakes').isVisible(),false,
        'perfect practical result must not show a retry action with no mistakes');
      await page.locator('#prAll').click();
      assert.ok(await page.locator('#prReviews details').count()>0,
        'full explanations remain available for a perfect result');
      await page.evaluate(raw=>{
        const key='fp-training-practical-v12-results';
        if(raw===null)localStorage.removeItem(key);
        else localStorage.setItem(key,raw);
      },previous);
      await page.reload({waitUntil:'load'});
      await visible('#home');
    });
    assert.deepEqual(jsErrors,[],'uncaught JS errors');
    console.log('PASS: mobile '+engineName+' RC1 smoke (not Safari hardware)');
  } catch(error){
    try { await page.screenshot({path:'.ci/browser-failure.png',fullPage:true}); } catch {}
    if(jsErrors.length)console.error('JS errors:',jsErrors);
    throw error;
  } finally{
    await browser.close();
  }
}
main().catch(err=>{console.error(err.stack||err);process.exitCode=1;});
