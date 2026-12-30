// Only data lives on a surface. A definition is shared by all marks of its type.
(() => {
  'use strict';
  const H=window.Hall,types=new Map();
  H.defineMark=(type,definition)=>{
    if(!type || types.has(type))throw Error('Missing or duplicate mark: '+type);
    if(typeof definition.validate!=='function' || typeof definition.draw!=='function')
      throw Error('Incomplete mark: '+type);
    types.set(type,Object.freeze({...definition,type}));
  };
  H.markType=mark=>types.get(mark.type);
  // Old saves have no type tag. Consult the owning material once on import.
  // One damaged record must not erase an otherwise legible page.
  H.readMarks=(records,material)=>{
    const marks=[];
    if(!Array.isArray(records))return marks;
    for(const m of records){
      if(!m || typeof m!=='object' || Array.isArray(m))continue;
      let def=H.markType(m);
      if(m.type===undefined){
        for(const candidate of types.values()){
          if(candidate.legacy?.(m,material)){def=candidate;break;}
        }
      }
      if(!def?.validate(m,material))continue;
      if(m.type)marks.push(m);
      else marks.push({...m,...def.migrate?.(m,material),type:def.type});
    }
    return marks;
  };
  H.drawMark=(ctx,mark,angle,region)=>{
    ctx.save();
    H.markType(mark)?.draw(ctx,mark,angle,region);
    ctx.restore();
  };
  H.drawMarks=(ctx,surface,path,angle=0,back=!!surface.state?.reverse)=>{
    if(!surface.marks?.length)return;
    ctx.save();
    if(path)ctx.clip(path);
    if(surface.drawMarks)surface.drawMarks(ctx,angle,!!back);
    else for(const mark of surface.marks)
      if(!!mark.back===!!back)H.drawMark(ctx,mark,angle);
    ctx.restore();
  };
  // Keep append state local to the canvas that received the previous frame.
  // Edits, changed faces and moving light all require a full repaint.
  const tails=new WeakMap();
  H.appendMark=(ctx,item,incremental)=>{
    const surface=item.surface,marks=surface.marks,mark=marks?.at(-1);
    const type=mark && H.markType(mark),previous=tails.get(ctx);
    if(!type?.tail || !!mark.back!==!!surface.state?.reverse){tails.delete(ctx);return false;}
    const length=type.tail?.(mark);
    tails.set(ctx,{mark,length,surface,angle:item.angle});
    if(!incremental || previous?.surface!==surface || previous.angle!==item.angle)return false;
    if(previous.mark!==mark || !(length>previous.length) || !type.append)return false;
    ctx.save();
    ctx.clip(item.path);
    type.append(ctx,mark,previous.length);
    ctx.restore();
    return true;
  };
  H.marksNeedLight=(marks,back)=>marks.some(m=>
    (back===undefined || !!m.back===back) && H.markType(m)?.relight);
})();
