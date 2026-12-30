(() => {
  'use strict';
  const H=window.Hall;
  // Pre-capacity saves use the original paper and metal pickup rates.
  const oldRates={paper:.30,metal:.22};
  H.ink={
    cutoff:.10,
    density(mark){
      const full=mark.capacity ?? (mark.kind?oldRates[mark.kind]*(mark.area??1):1);
      return H.clamp(mark.ink/full,0,1);
    },
    validPrint:m=>[m.x,m.y,m.size,m.angle,m.ink].every(Number.isFinite) &&
      (m.capacity===undefined || (Number.isFinite(m.capacity) && m.capacity>0)) &&
      (m.area===undefined || (Number.isFinite(m.area) && m.area>0 && m.area<=1)) &&
      (!m.mask || (Number.isFinite(m.mask.n) && m.mask.n>0 && Array.isArray(m.mask.spans) &&
        m.mask.spans.length%3===0 && m.mask.spans.every(Number.isFinite))),
    validDrops:drops=>Array.isArray(drops) && drops.every(d=>
      Array.isArray(d) && d.length===4 && d.every(Number.isFinite) && d[2]>0 && d[3]>=0 && d[3]<=1),
    deposit(surface,mark){
      if(surface.routePrint)surface.routePrint(mark);
      else surface.addMark(mark);
    }
  };

  // The back's origin, angle and parity reflect together around the vertical axis.
  H.properties.absorbent=sheet=>{
    H.markSurface(sheet);
    const {pickup,absorbed}=sheet.material;
    if(!pickup || !absorbed)throw Error('Material cannot absorb ink: '+sheet.material.id);
    sheet.absorb={
      pickup,
      receive(source,mark,drops,ink){
        const center=H.localPoint(sheet,H.globalPoint(source,mark));
        H.ink.deposit(sheet,{
          type:absorbed,x:sheet.w-center.x,y:center.y,design:mark.design,ink,drops,
          ...(mark.mask && {mask:mark.mask}),
          back:!sheet.state.reverse,mirrored:!mark.mirrored,
          size:mark.size*source.size/sheet.size,
          angle:sheet.angle-source.angle-mark.angle
        });
      }
    };
  };
  H.properties.wetInk=(surface,{recessArea})=>{
    H.markSurface(surface);
    surface.transferTo=(source,path,above,members)=>{
      if(members && !members.some(m=>m.absorb))return;
      // A wide sheet bridges the rim. Compare whole footprints in desk units,
      // never just the overlapping patch or a rotated bounding rectangle.
      const maxArea=recessArea && recessArea*source.size**2*1.15;
      const contact=maxArea?point=>{
        const sheet=above(point);
        if(sheet && sheet.w*sheet.h*sheet.size**2<=maxArea)return sheet;
      }:above;
      surface.editMarks((type,mark)=>type?.transfer?.(mark,source,path,contact));
    };
  };
})();
