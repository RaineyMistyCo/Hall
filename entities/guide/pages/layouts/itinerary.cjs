'use strict';
module.exports=function itinerary({content:c},{company},{site,escape,upper,article}){
  const entries=c.destinations.map((d,i)=>`<a data-role="link" data-site="${site(d.site)}">
    <small>0${i+1}</small><strong>${escape(d.title)}</strong>
    <em>${escape(d.object)} ↗</em><span>${escape(d.label)}</span></a>`).join('');
  const notes=(c.tips||[]).map(([label,text])=>`<h3>${escape(label)}</h3><p>${escape(text)}</p>`).join('');
  const html=`<article class="itinerary">
    <section><small data-role="series">${upper(company)}　 /　 HALL</small>
      <h2 data-role="title" id="title">${escape(c.heading||c.title)}</h2>
      <div data-role="body">${article(c.intro)}${notes}</div>
      <i data-role="signature">${escape(c.closing)}</i>
    </section>
    <nav aria-label="${escape(c.directory)}"><small>INDEX　 /　 01 – 06</small>
      <h2 data-role="subtitle">${escape(c.directory)}</h2>${entries}</nav>
  </article>`;
  return {html,data:{title:c.title},description:[c.title,c.intro,...c.destinations.map(d=>d.title)].join(' · ')};
};
