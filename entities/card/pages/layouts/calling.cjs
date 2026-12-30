'use strict';
module.exports=function calling({content:c},shared,{escape}){
  const title=c.headline||shared.company,subtitle=c.subtitle||shared.name;
  const html=`<article class="calling">
    <h2 data-role="title" data-fit="">${escape(title)}</h2>
    <div data-role="subtitle" class="ruled" data-anchor="" data-fit="">${escape(subtitle)}</div>
    <div data-role="body" data-fit="">${escape(c.intro)}</div>
    <small data-role="folio" data-fit="">${escape(c.turn)} ↷</small>
  </article>`;
  return {html,description:[title,subtitle,c.intro,c.turn].join(' · ')};
};
