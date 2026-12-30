'use strict';
module.exports=function story({content:c},shared,{escape,article}){
  const html=`<article class="bird">
    <section data-fit="">
      <small data-role="series">${escape(c.series)}</small>
      <h2 data-role="subtitle">${escape(c.model)} <i>${escape(c.latin)}</i></h2>
      <p data-role="field">${escape(c.caption)}</p><p data-role="field">${escape(c.wing)}</p>
    </section>
    <section data-fit="">
      <small data-role="series">${escape(c.genre)}</small>
      <h2 data-role="title">${escape(c.title)}</h2>
      <div data-role="body" data-fit="">${article(c.paragraphs.join('\n\n'))}</div>
      <i data-role="signature">${escape(c.signature)}</i>
      <footer data-role="folio">${escape(c.turn)}</footer>
    </section>
  </article>`;
  return {html,description:[c.model,c.title,...c.paragraphs].join(' · ')};
};
