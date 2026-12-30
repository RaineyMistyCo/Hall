'use strict';
module.exports=function visas({content:c},{company},{escape,upper,article}){
  const html=`<article class="visas">
    <h2 data-role="title" data-fit="">${escape(c.heading)}　<i>${escape(c.english)}</i></h2>
    <small data-role="folio" data-fit="">${escape(c.folio)}</small>
    <h3 data-role="subtitle" data-fit="">${escape(c.caption)}</h3>
    <div data-role="body" data-fit="">${article(c.body)}</div>
    <footer data-role="signature" data-fit="">${upper(company)}</footer>
  </article>`;
  return {html,description:[c.heading,c.folio,c.caption,c.body].join(' · ')};
};
