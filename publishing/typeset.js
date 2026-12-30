// Shared text primitives. Each entity supplies the HTML structure of its own layouts.
'use strict';
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const upper=s=>escape(String(s).toUpperCase());
const inline=s=>escape(s).replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>')
  .replace(/\*([^*\n]+)\*/g,'<i>$1</i>').replaceAll('\n','<br/>');
const paragraphs=s=>String(s).trim().replace(/\r\n?/g,'\n').split(/\n[ \t]*\n+/).filter(Boolean);
const article=body=>paragraphs(body).map(p=>'<p>'+inline(p)+'</p>').join('');
const site=id=>{
  if(!/^(profile|museum|world|guest|play|contact)$/.test(id))throw Error('找不到站点 '+id);
  return id;
};
function destination(link){
  if(link.to)return `data-to="${site(link.to)}"`;
  const href=String(link.href);
  if(link.download && /^[\w.-]+\.vcf$/i.test(href))return `data-href="${escape(href)}" data-download="true"`;
  if(!/^(?:https:\/\/[^\s/]+|mailto:[^@\s]+@[^@\s]+)[^\s]*$/i.test(href))throw Error('链接地址需要使用 HTTPS 或 mailto');
  return `data-href="${escape(href)}"`;
}
function anchor(link,content){
  return `<a data-role="link" ${destination(link)} aria-label="${escape(link.label)}">${content}</a>`;
}

const text=Object.freeze({escape,upper,inline,paragraphs,article,site,anchor});
module.exports=function compose(page,shared,render,styles){
  const {html,data={},description}=render(page,shared,text);
  if(typeof html!=='string')throw Error(page.id+' — missing layout HTML');
  return {html,data,description,css:styles.filter(Boolean).join('\n')};
};
