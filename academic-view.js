'use strict';
/* Lightweight academic material rendering.
 * Reconstruct rows from the original q.question. Do not duplicate graded question
 * data or load the much larger practical case library on academic practice pages. */
(() => {
  let enlarged = false;
  const familyDiagrams = {"fp3-006":{"kind":"family","title":"親族関係図","alt":"Aの配偶者はB。Aの実子は子 C、子 D。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 260\" width=\"400\" height=\"260\" font-family=\"system-ui, sans-serif\"><title>親族関係図</title><rect x=\"20\" y=\"20\" width=\"150\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"95.0\" y=\"56.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">被相続人 A</text><rect x=\"230\" y=\"20\" width=\"150\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"305.0\" y=\"56.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">配偶者 B</text><line x1=\"170\" y1=\"46\" x2=\"230\" y2=\"46\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"170\" y1=\"54\" x2=\"230\" y2=\"54\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"95\" y1=\"80\" x2=\"95\" y2=\"125\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"90\" y1=\"125\" x2=\"310\" y2=\"125\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"90\" y1=\"125\" x2=\"90\" y2=\"155\" stroke=\"#253f50\" stroke-width=\"2\" /><rect x=\"40\" y=\"155\" width=\"100\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"90.0\" y=\"191.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">子 C</text><line x1=\"310\" y1=\"125\" x2=\"310\" y2=\"155\" stroke=\"#253f50\" stroke-width=\"2\" /><rect x=\"260\" y=\"155\" width=\"100\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"310.0\" y=\"191.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">子 D</text></svg>","notes":["各子はAの実子。婚姻は法律上の婚姻。","図には正答・計算結果を表示していません。"]},"fp3-028":{"kind":"family","title":"親族関係図","alt":"Aの配偶者はB。Aの実子は子 C、子 D、子 E。","svg":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 260\" width=\"400\" height=\"260\" font-family=\"system-ui, sans-serif\"><title>親族関係図</title><rect x=\"20\" y=\"20\" width=\"150\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"95.0\" y=\"56.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">被相続人 A</text><rect x=\"230\" y=\"20\" width=\"150\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"305.0\" y=\"56.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">配偶者 B</text><line x1=\"170\" y1=\"46\" x2=\"230\" y2=\"46\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"170\" y1=\"54\" x2=\"230\" y2=\"54\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"95\" y1=\"80\" x2=\"95\" y2=\"125\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"65\" y1=\"125\" x2=\"335\" y2=\"125\" stroke=\"#253f50\" stroke-width=\"2\" /><line x1=\"65\" y1=\"125\" x2=\"65\" y2=\"155\" stroke=\"#253f50\" stroke-width=\"2\" /><rect x=\"15\" y=\"155\" width=\"100\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"65.0\" y=\"191.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">子 C</text><line x1=\"200\" y1=\"125\" x2=\"200\" y2=\"155\" stroke=\"#253f50\" stroke-width=\"2\" /><rect x=\"150\" y=\"155\" width=\"100\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"200.0\" y=\"191.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">子 D</text><line x1=\"335\" y1=\"125\" x2=\"335\" y2=\"155\" stroke=\"#253f50\" stroke-width=\"2\" /><rect x=\"285\" y=\"155\" width=\"100\" height=\"60\" fill=\"#f3f7f9\" stroke=\"#253f50\" stroke-width=\"2\" /><text x=\"335.0\" y=\"191.0\" text-anchor=\"middle\" font-size=\"18\" fill=\"#172a3a\">子 E</text></svg>","notes":["各子はAの実子。婚姻は法律上の婚姻。","図には正答・計算結果を表示していません。"]}};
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
    if(diagram){
      // These two diagram questions do not have a tabular header in the stem.
      if(lines.length!==2||!lines[1].startsWith('相続放棄'))return null;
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
    return {stem:lines[0],title:titleLine.slice(1,-1),headers,rows,notes:lines.slice(index),diagram:null};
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
  function render(container,q){
    const m=lookup(q);
    container.replaceChildren();
    if(!m){container.textContent=q.question;return;}
    container.append(el('p','academic-stem',m.stem));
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
          emphasize(cell,value);row.append(cell);
        });
        body.append(row);
      }
      table.append(body);wrap.append(table);doc.append(wrap);
    }
    if(m.notes.length){
      const group=el('div','academic-material-notes');
      for(const note of m.notes){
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
  window.__fpAcademicMaterialView={lookup,render};
})();
