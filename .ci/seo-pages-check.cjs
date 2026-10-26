'use strict';
// Standalone static search-entry checks; no npm dependencies.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const site='https://fll-fp-lab.pages.dev/';
const pages=['fp.html','boki.html','boki3-study.html','boki2-study.html','index.html','guide.html','fp3-study.html','fp3-mock-exam.html','fp2-study.html','fp-level-comparison.html','fp-calculation-guide.html','fp-official-202605-explanations.html','practical-tracks.html','fp2-nonlife-practical.html','about.html','privacy.html','contact.html'];
const urls=new Set();
for(const file of pages){
 const html=fs.readFileSync(path.join(root,file),'utf8');
 const normal=(s)=>s.replace(/\s+/g,' ').trim();
 const title=html.match(/<title>([^<]+)<\/title>/i)?.[1];
 const description=html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1];
 const canonical=html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1];
 const h1s=[...html.matchAll(/<h1(?:\s[^>]*)?>([^<]*)<\/h1>/gi)];
 assert.equal(h1s.length,1,file+' must have one clear h1');
 assert.ok(normal(h1s[0][1]).length>=4,file+' h1 too short');
 assert.ok(title&&normal(title).length>=12,file+' title absent');
 assert.ok(description&&normal(description).length>=35,file+' meta description absent');
 const expected=file==='index.html'?site:site+file.replace(/\.html$/,'');
 assert.equal(canonical,expected,file+' canonical unexpected');
 assert.ok(!urls.has(canonical),'duplicate canonical '+canonical);
 urls.add(canonical);
 for(const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){
   const href=match[1].split('?')[0].split('#')[0];
   if(!href||/^(https?:|mailto:|tel:|data:)/i.test(href))continue;
   assert.ok(!href.startsWith('/'),'absolute local ref should not escape /fp-study-site/: '+file+' '+href);
   assert.ok(fs.existsSync(path.join(root,href)),file+' has broken local link '+href);
 }
}
for(const grade of ['fp2-study.html','fp3-study.html']){
 const html=fs.readFileSync(path.join(root,grade),'utf8');
 assert.ok(html.includes('href="fp-level-comparison.html"'),grade+' must link to the level comparison guide');
}
const usageGuide=fs.readFileSync(path.join(root,'guide.html'),'utf8');
for(const landing of ['fp3-mock-exam.html','fp2-nonlife-practical.html']){
 assert.ok(usageGuide.includes('href="'+landing+'"'),'guide must link to relevant practice landing: '+landing);
}

