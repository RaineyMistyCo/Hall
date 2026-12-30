// A friend's optional link and local overrides. Null uses the edition in Press.
(() => {
  'use strict';
  const site={title:null,subtitle:null,href:''};
  const H=window.Hall,face=H.inkPaper.print(),page=H.page('ink.label');
  const bounds={x:553-1336*191/1009,y:586,w:1336*382/1009,h:382};
  const outline=new Path2D();
  outline.roundRect(bounds.x,bounds.y,bounds.w,bounds.h,18);
  let art;
  const ready=H.loadArt(face.assets).then(assets=>{art=assets;}).catch(()=>{});
  function paint(c,frame){
    if(!art)return;
    c.save();
    if(frame)c.transform(frame.a,frame.b,frame.c,frame.d,frame.e,frame.f);
    c.clip(outline);c.translate(bounds.x,bounds.y);c.scale(bounds.w/page.width,bounds.h/page.height);
    c.imageSmoothingQuality='high';
    face.background(c,art);
    c.save();c.beginPath();c.rect(0,0,page.width,page.height);
    if(site.title!==null)c.rect(17,86,302,60);
    if(site.subtitle!==null)c.rect(17,177,302,26);
    c.clip('evenodd');
    face.lettering(c,id=>art['page:'+id]);c.restore();
    c.textAlign='center';c.fillStyle='#392616';c.font='italic bold 52px Georgia,serif';
    if(site.title)c.fillText(site.title,168,133,288);
    c.font='18px Georgia,serif';
    if(site.subtitle)c.fillText(site.subtitle,168,196,288);
    c.restore();
  }
  function destination(href){
    if(!href)return null;
    try{
      const url=new URL(href);
      return ['https:','http:'].includes(url.protocol)?url.href:null;
    }catch{return null;}
  }
  H.inkLabel={title:site.title||[page.data.title,page.data.dedication].join(' · '),
    href:destination(site.href),ready,bounds,outline,paint};
})();
