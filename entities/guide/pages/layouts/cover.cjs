'use strict';
module.exports=function cover({content:c},{company},{escape}){
  return {html:`<article class="compass">
    <small data-role="series">${escape(company)}</small>
    <h2 data-role="title" data-fit="">${escape(c.title)}</h2>
    <i data-role="subtitle">${escape(c.subtitle)}</i>
    <b data-role="folio">${escape(c.caption)}</b>
  </article>`,description:c.title};
};
