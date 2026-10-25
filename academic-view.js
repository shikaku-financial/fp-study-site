'use strict';
/* Lightweight academic material rendering.
 * Reconstruct rows from the original q.question. Do not duplicate graded question
 * data or load the much larger practical case library on academic practice pages. */
(() => {
  let enlarged = false;
  const familyDiagrams = {"fp3-023":{"kind":"land","title":"敷地の寸法","alt":"長方形の敷地。横20m、縦10m。建築面積 80㎡","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 260\" width=\"400\" height=\"260\" font-family=\"system-ui, sans-serif\"><title>敷地の寸法</title><rect x=\"70\" y=\"50\" width=\"260\" height=\"150\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"200.0\" y=\"131.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">長方形の敷地</text><text x=\"200\" y=\"34\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">20m</text><text x=\"40\" y=\"135\" text-anchor=\"middle\" font-size=\"16\" fill=\"#172a3a\">10m</text><text x=\"200\" y=\"230\" text-anchor=\"middle\" font-size=\"16\" fill=\"#172a3a\">建築面積 80㎡</text></svg>","notes":["方位・周辺の道路は表示していません。","図には正答・計算結果を表示していません。"]},"fp3-006":{"kind":"family","title":"親族関係図","alt":"Aの配偶者はB。Aの実子は子 C、子 D。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 260\" width=\"400\" height=\"260\" font-family=\"system-ui, sans-serif\"><title>親族関係図</title><rect x=\"20\" y=\"20\" width=\"150\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"95.0\" y=\"56.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">被相続人 A</text><rect x=\"230\" y=\"20\" width=\"150\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"305.0\" y=\"56.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">配偶者 B</text><line x1=\"170\" y1=\"46\" x2=\"230\" y2=\"46\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"170\" y1=\"54\" x2=\"230\" y2=\"54\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"95\" y1=\"80\" x2=\"95\" y2=\"125\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"90\" y1=\"125\" x2=\"310\" y2=\"125\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"90\" y1=\"125\" x2=\"90\" y2=\"155\" stroke=\"#253f50\" stroke-width=\"2\" /><rect x=\"40\" y=\"155\" width=\"100\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"90.0\" y=\"191.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">子 C</text><line x1=\"310\" y1=\"125\" x2=\"310\" y2=\"155\" stroke=\"#253f50\" stroke-width=\"2\" /><rect x=\"260\" y=\"155\" width=\"100\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"310.0\" y=\"191.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">子 D</text></svg>","notes":["各子はAの実子。婚姻は法律上の婚姻。","図には正答・計算結果を表示していません。"]},"fp3-005":{"kind":"land","title":"敷地の寸法","alt":"長方形の敷地。横20m、縦10m。建ぺい率の上限 60％","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 260\" width=\"400\" height=\"260\" font-family=\"system-ui, sans-serif\"><title>敷地の寸法</title><rect x=\"70\" y=\"50\" width=\"260\" height=\"150\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"200.0\" y=\"131.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">長方形の敷地</text><text x=\"200\" y=\"34\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">20m</text><text x=\"40\" y=\"135\" text-anchor=\"middle\" font-size=\"16\" fill=\"#172a3a\">10m</text><text x=\"200\" y=\"230\" text-anchor=\"middle\" font-size=\"16\" fill=\"#172a3a\">建ぺい率の上限 60％</text></svg>","notes":["方位・周辺の道路は表示していません。","図には正答・計算結果を表示していません。"]},"fp3-028":{"kind":"family","title":"親族関係図","alt":"Aの配偶者はB。Aの実子は子 C、子 D、子 E。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 260\" width=\"400\" height=\"260\" font-family=\"system-ui, sans-serif\"><title>親族関係図</title><rect x=\"20\" y=\"20\" width=\"150\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"95.0\" y=\"56.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">被相続人 A</text><rect x=\"230\" y=\"20\" width=\"150\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"305.0\" y=\"56.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">配偶者 B</text><line x1=\"170\" y1=\"46\" x2=\"230\" y2=\"46\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"170\" y1=\"54\" x2=\"230\" y2=\"54\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"95\" y1=\"80\" x2=\"95\" y2=\"125\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"65\" y1=\"125\" x2=\"335\" y2=\"125\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"65\" y1=\"125\" x2=\"65\" y2=\"155\" stroke=\"#253f50\" stroke-width=\"2\" /><rect x=\"15\" y=\"155\" width=\"100\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"65.0\" y=\"191.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">子 C</text><line x1=\"200\" y1=\"125\" x2=\"200\" y2=\"155\" stroke=\"#253f50\" stroke-width=\"2\" /><rect x=\"150\" y=\"155\" width=\"100\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"200.0\" y=\"191.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">子 D</text><line x1=\"335\" y1=\"125\" x2=\"335\" y2=\"155\" stroke=\"#253f50\" stroke-width=\"2\" /><rect x=\"285\" y=\"155\" width=\"100\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"335.0\" y=\"191.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">子 E</text></svg>","notes":["各子はAの実子。婚姻は法律上の婚姻。","図には正答・計算結果を表示していません。"]},"fp2-006":{"kind":"family","title":"親族関係図","alt":"Aの配偶者はB。Aの実子は子 C、子 D。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 260\" width=\"400\" height=\"260\" font-family=\"system-ui, sans-serif\"><title>親族関係図</title><rect x=\"20\" y=\"20\" width=\"150\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"95.0\" y=\"56.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">被相続人 A</text><rect x=\"230\" y=\"20\" width=\"150\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"305.0\" y=\"56.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">配偶者 B</text><line x1=\"170\" y1=\"46\" x2=\"230\" y2=\"46\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"170\" y1=\"54\" x2=\"230\" y2=\"54\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"95\" y1=\"80\" x2=\"95\" y2=\"125\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"90\" y1=\"125\" x2=\"310\" y2=\"125\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"90\" y1=\"125\" x2=\"90\" y2=\"155\" stroke=\"#253f50\" stroke-width=\"2\" /><rect x=\"40\" y=\"155\" width=\"100\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"90.0\" y=\"191.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">子 C</text><line x1=\"310\" y1=\"125\" x2=\"310\" y2=\"155\" stroke=\"#253f50\" stroke-width=\"2\" /><rect x=\"260\" y=\"155\" width=\"100\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"310.0\" y=\"191.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">子 D</text></svg>","notes":["各子はAの実子。婚姻は法律上の婚姻。","図には正答・計算結果を表示していません。"]},"fp3-024":{"kind":"land","title":"敷地と建築面積","alt":"敷地200㎡に対して建築面積100㎡。実際の形状は未指定。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 290\" width=\"400\" height=\"290\" font-family=\"sans-serif\"><title>敷地と建築面積の模式図</title><rect x=\"70\" y=\"45\" width=\"260\" height=\"150\" fill=\"#eef5f8\" stroke=\"#354f63\" stroke-width=\"2\"/><rect x=\"108.0761\" y=\"66.9670\" width=\"183.8478\" height=\"106.0660\" fill=\"#90c8df\" stroke=\"#24576c\" stroke-width=\"2\"/><text x=\"200\" y=\"28\" text-anchor=\"middle\" font-size=\"18\">敷地面積 200㎡</text><text x=\"200\" y=\"125\" text-anchor=\"middle\" font-size=\"17\">建築面積 100㎡</text><text x=\"200\" y=\"225\" text-anchor=\"middle\" font-size=\"16\">図の外枠は敷地、内枠は建築面積</text><text x=\"200\" y=\"258\" text-anchor=\"middle\" font-size=\"14\">模式図。実際の形状・寸法は示さない。</text></svg>","notes":["内外の長方形の面積比は提示した建築面積と敷地面積の比に対応。","図は建築可能性や各階形状・道路条件を保証するものではありません。"]},"fp3-051":{"kind":"land","title":"敷地と建築面積","alt":"敷地200㎡に対して建築面積80㎡。容積率算定対象の延べ面積160㎡。実際の形状は未指定。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 290\" width=\"400\" height=\"290\" font-family=\"sans-serif\"><title>敷地と建築面積の模式図</title><rect x=\"70\" y=\"45\" width=\"260\" height=\"150\" fill=\"#eef5f8\" stroke=\"#354f63\" stroke-width=\"2\"/><rect x=\"117.7808\" y=\"72.5658\" width=\"164.4384\" height=\"94.8683\" fill=\"#90c8df\" stroke=\"#24576c\" stroke-width=\"2\"/><text x=\"200\" y=\"28\" text-anchor=\"middle\" font-size=\"18\">敷地面積 200㎡</text><text x=\"200\" y=\"125\" text-anchor=\"middle\" font-size=\"17\">建築面積 80㎡</text><text x=\"200\" y=\"225\" text-anchor=\"middle\" font-size=\"16\">算定対象延べ面積 160㎡</text><text x=\"200\" y=\"258\" text-anchor=\"middle\" font-size=\"14\">模式図。実際の形状・寸法は示さない。</text></svg>","notes":["内外の長方形の面積比は提示した建築面積と敷地面積の比に対応。","図は建築可能性や各階形状・道路条件を保証するものではありません。"]},"fp2-101":{"kind":"land","title":"敷地と建築面積","alt":"敷地250㎡に対して建築面積125㎡。容積率算定対象の延べ面積375㎡。実際の形状は未指定。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 290\" width=\"400\" height=\"290\" font-family=\"sans-serif\"><title>敷地と建築面積の模式図</title><rect x=\"70\" y=\"45\" width=\"260\" height=\"150\" fill=\"#eef5f8\" stroke=\"#354f63\" stroke-width=\"2\"/><rect x=\"108.0761\" y=\"66.9670\" width=\"183.8478\" height=\"106.0660\" fill=\"#90c8df\" stroke=\"#24576c\" stroke-width=\"2\"/><text x=\"200\" y=\"28\" text-anchor=\"middle\" font-size=\"18\">敷地面積 250㎡</text><text x=\"200\" y=\"125\" text-anchor=\"middle\" font-size=\"17\">建築面積 125㎡</text><text x=\"200\" y=\"225\" text-anchor=\"middle\" font-size=\"16\">算定対象延べ面積 375㎡</text><text x=\"200\" y=\"258\" text-anchor=\"middle\" font-size=\"14\">模式図。実際の形状・寸法は示さない。</text></svg>","notes":["内外の長方形の面積比は提示した建築面積と敷地面積の比に対応。","図は建築可能性や各階形状・道路条件を保証するものではありません。"]},"fp2-027":{"kind":"family","title":"相続関係の模式図","alt":"被相続人が死亡。法律上の配偶者と子A・子Bが存命で、相続人はこの3人のみ。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 235\" width=\"400\" height=\"235\" font-family=\"system-ui,sans-serif\"><title>相続関係の模式図</title><path d=\"M180 55 H220 M200 55 V145 M100 145 H300 M100 145 V170 M300 145 V170\" fill=\"none\" stroke=\"#314a5c\" stroke-width=\"2\"/><rect x=\"20\" y=\"30\" width=\"160\" height=\"50\" rx=\"6\" fill=\"#f2f6fa\" stroke=\"#314a5c\"/><text x=\"100\" y=\"60\" text-anchor=\"middle\" font-size=\"15\" fill=\"#172a3a\">被相続人（死亡）</text><rect x=\"220\" y=\"30\" width=\"160\" height=\"50\" rx=\"6\" fill=\"#f2f6fa\" stroke=\"#314a5c\"/><text x=\"300\" y=\"60\" text-anchor=\"middle\" font-size=\"15\" fill=\"#172a3a\">配偶者（存命）</text><rect x=\"20\" y=\"170\" width=\"160\" height=\"50\" rx=\"6\" fill=\"#f2f6fa\" stroke=\"#314a5c\"/><text x=\"100\" y=\"200\" text-anchor=\"middle\" font-size=\"15\" fill=\"#172a3a\">子A（存命）</text><rect x=\"220\" y=\"170\" width=\"160\" height=\"50\" rx=\"6\" fill=\"#f2f6fa\" stroke=\"#314a5c\"/><text x=\"300\" y=\"200\" text-anchor=\"middle\" font-size=\"15\" fill=\"#172a3a\">子B（存命）</text></svg>","notes":["実線は婚姻・親子関係を示す模式図。相続人の詳細条件は資料表による。","図に法定相続分や正答は表示していません。"]},"fp3-173":{"kind":"family","title":"相続関係の模式図","alt":"被相続人が死亡。法律上の配偶者と子A・子Bが存命で、相続人はこの3人のみ。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 235\" width=\"400\" height=\"235\" font-family=\"system-ui,sans-serif\"><title>相続関係の模式図</title><path d=\"M180 55 H220 M200 55 V145 M100 145 H300 M100 145 V170 M300 145 V170\" fill=\"none\" stroke=\"#314a5c\" stroke-width=\"2\"/><rect x=\"20\" y=\"30\" width=\"160\" height=\"50\" rx=\"6\" fill=\"#f2f6fa\" stroke=\"#314a5c\"/><text x=\"100\" y=\"60\" text-anchor=\"middle\" font-size=\"15\" fill=\"#172a3a\">被相続人（死亡）</text><rect x=\"220\" y=\"30\" width=\"160\" height=\"50\" rx=\"6\" fill=\"#f2f6fa\" stroke=\"#314a5c\"/><text x=\"300\" y=\"60\" text-anchor=\"middle\" font-size=\"15\" fill=\"#172a3a\">配偶者（存命）</text><rect x=\"20\" y=\"170\" width=\"160\" height=\"50\" rx=\"6\" fill=\"#f2f6fa\" stroke=\"#314a5c\"/><text x=\"100\" y=\"200\" text-anchor=\"middle\" font-size=\"15\" fill=\"#172a3a\">子A（存命）</text><rect x=\"220\" y=\"170\" width=\"160\" height=\"50\" rx=\"6\" fill=\"#f2f6fa\" stroke=\"#314a5c\"/><text x=\"300\" y=\"200\" text-anchor=\"middle\" font-size=\"15\" fill=\"#172a3a\">子B（存命）</text></svg>","notes":["実線は婚姻・親子関係を示す模式図。相続人の詳細条件は資料表による。","図に法定相続分や正答は表示していません。"]},"fp3-177":{"kind":"family","title":"相続関係の模式図","alt":"被相続人が死亡。配偶者はおらず、存命の子A・子Bのみが相続人。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 235\" width=\"400\" height=\"235\" font-family=\"system-ui,sans-serif\"><title>相続関係の模式図</title><path d=\"M200 80 V145 M100 145 H300 M100 145 V170 M300 145 V170\" fill=\"none\" stroke=\"#314a5c\" stroke-width=\"2\"/><rect x=\"120\" y=\"30\" width=\"160\" height=\"50\" rx=\"6\" fill=\"#f2f6fa\" stroke=\"#314a5c\"/><text x=\"200\" y=\"60\" text-anchor=\"middle\" font-size=\"15\" fill=\"#172a3a\">被相続人（死亡）</text><rect x=\"20\" y=\"170\" width=\"160\" height=\"50\" rx=\"6\" fill=\"#f2f6fa\" stroke=\"#314a5c\"/><text x=\"100\" y=\"200\" text-anchor=\"middle\" font-size=\"15\" fill=\"#172a3a\">子A（存命）</text><rect x=\"220\" y=\"170\" width=\"160\" height=\"50\" rx=\"6\" fill=\"#f2f6fa\" stroke=\"#314a5c\"/><text x=\"300\" y=\"200\" text-anchor=\"middle\" font-size=\"15\" fill=\"#172a3a\">子B（存命）</text></svg>","notes":["実線は婚姻・親子関係を示す模式図。相続人の詳細条件は資料表による。","図に法定相続分や正答は表示していません。"]}};
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if(cls)node.className=cls;
    if(text!==undefined)node.textContent=String(text);
    return node;
  };
  function lookup(q){
    if(!q || typeof q.question!=='string')return null;
    const lines=q.question.split('\n');
    const diagram=familyDiagrams[q.id]||null;
    if(diagram && lines.length===2 && lines[1].startsWith('相続放棄')){
      // Diagram-only questions need no invented tabular columns.
      return {stem:lines[0],title:diagram.title,headers:[],rows:[],notes:lines.slice(1),diagram};
    }
    const titleLine=lines[1]||'';
    if(!/^〈[^〉]+〉$/.test(titleLine))return null;
    const headers=(lines[2]||'').split(' / ');
    if(headers.length<2||headers.length>3||headers.some(h=>!h))return null;
    const rows=[];let index=3;
    while(index<lines.length){
      let row;
      if(headers.length===2){
        const at=lines[index].indexOf(' / ');
        if(at<0)break;
        row=[lines[index].slice(0,at),lines[index].slice(at+3)];
      }else{
        row=lines[index].split(' / ');
        if(row.length!==3)break;
      }
      if(row.some(v=>!v.trim()))break;
      rows.push(row);
      index++;
    }
    // A short metadata-free note is still valid, but do not claim the source
    // contains a structured table unless at least one complete data row exists.
    if(!rows.length)return null;
    return {stem:lines[0],title:titleLine.slice(1,-1),headers,rows,notes:lines.slice(index),diagram};
  }
  const emphasize=(node,text)=>{
    const pattern=/[+-]?\d[\d,]*(?:\.\d+)?(?:万円|円|％|%|㎡|カ月|か月|月|年|歳|人|日|万口|口|m|ポイント|倍)/g;
    let pos=0;
    for(const match of String(text).matchAll(pattern)){
      if(match.index>pos)node.append(el('span','',String(text).slice(pos,match.index)));
      node.append(el('strong','material-number',match[0]));
      pos=match.index+match[0].length;
    }
    if(pos<String(text).length)node.append(el('span','',String(text).slice(pos)));
  };
  // Actual 2024–2026 published academic exams put the answerable premise in
  // the stem and necessary numeric conditions in a short reference table.
  // Editorial audit notes are not examination conditions. Keep the untouched
  // original behind the existing details element and in the underlying bank.
  function editorialSentence(sentence){
    const s=String(sentence).trim();
    return /^(?:法令基準日|確認日|独自設例|資料は独自|本問の資料は独自|実際の(?:商品|市場|保険金支払い)|現実の商品|公式資料の図表・文章の転載|全法令|全約款|個別商品|商品別|法令全文|全改正|指標の数学|指定条件の限定|基本区分と明示条件の限定|保険種目の基本区分を問う|金額・計算条件は独自|企業・金額は独自|人物・契約条件は独自|事故・人物は独自|数値・資産は独自|金額・利率・期間は独自|数値計算の条件であり|法令の施行日・年分と確認日)/.test(s) ||
      /(?:包括監修|全約款・全法令|公式資料の図表・文章の転載|独自の(?:比較用仮定|仮定|設例)|限定照合)/.test(s);
  }
  function displayNotes(notes){
    return notes.map(note=>String(note).split(/(?<=。)/u)
      .map(part=>part.trim()).filter(part=>part&&!editorialSentence(part)).join(''))
      .filter(Boolean);
  }
  function examStem(q,stem){
    if(q.id==='fp3-144'){
      return '下記の固定利付債について、要求利回りが年2％から年3％に上昇した場合、残存期間4年の債券の理論価格の下落率は、残存期間1年の債券より小さい。';
    }
    // The ○/× controls already communicate how to answer; unlike the
    // original exam booklet, individual questions need not repeat it.
    if(q.level==='3'&&q.format==='true_false'){
      return String(stem).replace(/正しければ[〇○]、誤っていれば[×✕]を選びなさい。?$/u,'').trim();
    }
    return stem;
  }
  function render(container,q){
    const m=lookup(q);
    container.replaceChildren();
    if(!m){container.textContent=examStem(q,q.question);return;}
    container.append(el('p','academic-stem',examStem(q,m.stem)));
    const doc=el('section','material-document academic-document');
    doc.setAttribute('aria-label','学科問題の資料');
    doc.classList.toggle('material-enlarged',enlarged);
    const heading=el('div','material-heading');
    heading.append(el('span','material-kicker','〈 資 料 〉'));
    const button=el('button','material-size-button',enlarged?'標準の文字':'文字を大きく');
    button.type='button';button.setAttribute('aria-pressed',String(enlarged));
    button.addEventListener('click',()=>{
      enlarged=!enlarged;doc.classList.toggle('material-enlarged',enlarged);
      button.textContent=enlarged?'標準の文字':'文字を大きく';
      button.setAttribute('aria-pressed',String(enlarged));
    });
    heading.append(button);doc.append(heading);
    if(m.diagram){
      const figure=el('figure','material-diagram');
      figure.append(el('figcaption','',m.diagram.title));
      const image=el('img','material-diagram-image');
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(m.diagram.svg);
      image.alt=m.diagram.alt;image.setAttribute('decoding','async');
      figure.append(image);
      for(const note of m.diagram.notes)figure.append(el('p','material-diagram-note',note));
      doc.append(figure);
    }
    if(m.rows.length){
      const wrap=el('div','material-table-wrap');
      const table=el('table','material-table academic-mobile-table');
      // Keep three-column schedules legible: on phones, each source row is an
      // item with its original column labels, never a squashed numeric column.
      // Exceptionally long amounts in two-column tables use the same layout.
      const hasLongAmount=m.rows.some(row=>row.some(value=>
        (String(value).match(/[0-9０-９][0-9０-９,.，]*(?:万円|千円|円|％|%|㎡|倍|年)?/g)||[])
          .some(token=>token.length>=12)));
      if(m.headers.length>=3||hasLongAmount)table.classList.add('academic-mobile-stacked');
      if(m.headers.length===3)table.classList.add('material-table-matrix','academic-three-column');
      table.append(el('caption','',m.title));
      const head=el('thead'),hrow=el('tr');
      for(const label of m.headers){const th=el('th','',label);th.scope='col';hrow.append(th);}
      head.append(hrow);table.append(head);
      const body=el('tbody');
      for(const sourceRow of m.rows){
        const row=el('tr');
        sourceRow.forEach((value,i)=>{
          const cell=el(i===0?'th':'td');
          if(i===0)cell.scope='row';
          cell.dataset.colLabel=m.headers[i];
          // Pure short amounts can be aligned without forcing the label or
          // explanatory prose to stay on one overwide line.
          if(i>0&&/^[+-]?[0-9０-９][0-9０-９,.，]*(?:万円|千円|円|％|%|㎡|倍|年|人|か月|カ月)?$/.test(value.trim()))
            cell.classList.add('academic-amount');
          emphasize(cell,value);row.append(cell);
        });
        body.append(row);
      }
      table.append(body);wrap.append(table);doc.append(wrap);
    }
    const visibleNotes=displayNotes(m.notes);
    if(visibleNotes.length){
      const group=el('div','academic-material-notes');
      for(const note of visibleNotes){
        const p=el('p','material-diagram-note academic-material-note');emphasize(p,note);group.append(p);
      }
      doc.append(group);
    }
    const original=el('details','material-original');
    original.append(el('summary','','問題文・資料の全文を表示'));
    original.append(el('p','',q.question));
    doc.append(original);
    container.append(doc);
  }
  window.__fpAcademicMaterialView={lookup,render,displayNotes,examStem};
})();
