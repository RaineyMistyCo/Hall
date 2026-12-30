// Browser typography is used once, at press time. The desk needs neither DOM
// measurement nor a Markdown parser. Everything is expressed in local paper units.
(() => {
  'use strict';
  const SCALE=3;
  const fixed='.plate{position:relative;display:block;box-sizing:border-box;margin:0;padding:0;isolation:isolate}';
  function checkCSS(css){
    const rules=css.replace(/\/\*[^]*?\*\//g,'');
    if(/url\s*\(|image-set\s*\(|@import|<\/?style\b|javascript:|\\[a-f\d]{1,6}/i.test(rules))
      throw Error('请使用本地排版样式。样式中不能引入外部文件。');
  }
  const labels={title:'标题',subtitle:'副标题',series:'眉题',body:'正文',link:'链接',
    folio:'编号',signature:'落款',machine:'机读区',field:'资料栏'};
  function layout(page){
    const {html,css,description,data}=page;
    checkCSS(css);
    const {width,height,responsive}=page;
    const size='width:'+width+'px;'+(responsive?'':'height:'+height+'px;');
    const host=document.createElement('div');
    host.style.cssText='all:initial;display:block;position:fixed;left:-12000px;top:0;pointer-events:none;'+size;
    const shadow=host.attachShadow({mode:'open'});
    const style=document.createElement('style');
    style.textContent=fixed+css;
    const plate=document.createElement('div');
    plate.className='plate';
    plate.style.cssText=size;
    plate.lang='zh-CN';
    plate.innerHTML=html;
    shadow.append(style,plate);
    document.body.append(host);
    try{
      const rect=plate.getBoundingClientRect();
      const box=el=>{
        const r=el.getBoundingClientRect();
        return [r.left-rect.left,r.top-rect.top,r.width,r.height].map(n=>Math.round(n*100)/100);
      };
      const issues=new Set();
      // A translated heading can have an empty trailing margin outside its
      // column. Count the text lines, not the margins, against the type area.
      const inkRange=document.createRange();
      function exceeds(el){
        const area=el.getBoundingClientRect();
        const nodes=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
        for(let text;text=nodes.nextNode();){
          if(!text.textContent.trim())continue;
          inkRange.selectNodeContents(text);
          for(const r of inkRange.getClientRects()){
            if(r.left<area.left-1||r.right>area.right+1||r.top<area.top-1||r.bottom>area.bottom+1)return true;
          }
        }
        return false;
      }
      const links=[];
      const regions=[];
      for(const el of plate.querySelectorAll('[data-fit],[data-role],[data-site],[data-to],[data-href]')){
        const {role,site,to,href}=el.dataset;
        const bounds=box(el),[x,y,w,h]=bounds;
        if(!w || !h)continue;
        if(role)regions.push({role,rect:bounds});
        if(!responsive){
          if(el.hasAttribute('data-fit')&&(el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1) && exceeds(el)){
            const title=labels[role]||el.textContent.trim().slice(0,9);
            issues.add('「'+title+'」超出版心，请缩小字号或调整位置。');
          }
          if((to||href)&&(x< -1||y< -1||x+w>width+1||y+h>height+1))issues.add('链接超出纸边');
        }
        if(to||site||href){
          if(href&&!/^(?:https?:\/\/|mailto:|[\w.-]+\.vcf$)/i.test(href))issues.add('请检查链接地址');
          if((to||site)&&!/^[a-z][\w-]*$/i.test(to||site))issues.add('请检查站点代号');
          const link={rect:bounds,label:el.getAttribute('aria-label')||el.textContent.trim()};
          if(to||site)link.to=to||site;
          else link.href=href;
          if(el.hasAttribute('data-download'))link.download=true;
          links.push(link);
        }
      }
      if(!responsive&&exceeds(plate))issues.add('文字超出纸边');
      const imprint={width,height,links,description:description||plate.innerText.trim(),data:data||{}};
      if(responsive)Object.assign(imprint,{html,css});
      const previewHeight=responsive?Math.ceil(rect.height):height;
      return {imprint,issues:[...issues],regions,previewHeight,
        markup:new XMLSerializer().serializeToString(plate),css:style.textContent};
    }finally{host.remove();}
  }
  async function raster(proof){
    const w=proof.imprint.width,h=proof.previewHeight;
    // Embedded XHTML avoids a screen capture or a second text renderer. Only
    // self-contained artwork is allowed, so canvas readback stays origin-clean.
    const style=new XMLSerializer().serializeToString(Object.assign(document.createElement('style'),{textContent:proof.css}));
    const xml='<svg xmlns="http://www.w3.org/2000/svg" width="'+w*SCALE+'" height="'+h*SCALE+
      '" viewBox="0 0 '+w+' '+h+'"><foreignObject width="100%" height="100%">'+
      '<div xmlns="http://www.w3.org/1999/xhtml" lang="zh-CN">'+style+proof.markup+'</div></foreignObject></svg>';
    const image=new Image();
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);
    await image.decode();
    const canvas=document.createElement('canvas');
    canvas.width=w*SCALE;canvas.height=h*SCALE;
    const c=canvas.getContext('2d');c.drawImage(image,0,0);
    return canvas;
  }
  async function print(book=PressBook,onPage=()=>{}){
    await document.fonts.ready;
    const output={},errors=[];
    for(const page of book.pages){
      onPage(page);
      const proof=layout(page);
      if(proof.issues.length)errors.push(page.title+' · '+proof.issues.join('、'));
      const result=proof.imprint;
      if(!page.responsive){
        const canvas=await raster(proof);
        result.png=canvas.toDataURL('image/png');
        canvas.width=canvas.height=0;
      }
      output[page.id]=result;
    }
    if(errors.length)throw Error(errors.join(' / '));
    return output;
  }
  globalThis.PressPrinter={layout,raster,scale:SCALE};
  globalThis.PressPrint=print;
  globalThis.PressReady=!!globalThis.PressBook;
})();
