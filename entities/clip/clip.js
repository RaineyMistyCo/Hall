(() => {
  'use strict';
  const H=window.Hall;
  const {piece}=H.shapes;
  const tip='让回形针的内圈轻轻压住纸边或叶缘';
  const clip = new Path2D('M891 812 L926 774 Q935 763 926 755 Q917 746 906 755 L846 817 Q837 828 846 838 Q856 848 867 836 L911 787 Q920 775 912 770 Q905 765 897 774 L866 808 Q862 817 868 819 Q876 822 882 814 L880 810 Q874 818 870 815 Q868 812 871 808 L901 777 Q908 770 912 776 Q915 781 907 788 L863 833 Q854 841 848 834 Q842 828 850 820 L910 758 Q918 752 924 759 Q930 765 923 772 L888 810 Z');
  const clipShape=new Path2D();
  clipShape.addPath(clip,new DOMMatrix().translate(-839,-749));
  // Follow the two hooks of the rear wire. Their centres only disambiguate
  // a sheet spanning both hooks. Neither the empty loop nor the outer rim grips.
  const bends=[
    {x:66,y:30,radius:1,points:[
      {x:60,y:26},{x:63,y:23},{x:67,y:22},{x:71,y:23},
      {x:74,y:26},{x:75,y:30},{x:73,y:34},{x:71,y:36}
    ]},
    {x:34,y:62,radius:1,points:[
      {x:29,y:60},{x:28,y:63},{x:28,y:66},{x:30,y:68},
      {x:33,y:69},{x:36,y:68},{x:39,y:66},{x:41,y:63}
    ]}
  ];
  function stackAt({point,below},other,canJoin){
    let start=below.length;
    while(start){
      const sheet=below[start-1];
      if(!sheet.properties.flat || !canJoin(sheet))break;
      // A buried or sideways clip cannot grip the same sheet with both ends.
      if(other.below.includes(sheet) &&
         (!H.contains(sheet,point) || H.contains(sheet,other.point)))break;
      start--;
    }
    return below.slice(start);
  }
  function caught([a,b],canJoin){
    const first=stackAt(a,b,canJoin),second=stackAt(b,a,canJoin);
    const sheets=[...new Set([...first,...second])];
    return {sheets,both:first.length>0 && second.length>0};
  }
  // Trace the gap between the two wires. Only the rear wire can pass under paper.
  const rear=new Path2D('M14 68 L71 11 L81 25 L75 34 L49 62 L44 62 L38 69 L27 75 Z');
  function compose(sheets){
    const result=document.createElement('canvas');
    result.width=item.bitmap.width;result.height=item.bitmap.height;
    const ctx=result.getContext('2d');
    ctx.drawImage(item.bitmap,0,0);
    ctx.scale(result.width/item.w,result.height/item.h);
    ctx.clip(rear);
    ctx.globalCompositeOperation='destination-out';
    for(const sheet of sheets){
      const center=H.localPoint(item,sheet),scale=sheet.size/item.size;
      ctx.save();
      ctx.translate(center.x,center.y);
      ctx.rotate(sheet.angle-item.angle);
      ctx.scale(scale,scale);
      ctx.translate(-sheet.w/2,-sheet.h/2);
      ctx.fill(sheet.path,'evenodd');
      ctx.restore();
    }
    return {bitmap:result,outline:item.hit,shadow:{height:.18,blur:2.8,color:'#240900a8'}};
  }
  const item=piece('clip','回形针 · 用内圈夹住边缘',96,99,clipShape,(c,a)=>{
    c.drawImage(a.original,-839,-749);
    c.strokeStyle='#ffe4a0'; c.lineWidth=1.35;
    c.stroke(new Path2D('M51 61 L86 23 Q94 14 86 8 Q78 1 69 8 L9 70 Q1 79 8 87 Q16 95 26 85 L70 37 Q77 28 71 24 Q66 20 60 27 L29 61 Q26 67 30 68 Q36 70 41 63'));
  },{
    assets:{original:'art/original.webp'},
    hit:new Path2D('M0 79L76 0H96V20L20 99H0Z'),
    group:'clips',properties:H.portable,compose,
    interact(p,ctx){
      const joined=ctx.joined();
      function fasten(sheets){
        const total=ctx.join(sheets);
        ctx.say(joined?`又夹住 ${sheets.length} 件 · 共 ${total} 件`:`已夹住 ${total} 件 · 点回形针松开`);
      }
      return {
        probe:bends,
        hint:joined?'回形针 · 拖到纸边继续夹，点一下松开':'回形针 · 两端都能夹，点一下夹住',
        tap(){
          if(joined){
            ctx.edit(ctx.detach);
            ctx.say('已松开 · 再点回形针夹住');
            return;
          }
          const {sheets}=caught(ctx.probe(bends),ctx.canJoin);
          if(!sheets.length){ctx.say(tip);return;}
          ctx.edit(()=>fasten(sheets));
        },
        preview(contact){
          const {sheets,both}=caught(contact,ctx.canJoin);
          if(!sheets.length)return '';
          if(joined)return `松手再夹 ${sheets.length} 件`;
          return both?`两端共夹 ${sheets.length} 件`:`松手夹住 ${sheets.length} 件`;
        },
        drop(contact){
          const {sheets}=caught(contact,ctx.canJoin);
          if(sheets.length)fasten(sheets);
          else if(!joined)ctx.say(tip);
        }
      };
    }
  });
})();
