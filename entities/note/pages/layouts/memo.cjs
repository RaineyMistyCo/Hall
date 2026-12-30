'use strict';
module.exports=function memo({content:c},{},{escape}){
  const lines=c.lines?.map(escape).join('<br/>');
  const html=`<article class="memo ${lines?'welcome':'ruled'}">
    <h2 data-role="title" data-fit="">${escape(c.heading)}</h2>
    ${lines?'<p data-role="body" data-fit="">'+lines+'</p>':''}
    <small data-role="folio">${escape(c.footer)}</small>
  </article>`;
  return {html,description:[c.heading,...(c.lines||[]),c.footer].join(' · ')};
};
