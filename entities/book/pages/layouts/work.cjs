'use strict';
module.exports=function work({content:c,id},shared,{escape}){
  const spread=id==='book.lines'?2:3;
  const side=(title,prompt,foot,n)=>`<section data-fit="">
    <h2 data-role="title">${escape(title)}</h2>
    <p data-role="body">${escape(prompt)}</p>
    <small data-role="folio">0${n}</small>
    <footer data-role="signature">${escape(foot)}</footer>
  </section>`;
  return {html:`<article class="work">${side(c.left,c.leftPrompt,c.footer,spread*2-1)}${side(c.right,c.rightPrompt,c.next,spread*2)}</article>`,
    description:[c.left,c.leftPrompt,c.right,c.rightPrompt].join(' · ')};
};
