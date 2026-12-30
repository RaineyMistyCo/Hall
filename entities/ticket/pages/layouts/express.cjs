'use strict';

module.exports=function express({content:c},shared,{escape}){
  const html=`<article class="express">
      <h2 data-role="title" data-fit="">${escape(c.title)}</h2>
      <small data-role="body" data-fit="">${escape(c.subtitle)}</small>
    </article>`;
  return {html,description:c.title+' · '+c.subtitle};
};
