'use strict';

module.exports=function contacts({content:c},{name,company,email,github,linkedin,vcard},{anchor,escape,upper}){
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
      <div data-role="series" class="ruled" data-anchor="" data-fit="">${upper(company)}</div>
      <h2 data-role="title" data-fit="">${escape(name)}</h2>
      <div class="address" data-fit="">${email?entries.shift():''}</div>
      <nav data-role="body" data-fit="">${entries.join('')}</nav>
    </article>`;
  return {html,data:{name,company,links},description:[name,...links.map(l=>l.label)].join(' · ')};
};
