(() => {
  'use strict';
  const H=window.Hall;
  const {cut}=H.shapes;
  const item=cut('stamp','雨云印章 · 盖章',1179,518,222,253,
    'M1181 694 L1189 638 Q1190 629 1199 622 L1214 606 Q1220 600 1227 601 L1263 617 Q1273 609 1287 611 Q1297 594 1295 571 C1294 513 1366 501 1390 552 Q1407 592 1360 617 Q1334 629 1330 646 L1332 658 Q1351 665 1345 691 L1340 716 Q1339 724 1330 738 L1311 764 Q1305 771 1290 766 L1188 708 Q1181 703 1181 694Z',{
      properties:H.portable,state:{ink:1},
      legacy:data=>Number.isFinite(data?.ink)?{ink:data.ink}:{},
      interact(p,ctx){
        return {
          tap:()=>ctx.activate(seal),
          accepts:seal.accepts,
          drop({hit}){
            if(!seal.accepts(hit))return;
            seal.apply(hit,ctx);
            if(!hit.surface.inkwell)ctx.say('已盖章 · 移开印章查看');
          }
        };
      }
    });
  const seal={
    owner:item,name:'印章',usage:'点纸面盖章',
    angle:()=>item.angle-.22,
    cursor:c=>H.seal(c,{x:0,y:0,angle:0,size:1,ink:.6}),
    accepts:hit=>!!(hit?.surface.stamp || hit?.surface.inkwell),
    refill(ctx){
      item.state.ink=1;
      ctx.activate(seal);
      ctx.say('已蘸上朱砂印泥');
    },
    apply({surface,point,angle,scale},ctx){
      if(surface.inkwell)return this.refill(ctx);
      surface.stamp(point,{size:scale,angle:this.angle()-angle,ink:item.state.ink});
      item.state.ink=Math.max(.32,item.state.ink-.085);
      if(item.state.ink===.32)ctx.say('印迹变浅了，点印泥盒补色');
    }
  };
  item.tools=[seal];
})();
