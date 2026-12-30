'use strict';
module.exports=function ports({content:c},{company},{escape}){
  const places=c.places.map(p=>`<section data-fit="">
    <small data-role="folio">${escape(p.code)}</small>
    <h2 data-role="subtitle">${escape(p.title)}</h2>
    <i data-role="field">${escape(p.landmark)}</i>
    <p data-role="body">${escape(p.text)}</p>
    <b data-role="signature">${escape(p.tip)}</b>
  </section>`).join('');
  const html=`<article class="ports">
    <header data-fit=""><h2 data-role="title">${escape(c.title)}</h2>
      <p data-role="body">${c.instructions.map(escape).join('<br/>')}</p><i>${escape(company)}</i>
    </header>${places}
  </article>`;
  return {html,description:[c.title,...c.places.map(p=>p.title)].join(' · ')};
};
