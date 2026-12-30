'use strict';
module.exports=function contacts({content:c},{name,alias,company,email,github,linkedin,vcard},{anchor,escape,upper}){
  const mail={label:email,href:'mailto:'+email};
  const links=[{label:c.githubLabel,href:github},{label:c.linkedinLabel,href:linkedin},
    ...c.additionalLinks,{label:c.downloadLabel,href:vcard,download:true}].filter(l=>l.label);
  const entries=links.map((l,i)=>anchor(l,
    `<small>${escape(l.download?c.captions[2]:i<2?c.captions[i]:'')}</small><span>${escape(l.label)} ${l.download?'↓':'↗'}</span>`));
  const html=`<article class="contacts">
    <div data-role="series" class="ruled" data-anchor="" data-fit="">${upper(company)}</div>
    <h2 data-role="title" data-fit="">${escape(name)} <i>${escape(alias)}</i></h2>
    <p data-role="body" data-fit="">${escape(c.interests)}</p>
    <div class="address" data-fit="">${email?anchor(mail,`<small>${escape(c.mailLabel)}</small> <span>${escape(email)}</span> ↗`):''}</div>
    <nav data-role="field" data-fit="">${entries.join('')}</nav>
  </article>`;
  const all=email?[mail,...links]:links;
  return {html,data:{name,company,links:all},description:[name,alias,c.interests,...all.map(l=>l.label)].join(' · ')};
};
