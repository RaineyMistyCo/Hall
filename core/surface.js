(() => {
  'use strict';
  const H=window.Hall;
  // A simple entity is its own surface. Pages use the same operations but
  // resolve their list through the owner, even after a reset or restore.
  H.markSurface=(surface,bounds)=>{
    if(surface.addMark)return;
    surface.material=H.material(surface.material);
    if(!('marks' in surface)){
      Object.defineProperty(surface,'marks',{get(){return this.state.marks??=[];}});
      surface.addBehavior({
        serialize(state,record){
          record.marks=state.marks || [];
          delete state.marks;
        },
        deserialize(state,record){
          state.marks=H.readMarks(record.marks ?? state.marks,surface.material);
        }
      });
    }
    let cache;
    surface.clearMarkCache=()=>{cache=undefined;};
    surface.drawMarks=(ctx,angle,back)=>{
      cache??=H.createMarkCache(bounds);
      cache.draw(ctx,surface.marks,angle,back);
    };
    surface.addBehavior?.({beforeReset:surface.clearMarkCache});
    surface.addMark=mark=>{
      if(!H.markType(mark))throw Error('Unknown mark: '+mark.type);
      mark.back??=!!surface.state?.reverse;
      surface.marks.push(mark);
      surface.invalidate();
      return mark;
    };
    // Visit from top to bottom. Return the replacement, null for removal,
    // or undefined when the mark did not participate in this contact.
    surface.editMarks=visit=>{
      const marks=surface.marks,back=!!surface.state?.reverse;
      const oldCount=marks.length,changes=[];
      for(let i=marks.length-1;i>=0;i--){
        const mark=marks[i];
        if(!!mark.back!==back)continue;
        const next=visit(H.markType(mark),mark);
        if(next===undefined)continue;
        if(next===null)marks.splice(i,1);
        else marks[i]=next;
        changes.push({index:i,mark,next});
      }
      if(changes.length){
        cache?.edit(marks,back,oldCount,changes);
        if(!marks.length)surface.clearMarkCache();
        surface.invalidate();
      }
    };
    surface.needsRelight??=()=>H.marksNeedLight(surface.marks,!!surface.state?.reverse);
  };

  const surfaces=new WeakMap();
  H.properties.markPages=owner=>{
    if(surfaces.has(owner))return;
    const pages=new Map();
    surfaces.set(owner,pages);
    owner.addBehavior({
      beforeReset(){for(const page of pages.values())page.clearMarkCache();},
      deserialize(state){
        const saved=state.pages;
        delete state.pages;
        if(!saved || typeof saved!=='object' || Array.isArray(saved))return;
        for(const [key,records] of Object.entries(saved)){
          // Folded panels may not have been opened since startup.
          const material=pages.get(key)?.material ?? owner.material ?? H.material();
          const marks=H.readMarks(records,material);
          if(marks.length || (Array.isArray(records) && !records.length))
            (state.pages??=Object.create(null))[key]=marks;
        }
      }
    });
  };
  H.surface=(owner,key,{material,properties={},bounds}={})=>{
    H.properties.markPages(owner);
    const pages=surfaces.get(owner);
    if(pages.has(key))return pages.get(key);
    const surface={
      key,material,properties:{},
      invalidate:()=>owner.invalidate(),
      get marks(){
        const lists=owner.state.pages??=Object.create(null);
        return lists[key]??=[];
      }
    };
    H.markSurface(surface,bounds);
    pages.set(key,surface);
    return H.bind(surface,properties);
  };
})();
