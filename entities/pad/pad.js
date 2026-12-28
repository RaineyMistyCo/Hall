(() => {
  'use strict';
  const H=window.Hall;
  const {cut}=H.shapes;
  cut('pad','朱砂印泥 · 蘸印',1345,557,327,370,
    'M1414 660 Q1414 649 1444 577 Q1451 552 1479 561 L1646 618 Q1675 627 1668 659 L1643 731 Q1639 744 1615 745 Q1633 755 1624 789 L1584 904 Q1578 933 1546 924 L1365 851 Q1338 839 1353 798 L1395 696 Q1404 679 1428 682 Q1414 673 1414 660Z',{
      properties:H.portable,inkwell:true,
      interact(p,ctx){
        return {tap(){
          const tool=ctx.tools().find(t=>t.refill);
          if(tool)ctx.edit(()=>tool.refill(ctx));
          else ctx.say('先从抽屉中取出印章');
        }};
      }
    });
})();
