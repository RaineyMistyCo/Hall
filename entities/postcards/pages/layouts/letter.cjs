'use strict';

// A small Markdown vocabulary. Prose reflows, a trailing \ or two spaces
// preserve verse, and a link in its own final paragraph is the way out.
function readLetter(page,paragraphs){
  const groups=paragraphs(page.content);
  const header=groups[0]?.match(/^#\s+([^\n]+)(?:\n|$)/);
  const title=header?header[1].trim():'';
  if(header){
    groups[0]=groups[0].slice(header[0].length);
    if(!groups[0])groups.shift();
  }
  const link=groups.at(-1)?.match(/^\[([^\]\n]+)\]\(([^()\s]+)\)$/);
  if(link)groups.pop();
  const body=groups.map(p=>p.replace(/(\\| {2,})?\n/g,(_,hard)=>hard?'\n':' '));
  return {title,body,go:link?.[1]||'',target:link?.[2]||''};
}

module.exports=function letter(page,shared,{anchor,escape,inline,paragraphs}){
  const {title,body,go,target}=readLetter(page,paragraphs);
  const route=/^[a-z]+$/.test(target)?{to:target}:{href:target};
  const action=go?anchor({...route,label:go},'<span>'+escape(go)+' ↗</span>'):'';
  const verses=body.map((p,i)=>{
    const sign=i===body.length-1 && /^\*[^*]+\*$/.test(p);
    return `<p${sign?' data-role="signature"':''}>${inline(p)}</p>`;
  }).join('');
  const data={name:page.title,site:page.site,ink:page.ink,title,go};
  const address=page.hall?anchor({to:page.hall,label:page.site},`<em>${escape(page.site)} ↗</em>`):`<em>${escape(page.site)}</em>`;
  const html=`<article class="letter">
      <header data-fit=""><small data-role="series">POSTCARD　${escape(page.folio)}</small><div data-role="subtitle">${address}</div></header>
      <div class="message" data-fit="">
        ${title?'<h2 data-role="title">'+inline(title)+'</h2>':''}
        <div class="letter-text" data-role="body" data-anchor="">${verses}</div>
      </div>
      ${action}
    </article>`;
  return {html,data,description:[title,page.site,...body.map(s=>s.replaceAll('*','')),go].filter(Boolean).join(' · ')};
};
