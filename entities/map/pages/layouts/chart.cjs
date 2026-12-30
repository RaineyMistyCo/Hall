'use strict';
module.exports=function chart({content:c},shared,{anchor,escape}){
  const ports=c.ports.map(([to,label,en])=>anchor({to,label},
    `<b>${escape(label)}</b><em>${escape(en)} ↗</em>`)).join('');
  const html=`<article class="islands">${ports}
    <header data-fit=""><h2 data-role="title">${escape(c.title)}</h2><small data-role="subtitle">${escape(c.subtitle)}</small></header>
  </article>`;
  return {html,description:[c.title,...c.ports.map(p=>p[1])].join(' · ')};
};
