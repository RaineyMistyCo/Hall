// 修改这三项即可换成朋友的网站。null 沿用原画文字，空字符串留白。
(() => {
  'use strict';
  const site={
    title:null,       // 主标题，原画为 Black Ink
    subtitle:null,    // 副标题，原画为 RaineyMisty & Co.
    href:''           // 完整网页地址，留空不跳转
  };
  const signed=new Image();
  signed.src=new URL('label.webp?v=c026885ed01e',document.currentScript.src);
  // Fit the paper without the transparent margin to the original label centre.
  const paper={x:33,y:56,w:1336,h:1009};
  const scale=382/paper.h;
  const bounds={x:553-paper.w*scale/2,y:586,w:paper.w*scale,h:382};
  const outline=new Path2D();
  outline.roundRect(bounds.x,bounds.y,bounds.w,bounds.h,18);
  function paint(c,frame){
    if(!signed.naturalWidth)return; // The glass illustration has its original label.
    c.save();
    // A cached bottle script can still supply a context already in artwork coordinates.
    if(frame)c.transform(frame.a,frame.b,frame.c,frame.d,frame.e,frame.f);
    c.imageSmoothingQuality='high';
    c.clip(outline);
    // The bottle artwork has six source units per desk pixel.
    function backing(){
      c.save();
      c.translate(bounds.x,bounds.y);
      c.scale(6,6);
      Hall.stock.paint(c,'plain',bounds.w/6,bounds.h/6);
      c.restore();
    }
    backing();
    const bottle=c.getTransform();
    c.translate(bounds.x,bounds.y);c.scale(scale,scale);c.translate(-paper.x,-paper.y);
    // Work in the original 1402 × 1122 artwork coordinates throughout.
    Hall.stock.ink(c,'saturate(50%) contrast(115%) brightness(111%)',signed,0,0,1402,1122);
    c.beginPath();c.rect(118,452,1166,379);c.clip();
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#412819';
    function line(text,y,height,font){
      if(text===null)return;
      c.save();c.beginPath();c.rect(118,y,1166,height);c.clip();
      c.setTransform(bottle);backing();c.restore();
      c.font=font+' Georgia,"Songti SC",SimSun,serif';
      c.fillText(text,701,y+height/2,1100);
    }
    line(site.title,460,228,'italic 244px');
    line(site.subtitle,724,102,'78px');
    c.restore();
  }
  function destination(href){
    if(!href)return null;
    try{
      const url=new URL(href);
      return ['https:','http:'].includes(url.protocol)?url.href:null;
    }catch{return null;}
  }
  window.Hall.inkLabel={
    title:site.title || 'Black Ink · For Lin.',href:destination(site.href),
    ready:Hall.decodeArt(signed).catch(()=>{}),bounds,outline,paint
  };
})();
