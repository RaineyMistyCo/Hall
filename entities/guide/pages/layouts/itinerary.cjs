'use strict';

module.exports=function itinerary({content:c},{company},{site,escape,upper,article}){
  const entries=c.destinations.map(d=>`<a data-role="link" data-site="${site(d.site)}">
      <em>${escape(d.title)}</em><span>${escape(d.label)}</span><small>${escape(d.object)} ↗</small></a>`).join('');
  const html=`<article class="itinerary">
      <section><small data-role="series">${upper(company)}</small>
        <h2 data-role="title" id="title">${escape(c.title)}</h2>
        <div data-role="body">${article(c.intro)}</div>
        <i data-role="signature">${escape(c.closing)}</i>
      </section>
      <nav aria-label="群岛索引"><small data-role="subtitle">${escape(c.directory)}</small>${entries}</nav>
    </article>`;
  return {html,data:{title:c.title},description:c.title};
};