// Guard direct official-answer references and interpretive article completeness.
const past=fs.readFileSync(path.join(root,'fp-official-202605-explanations.html'),'utf8');
const answerContract={
 fp3:['○','○','×','○','○','×','○','×','○','×','×','×','○','×','○','×','○','○','×','×'],
 fp2:['3','4','4','3','3','4','3','1']
};
for(const [grade,answers] of Object.entries(answerContract)){
 const ids=[...past.matchAll(new RegExp('<section id="'+grade+'-q([0-9]+)"','g'))].map(m=>Number(m[1]));
 assert.deepEqual(ids,Array.from({length:answers.length},(_,i)=>i+1),grade+' past-exam commentary must cover the stated official question numbers');
 assert.ok(past.includes('href="https://www.jafp.or.jp/exam/mohan/files/g'+grade.slice(-1)+'_202605_qa.pdf"'),grade+' official answer PDF missing');
 for(let i=0;i<answers.length;i++){
  const section=past.match(new RegExp('<section id="'+grade+'-q'+(i+1)+'"[\\s\\S]*?<\\/section>'))?.[0];
  assert.ok(section,grade+' missing commentary Q'+(i+1));
  assert.ok(section.includes('公式正答：'+answers[i]),grade+' official correct answer mismatch Q'+(i+1));
  assert.ok(section.includes('<strong>解説：</strong>')&&section.includes('<strong>復習ポイント：</strong>'),grade+' explanation incomplete Q'+(i+1));
  if(grade==='fp2')assert.equal([...section.matchAll(/<li>/g)].length,4,'FP2 all four choice reasons required Q'+(i+1));
 }
}
assert.ok(past.includes('2025年4月1日')&&past.includes('2026年4月1日'),'official and FLL legal reference dates must be distinguished');
assert.ok(past.includes('全文転載せず')&&past.includes('監修が完了したものではありません'),'copyright and review boundaries missing');
for(const page of ['fp.html','index.html','guide.html'])assert.ok(fs.readFileSync(path.join(root,page),'utf8').includes('href="fp-official-202605-explanations.html"'),page+' does not link to article');
for(const grade of ['2','3'])assert.ok(fs.readFileSync(path.join(root,'fp'+grade+'-study.html'),'utf8').includes('href="fp-official-202605-explanations.html#fp'+grade+'"'),'grade '+grade+' direct explanation link missing');
const comparison=fs.readFileSync(path.join(root,'fp-level-comparison.html'),'utf8');
assert.ok(comparison.includes('class="comparison-table-scroll" role="region"')&&comparison.includes('tabindex="0"'),'comparison table must have accessible scroll region');
const styles=fs.readFileSync(path.join(root,'info.css'),'utf8');
assert.ok(styles.includes('.comparison-table-scroll{max-width:100%;overflow-x:auto'),'comparison table must scroll on narrow viewports');
const practicalGuide=fs.readFileSync(path.join(root,'practical-tracks.html'),'utf8');
for(const grade of ['2','3']) assert.ok(practicalGuide.includes('href="fp.html?view=practical&amp;level='+grade+'"'),'practical study entry missing for FP'+grade);
assert.ok(practicalGuide.includes('事例形式5題（15問）')&&practicalGuide.includes('class="comparison-table-scroll" role="region"'),'official practical format comparison missing');
const notFound=fs.readFileSync(path.join(root,'404.html'),'utf8');
assert.match(notFound,/<meta\s+name="robots"\s+content="noindex,follow">/i,'404 page must be noindex');
assert.match(notFound,/<h1>お探しのページが見つかりません<\/h1>/,'404 page missing readable heading');
assert.ok(!/<link\s+rel="canonical"/i.test(notFound),'404 page must not declare a canonical');
for(const route of ['','guide','fp2-study','fp3-study','contact']) {
  assert.ok(notFound.includes('href="'+site+route+'"'),'404 page missing valid recovery link: '+route);
}
const xml=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
const mapped=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);
assert.equal(mapped.length,pages.length,'sitemap must enumerate each public HTML once');
assert.equal(new Set(mapped).size,mapped.length,'duplicate sitemap URL');
assert.deepEqual(new Set(mapped),urls,'sitemap and canonical URLs disagree');
assert.ok(mapped.every(url=>!url.endsWith('.html')),'Cloudflare canonical sitemap URLs must be extensionless');
const robots=fs.readFileSync(path.join(root,'robots.txt'),'utf8');
assert.match(robots,/^User-agent:\s*\*/m,'robots.txt must state user-agent');
assert.ok(robots.includes('Sitemap: '+site+'sitemap.xml'),'robots.txt points to incorrect sitemap URL');
assert.ok(!robots.includes('Disallow: /'),'production crawl disallowed');
for(const file of ['fp3-study.html','fp2-study.html','fp-level-comparison.html','fp-calculation-guide.html','practical-tracks.html']){
  assert.ok(fs.readFileSync(path.join(root,'fp.html'),'utf8').includes('href="'+file+'"'),file+' not discoverable from home');
}
for(const grade of ['2','3']){
 const guide=fs.readFileSync(path.join(root,'fp'+grade+'-study.html'),'utf8');
 assert.ok(guide.includes('class="info-cta" href="fp.html?level='+grade+'"'), 'grade-specific practice link missing for FP'+grade);
 const compare=fs.readFileSync(path.join(root,'fp-level-comparison.html'),'utf8');
 assert.ok(compare.includes('class="info-cta" href="fp.html?level='+grade+'"'), 'comparison must offer FP'+grade+' direct entry');
}
for(const [file,entry] of [['fp3-mock-exam.html','fp.html?level=3'],['fp2-nonlife-practical.html','fp.html?view=practical&amp;level=2']]) {
 const html=fs.readFileSync(path.join(root,file),'utf8');
 assert.ok(html.includes('href="'+entry+'"'),file+' must link to working exam entry');
 assert.ok(html.includes('独自')&&html.includes('非公式'),file+' must identify its unofficial original exercises');
 assert.ok(fs.readFileSync(path.join(root,'fp.html'),'utf8').includes('href="'+file+'"'),file+' must be reachable from homepage');
}
// Grade-specific bookkeeping pages must be discoverable, canonical and actionable.
const bokiLanding=fs.readFileSync(path.join(root,'boki.html'),'utf8');
for(const grade of ['2','3']){
 const file='boki'+grade+'-study.html', guide=fs.readFileSync(path.join(root,file),'utf8');
 assert.ok(bokiLanding.includes('href="'+file+'"'),'Boki landing must link to '+file);
 assert.ok(guide.includes('href="boki.html?level='+grade+'"'),file+' lacks a direct grade entry');
 assert.ok(guide.includes('href="https://www.kentei.ne.jp/33013"'),file+' must cite official exam instructions');
 assert.ok(guide.includes('独自')&&guide.includes('非公式'),file+' should identify unofficial materials');
}
const home=fs.readFileSync(path.join(root,'index.html'),'utf8');
// Direct paths from the FLL home help both mobile learners and crawlers reach the
// grade-specific guides without having to navigate through an app screen.
for(const [file,label] of [
 ['fp3-mock-exam.html','FP3級60問模試の使い方'],
 ['fp2-nonlife-practical.html','FP2級損保実技の学習ガイド'],
 ['boki3-study.html','簿記3級の学び方'],
 ['boki2-study.html','簿記2級の学び方']
]) assert.ok(home.includes('href="'+file+'">'+label+'</a>'),'FLL home direct guide missing: '+file);
const publisher=home.match(/<meta\s+name="google-adsense-account"\s+content="ca-(pub-\d{16})"/i)?.[1];
assert.ok(publisher,'AdSense publisher metadata missing');
const ads=fs.readFileSync(path.join(root,'ads.txt'),'utf8');
assert.equal(ads,'google.com, '+publisher+', DIRECT, f08c47fec0942fa0\n','ads.txt must match verified AdSense publisher ID');

