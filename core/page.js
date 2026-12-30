// A finished page, in author coordinates. Shared by preflight, proofs and the
// desk. Neither the size of a bitmap nor a particular sheet defines a page.
(() => {
  'use strict';
  function rect(value,label){
    if(!Array.isArray(value)||value.length!==4||!value.every(Number.isFinite)||value[2]<=0||value[3]<=0)
      throw Error(label+' — invalid rectangle');
    return Object.freeze([...value]);
  }
  function intersection([x,y,w,h],[u,v,a,b]){
    const left=Math.max(x,u),top=Math.max(y,v);
    const right=Math.min(x+w,u+a),bottom=Math.min(y+h,v+b);
    if(left>=right||top>=bottom)return null;
    if(left===x&&top===y&&right===x+w&&bottom===y+h)return [x,y,w,h];
    return [left,top,right-left,bottom-top];
  }
  // The same affine map moves ink, link boxes and proof guides.
  function project(box,[x,y,w,h],[u,v,a,b]){
    const [l,t,width,height]=box;
    return [u+(l-x)*(a/w),v+(t-y)*(b/h),width*(a/w),height*(b/h)];
  }

  class Page {
    constructor(id,{width,height,links=[],description='',data={},file,html,css}){
      if(typeof id!=='string'||!id||![width,height].every(n=>Number.isFinite(n)&&n>0))
        throw Error(id+' — invalid page');
      this.id=id;
      this.width=width;
      this.height=height;
      this.links=Object.freeze(links.map(link=>Object.freeze({...link,rect:rect(link.rect,id+' link')})));
      this.description=description;
      this.data=Object.freeze({...data});
      if(html!==undefined)Object.assign(this,{html,css});
      else if(file)this.file=file;
      Object.freeze(this);
    }

    // Source and target are logical rectangles. A spread needs one Page and
    // two placements. A target may bleed past the physical trim.
    place({source=[0,0,this.width,this.height],target}={},bounds){
      if(this.html!==undefined)throw Error(this.id+' — HTML cannot be printed on a fixed sheet');
      const from=rect(source,this.id+' source');
      const [x,y,w,h]=from;
      if(x<0||y<0||x+w>this.width||y+h>this.height)throw Error(this.id+' — source outside page');
      const to=rect(target===undefined?[0,0,w,h]:target,this.id+' target');
      const visible=intersection(to,[0,0,bounds.width,bounds.height]);
      if(!visible)throw Error(this.id+' — outside paper');
      return new Placement(this,project(visible,to,from),visible);
    }
  }

  class Placement {
    constructor(page,source,target){
      this.page=page;
      this.source=Object.freeze(source);
      this.target=Object.freeze(target);
      this.links=Object.freeze(page.links.flatMap(link=>{
        const box=this.project(link.rect);
        return box?[Object.freeze({...link,rect:Object.freeze(box)})]:[];
      }));
      Object.freeze(this);
    }
    clip(box){return intersection(box,this.source);}
    project(box){
      const clipped=this.clip(box);
      return clipped&&project(clipped,this.source,this.target);
    }
    draw(c,image){
      const [x,y,w,h]=this.source;
      const {width,height}=this.page;
      if(x===0&&y===0&&w===width&&h===height)return c.drawImage(image,...this.target);
      const sx=(image.naturalWidth||image.width)/width,sy=(image.naturalHeight||image.height)/height;
      c.drawImage(image,x*sx,y*sy,w*sx,h*sy,...this.target);
    }
  }

  if(typeof module!=='undefined'&&module.exports)module.exports=Page;
  else window.Hall.Page=Page;
})();
