(() => {
  'use strict';
  const H=window.Hall;
  const {piece}=H.shapes;
  const tip='对齐至少两张纸的边缘，双弯朝里，单弯留在外面';
  const clip = new Path2D('M891 812 L926 774 Q935 763 926 755 Q917 746 906 755 L846 817 Q837 828 846 838 Q856 848 867 836 L911 787 Q920 775 912 770 Q905 765 897 774 L866 808 Q862 817 868 819 Q876 822 882 814 L880 810 Q874 818 870 815 Q868 812 871 808 L901 777 Q908 770 912 776 Q915 781 907 788 L863 833 Q854 841 848 834 Q842 828 850 820 L910 758 Q918 752 924 759 Q930 765 923 772 L888 810 Z');
  const clipShape=new Path2D();
  clipShape.addPath(clip,new DOMMatrix().translate(-839,-749));
  // In the illustration the two nested loops lead towards the upper right.
  // Both sides of the jaws must be on the sheet, both sides of the heel off it.
  const nose={x:66,y:30};
  const jaws=[{x:55,y:23},{x:74,y:42}],heel=[{x:10,y:74},{x:24,y:88}];
  function caught({below}){
    const world=p=>H.globalPoint(item,p);
    const inside=jaws.map(world),outside=heel.map(world);
    // Work down from the exposed edge. A covered stack cannot be reached
    // through a book or through the middle of a larger sheet.
    let start=below.length;
    while(start){
      const sheet=below[start-1];
      if(!sheet.properties.flat || !inside.every(p=>H.contains(sheet,p)) ||
         outside.some(p=>H.contains(sheet,p)))break;
      start--;
    }
    return below.slice(start);
  }
  // Trace the gap between the two wires. Only the rear wire can pass under paper.
  const rear=new Path2D('M9 73 L71 11 L81 25 L75 34 L49 62 L51 66 L26 90 Z');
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
  const item=piece('clip','回形针 · 从纸边夹入',96,99,clipShape,(c,a)=>{
    c.drawImage(a.original,-839,-749);
    c.strokeStyle='#ffe4a0'; c.lineWidth=1.35;
    c.stroke(new Path2D('M51 61 L86 23 Q94 14 86 8 Q78 1 69 8 L9 70 Q1 79 8 87 Q16 95 26 85 L70 37 Q77 28 71 24 Q66 20 60 27 L29 61 Q26 67 30 68 Q36 70 41 63'));
  },{
    hit:new Path2D('M0 79L76 0H96V20L20 99H0Z'),
    group:'clips',properties:H.portable,compose,
    interact(p,ctx){
      if(ctx.joined())return {
        hint:'回形针 · 拖动整叠，点一下松开',
        tap(){
          ctx.edit(ctx.detach);
          ctx.say('已松开回形针');
        }
      };
      return {
        probe:nose,
        hint:'回形针 · 双弯朝纸内，单弯留在外面',
        tap:()=>ctx.say(tip),
        preview(contact){
          const count=caught(contact).length;
          return count>=2?`松手夹住 ${count} 张`:'';
        },
        drop(contact){
          const sheets=caught(contact);
          if(sheets.length<2){ctx.say(tip);return;}
          ctx.join(sheets);
          ctx.say(`已夹住 ${sheets.length} 张 · 点回形针松开`);
        }
      };
    }
  });
})();