const icons=[['apple-touch-icon.png',180],['favicon-32x32.png',32]];
for(const [filename,expected] of icons){
 const bytes=fs.readFileSync(path.join(root,filename));
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a',filename+' PNG signature');
 assert.equal(bytes.readUInt32BE(16),expected,filename+' width mismatch');
 assert.equal(bytes.readUInt32BE(20),expected,filename+' height mismatch');
}
const iconManifest=JSON.parse(fs.readFileSync(path.join(root,'site.webmanifest'),'utf8'));
assert.equal(iconManifest.short_name,'FPラボ','shortcut title');
assert.equal(iconManifest.display,'browser','must retain browser navigation mode');
for(const [filename] of icons){
 assert.ok(iconManifest.icons.some(icon=>icon.src===filename),'manifest missing '+filename);
}
for(const file of [...pages.filter(p=>!['boki.html','boki2-study.html','boki3-study.html'].includes(p)),'404.html']){
 const html=fs.readFileSync(path.join(root,file),'utf8');
 const head=html.slice(0,html.toLowerCase().indexOf('</head>'));
 const parent=['index.html','about.html','privacy.html','contact.html','404.html'].includes(file);
 for(const [rel,filename] of [['apple-touch-icon','apple-touch-icon.png'],['icon','favicon-32x32.png'],['manifest',parent?'fll.webmanifest':'site.webmanifest']]){
  assert.ok(head.includes('rel="'+rel+'"')&&head.includes('href="'+filename+(filename==='favicon-32x32.png'?'?v=2':'')+'"'),file+' missing '+rel+' head tag');
 }
 assert.ok(head.includes('name="apple-mobile-web-app-title" content="'+(parent?'FLL':'FPラボ')+'"'),file+' missing iOS shortcut title');
}

