// Markup for the proof and the press. This file is never loaded on the desk.
// All authored strings enter HTML as text. Printed links are measured later.
(() => {
  'use strict';
  const labels={title:'标题',subtitle:'副标题',series:'眉题',body:'正文',link:'链接',
    folio:'编号',signature:'落款',machine:'机读区',field:'资料栏'};
  const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
  const upper=s=>escape(String(s).toUpperCase());
  const inline=s=>escape(s).replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>')
    .replace(/\*([^*\n]+)\*/g,'<i>$1</i>').replaceAll('\n','<br/>');
  const paragraphs=s=>String(s).trim().replace(/\r\n?/g,'\n').split(/\n[ \t]*\n+/).filter(Boolean);
  const article=body=>paragraphs(body).map(p=>'<p>'+inline(p)+'</p>').join('');
  const site=id=>{
    if(!/^(profile|museum|world|guest|play|contact)$/.test(id))throw Error('找不到站点 '+id);
    return id;
  };
  function destination(link){
    if(link.to)return `data-to="${site(link.to)}"`;
    const href=String(link.href);
    if(link.download && /^[\w.-]+\.vcf$/i.test(href))return `data-href="${escape(href)}" data-download="true"`;
    if(!/^(?:https:\/\/[^\s/]+|mailto:[^@\s]+@[^@\s]+)[^\s]*$/i.test(href))throw Error('链接地址需要使用 HTTPS 或 mailto');
    return `data-href="${escape(href)}"`;
  }
  function anchor(link,content){
    return `<a data-role="link" ${destination(link)} aria-label="${escape(link.label)}">${content}</a>`;
  }

  // A small Markdown vocabulary. Prose reflows, a trailing \ or two spaces
  // preserve verse, and a link in its own final paragraph is the way out.
  function readLetter(page){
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
  function letter(page){
    const {title,body,go,target}=readLetter(page);
    const route=/^[a-z]+$/.test(target)?{to:target}:{href:target};
    const action=go?anchor({...route,label:go},'<span>'+escape(go)+' ↗</span>'):'';
    const verses=body.map((p,i)=>{
      const sign=i===body.length-1 && /^\*[^*]+\*$/.test(p);
      return `<p${sign?' data-role="signature"':''}>${inline(p)}</p>`;
    }).join('');
    const data={name:page.title,site:page.site,ink:page.ink,title,go};
    const html=`<article class="letter">
      <header data-fit=""><small data-role="series">POSTCARD</small><em data-role="subtitle">${escape(page.site)}</em></header>
      <div class="message" data-fit="">
        ${title?'<h2 data-role="title">'+inline(title)+'</h2>':''}
        <div class="letter-text" data-role="body">${verses}</div>
      </div>
      ${action}
    </article>`;
    return {html,data,description:[title,page.site,...body.map(s=>s.replaceAll('*','')),go].filter(Boolean).join(' · ')};
  }

  function calling({content:c},shared){
    const title=c.headline||shared.company,subtitle=c.subtitle||shared.name;
    const html=`<article class="calling">
      <h2 data-role="title" data-fit="">${escape(title)}</h2>
      <div data-role="subtitle" class="ruled" data-fit="">${escape(subtitle)}</div>
      <div data-role="body" data-fit="">${inline(c.intro)}</div>
    </article>`;
    return {html,description:[title,subtitle,c.intro].filter(Boolean).join(' · ')};
  }

  function contacts({content:c},{name,company,email,github,linkedin,vcard}){
    const links=[
      {label:email,href:'mailto:'+email},
      {label:c.githubLabel,href:github},
      {label:c.linkedinLabel,href:linkedin},
      ...c.additionalLinks.map(({href,label})=>({href,label})),
      {label:c.downloadLabel,href:vcard,download:true}
    ].filter(link=>link.label);
    const entries=links.map(link=>{
      const suffix=link.download?' ↓':link.href.startsWith('mailto:')?'':' ↗';
      return anchor(link,`<span>${escape(link.label)}${suffix}</span>`);
    });
    const html=`<article class="contacts">
      <div data-role="series" class="ruled" data-fit="">${upper(company)}</div>
      <h2 data-role="title" data-fit="">${escape(name)}</h2>
      <div class="address" data-fit="">${email?entries.shift():''}</div>
      <nav data-role="body" data-fit="">${entries.join('')}</nav>
    </article>`;
    return {html,data:{name,company,links},description:[name,...links.map(l=>l.label)].join(' · ')};
  }

  function identity({content:c},{surname,given,alias,company}){
    const entries=[[c.surnameLabel,surname.toUpperCase()],[c.givenLabel,given.toUpperCase()],[c.aliasLabel,alias]]
      .map(([label,value])=>`<div data-role="field" data-fit=""><small>${escape(label)}</small><b>${escape(value)}</b></div>`);
    const profile=anchor({to:'profile',label:c.profile.label},
      `<small>${escape(c.profile.title)}</small><em>${escape(c.profile.text)}</em>`);
    const html=`<article class="identity">
      <header data-fit=""><span data-role="title">${escape(c.heading)}</span><b data-role="series">${escape(c.series)}</b><small data-role="folio">${escape(c.number)}</small></header>
      <div class="issuer" data-fit=""><b>P</b> ·　${upper(company)}</div>
      <div class="fields" data-role="body">${entries.join('')}</div>
      <div class="autograph" data-fit=""><small>${escape(c.signatureLabel)}</small><em data-role="signature">${escape(alias)}</em></div>
      <div class="profile" data-fit="">${profile}</div>
      <div class="machine" data-role="machine" data-fit="">${c.lines.map(escape).join('<br/>')}</div>
    </article>`;
    return {html,data:{...c,given,surname,alias},description:[c.heading,c.number,surname,given,alias,c.profile.label].join(' · ')};
  }

  function visas({content:c},{company}){
    const html=`<article class="visas">
      <h2 data-role="title" data-fit="">${escape(c.heading)}</h2><small data-role="folio" data-fit="">${escape(c.folio)}</small>
      <div data-role="body" data-fit="">${article(c.body)}</div>
      <footer data-role="signature" data-fit="">${upper(company)}</footer>
    </article>`;
    return {html,description:[c.heading,c.folio,c.body].filter(Boolean).join(' · ')};
  }

  function express({content:c}){
    const html=`<article class="express">
      <h2 data-role="title" data-fit="">${escape(c.title)}</h2>
      <small data-role="body" data-fit="">${escape(c.subtitle)}</small>
    </article>`;
    return {html,description:c.title+' · '+c.subtitle};
  }

  function fare({content:c},{company}){
    const line=company+' '+c.line;
    const html=`<article class="fare">
      <div data-role="series" data-fit="">${escape(line)}</div>
      <h2 data-role="title" data-fit="">${escape(c.title)}</h2>
      ${anchor({to:'play',label:c.go},`<span>${escape(c.go)} ↗</span>`)}
      <small data-role="body" data-fit="">${escape(c.subtitle)}</small>
    </article>`;
    return {html,description:[line,c.title,c.subtitle].join(' · ')};
  }

  function itinerary({content:c},{company}){
    const entries=c.destinations.map(d=>`<a data-role="link" data-site="${site(d.site)}">
      <em>${escape(d.title)}</em><span>${escape(d.label)}</span><small>${escape(d.object)} ↗</small></a>`).join('');
    const html=`<article class="itinerary">
      <section><small data-role="series">${upper(company)}</small>
        <h2 data-role="title" id="title">${escape(c.title)}</h2>
        <div data-role="body">${article(c.intro)}</div>
        <i data-role="signature">${escape(c.closing)}</i>
      </section>
      <nav aria-label="群岛索引"><small data-role="subtitle">${escape(c.directory)}</small>${entries}</nav>
    </article>`;
    return {html,data:{title:c.title},description:c.title};
  }

  const templates={letter,calling,contacts,identity,visas,express,fare,itinerary};
  function compose(page,book){
    const template=page.template||page.layout;
    if(!Object.hasOwn(templates,template)||!Object.hasOwn(book.layouts,page.layout))
      throw Error('缺少版式 '+page.layout);
    const result=templates[template](page,book.shared);
    const css=[book.style,book.layouts[page.layout],page.css].filter(Boolean).join('\n');
    return {data:{},...result,css};
  }
  globalThis.PressTypeset={compose,labels,readLetter};
})();
