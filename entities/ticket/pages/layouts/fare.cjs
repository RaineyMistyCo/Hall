'use strict';

module.exports=function fare({content:c},{company},{anchor,escape}){
  const line=company+' '+c.line;
  const html=`<article class="fare">
      <div data-role="series" data-fit="">${escape(line)}</div>
      <h2 data-role="title" data-fit="">${escape(c.title)}</h2>
      ${anchor({to:'play',label:c.go},`<span>${escape(c.go)} ↗</span>`)}
      <small data-role="body" data-fit="">${escape(c.subtitle)}</small>
    </article>`;
  return {html,description:[line,c.title,c.subtitle].join(' · ')};
};