const ico=fs.readFileSync(path.join(root,'favicon.ico'));
assert.equal(ico.readUInt16LE(0),0,'ICO reserved bytes');
assert.equal(ico.readUInt16LE(2),1,'ICO format identifier');
const icoCount=ico.readUInt16LE(4);
assert.ok(icoCount>=3,'ICO should include several sizes');
const icoSizes=new Set();
for(let i=0;i<icoCount;i++){
 const offset=6+i*16;
 const width=ico[offset]||256;
 const height=ico[offset+1]||256;
 assert.equal(width,height,'ICO images must be square');
 icoSizes.add(width);
 const start=ico.readUInt32LE(offset+12);
 const length=ico.readUInt32LE(offset+8);
 assert.ok(length>0 && start+length<=ico.length,'ICO image bytes in bounds');
}
for(const size of [16,32,48])assert.ok(icoSizes.has(size),'ICO missing '+size+'px image');
for(const file of [...pages.filter(p=>!['boki.html','boki2-study.html','boki3-study.html'].includes(p)),'404.html']){
 const html=fs.readFileSync(path.join(root,file),'utf8');
 const head=html.slice(0,html.toLowerCase().indexOf('</head>'));
 assert.ok(head.includes('rel="icon" type="image/x-icon" href="favicon.ico?v=2"'),file+' missing ICO bookmark icon');
}
console.log('PASS: classic 16/32/48 favicon.ico linked from all Safari-visible pages');

for(const file of ['boki.html','boki2-study.html','boki3-study.html']){
 const page=fs.readFileSync(path.join(root,file),'utf8');
 const head=page.slice(0,page.toLowerCase().indexOf('</head>'));
 assert.ok(head.includes('href="boki.webmanifest"'),file+' should use Boki manifest');
 assert.ok(head.includes('name="apple-mobile-web-app-title" content="簿記ラボ"'),file+' iOS shortcut title missing');
 for(const icon of ['apple-touch-icon.png','favicon-32x32.png','favicon.ico'])assert.ok(head.includes(icon),file+' missing favicon '+icon);
}
console.log('PASS: Safari/apple-touch icons are correctly linked in all pages');


// Keep internal data revision identifiers separate from public-facing text.
// The release date is the only public build/change marker.
const landingHtml=fs.readFileSync(path.join(root,'fp.html'),'utf8');
assert.ok(!/Ver\.\s*\d+|Version\s*\d+/i.test(landingHtml),'public version number must not appear in HTML');
assert.ok(!landingHtml.includes('id="prBuildVersion"'),'old version display must not remain');
assert.ok(landingHtml.includes('id="prUpdatedDate"'),'practical screen should show updated date');
const updateDates=[...landingHtml.matchAll(/更新日：(\d{4}年\d{1,2}月\d{1,2}日)/g)].map(m=>m[1]);
assert.equal(updateDates.length,4,'all former version labels should now display update dates');
assert.equal(new Set(updateDates).size,1,'all visible update dates must agree');
for(const file of pages){
 const html=fs.readFileSync(path.join(root,file),'utf8');
 assert.ok(!/Ver\.\s*\d+|Version\s*\d+/i.test(html),file+' must not show version labels');
}
console.log('PASS: public UI shows update dates without version numbers');

console.log('PASS: ads.txt seller authorization matches homepage publisher metadata');
console.log('PASS: '+pages.length+' page SEO canonicals, metadata, internal links, sitemap and home entry links');
