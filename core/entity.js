// One persistent instance, one visual root and one serializable state per object.
// The desktop owns the transform outside the root. Views may move the root intact.
(() => {
  'use strict';
  const H=window.Hall={entities:new Map(), properties:Object.create(null)};
  H.entity=spec=>{
    if(!spec.id || H.entities.has(spec.id))throw Error('Duplicate or missing id: '+spec.id);
    const element=spec.element || document.createElement('div');
    element.dataset.entity=spec.id;
    const face=document.createElement('canvas');
    element.append(face);
    const initial=structuredClone({marks:[],...spec.state});
    const item={...spec,element,face,properties:{},revision:0,
      reset(state={}) {
        this.state={...structuredClone(initial),...state};
        this.revision++;
      },
      invalidate(){this.revision++;},
      get marks(){return this.state.marks;},
      get surface(){return this.page?.() || this;}
    };
    item.reset();
    H.bind(item,spec.properties || {});
    H.entities.set(item.id,item);
    return item;
  };
  H.bind=(target,properties)=>{
    for(const [key,option] of Object.entries(properties)){
      if(!option)continue;
      const apply=H.properties[key];
      if(!apply)throw Error('Unknown property: '+key);
      target.properties[key]=option;
      apply(target,option);
    }
    return target;
  };
  // A bound page keeps its identity across undo, which replaces only the data.
  H.page=(owner,key,properties)=>H.bind({
    properties:{},
    invalidate:()=>owner.invalidate(),
    get marks(){
      const pages=owner.state.pages??={};
      return pages[key]??=[];
    }
  },properties);
  H.clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
})();
