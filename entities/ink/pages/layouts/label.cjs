'use strict';
module.exports=function label({content:c},{company},{escape}){
  return {html:`<article class="bottle-label">
    <h2 data-role="title" data-fit="">${escape(c.title)}</h2>
    <small data-role="series" data-fit="">${escape(c.edition)}</small>
    <b data-role="subtitle" data-fit="">${escape(company)}</b>
    <i data-role="signature" data-fit="">${escape(c.dedication)}</i>
  </article>`,data:{title:c.title,dedication:c.dedication},description:[c.title,c.edition,company,c.dedication].join(' · ')};
};
