'use strict';

module.exports=function identity({content:c},{surname,given,alias,company},{escape,upper,anchor}){
  const entries=[[c.surnameLabel,surname.toUpperCase()],[c.givenLabel,given.toUpperCase()],[c.aliasLabel,alias]]
    .map(([label,value])=>`<div data-role="field" data-fit=""><small>${escape(label)}</small><b>${escape(value)}</b></div>`);
  const profile=anchor({to:'profile',label:c.profile.label},
    `<small>${escape(c.profile.title)}</small><em>${escape(c.profile.text)}</em>`);
  const html=`<article class="identity">
      <header data-fit=""><span data-role="title">${escape(c.heading)}</span><b data-role="series">${escape(c.series)}</b><small data-role="folio">${escape(c.number)}</small></header>
      <div class="issuer" data-fit=""><b>P</b> ·　${upper(company)}</div>
      <div class="fields" data-role="body">${entries.join('')}</div>
      <div class="autograph" data-fit=""><small>${escape(c.signatureLabel)}</small><em data-role="signature">${escape(alias)}</em></div>
      <div class="profile" data-fit="">${profile}</div>
      <div class="machine" data-role="machine" data-fit="">${c.lines.map(escape).join('<br/>')}</div>
    </article>`;
  return {html,data:{...c,given,surname,alias},description:[c.heading,c.number,surname,given,alias,c.profile.label].join(' · ')};
};
