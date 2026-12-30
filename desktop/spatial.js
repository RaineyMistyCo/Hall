(() => {
  'use strict';
  Hall.localPoint = (item,p) => {
    const dx=(p.x-item.x)/item.size, dy=(p.y-item.y)/item.size;
    const cos=Math.cos(item.angle),sin=Math.sin(item.angle);
    return {x:dx*cos+dy*sin+item.w/2,y:dy*cos-dx*sin+item.h/2};
  };
  Hall.globalPoint = (item,p) => {
    const dx=(p.x-item.w/2)*item.size,dy=(p.y-item.h/2)*item.size;
    return {x:item.x+dx*Math.cos(item.angle)-dy*Math.sin(item.angle),
            y:item.y+dy*Math.cos(item.angle)+dx*Math.sin(item.angle)};
  };
  // Authored pieces can overhang an edge, especially in portrait. Use the
  // same permitted centre range for dragging, rearranging and reloading.
  Hall.positionBounds=(item,{width,height,base})=>{
    const margin=Math.min(38,Math.min(item.w,item.h)*item.size*.28);
    const home=base[item.id];
    return {
      left:Math.min(margin,home?.x??margin),
      top:Math.min(margin,home?.y??margin),
      right:Math.max(width-margin,home?.x??0),
      bottom:Math.max(height-margin,home?.y??0)
    };
  };

  const ctx=document.createElement('canvas').getContext('2d');
  const visible=(item,x,y)=>!item.visibleMask || ctx.isPointInPath(item.visibleMask,x,y,'evenodd');
  // Regions are ordered front to back. The remaining body still occludes
  // objects below even if it has no interaction of its own.
  Hall.surfaceAt=(item,{x,y})=>item.regions?.find(r=>ctx.isPointInPath(r.path,x,y))?.surface || item.surface;
  Hall.covers=(item,point)=>{
    const {x,y}=Hall.localPoint(item,point);
    return x>=0 && y>=0 && x<=item.w && y<=item.h && visible(item,x,y) && ctx.isPointInPath(item.path,x,y,'evenodd');
  };
  Hall.contains=(item,point,extra=0)=>{
    const {x,y}=Hall.localPoint(item,point);
    if(x < -extra || y < -extra || x > item.w+extra || y > item.h+extra)return false;
    if(!visible(item,x,y))return false;
    const hit=item.hit || item.path;
    ctx.lineWidth=extra*2;
    return ctx.isPointInPath(hit,x,y) || (item.hit && ctx.isPointInPath(item.path,x,y)) ||
      (extra>0 && ctx.isPointInStroke(hit,x,y));
  };

  // Resolve a circular contact only at press time. Each point belongs to the
  // highest surface covering it. The saved spans are in the tool's rotating
  // local frame, so a sheet can be moved independently after the press.
  const n=256;
  const mask=document.createElement('canvas');
  mask.width=mask.height=n;
  const brush=mask.getContext('2d',{willReadFrequently:true});
  const circle=Hall.shapes.circle(n/2,n/2,n/2);
  brush.fill(circle);
  const diskArea=brush.getImageData(0,0,n,n).data.reduce((sum,a,i)=>sum+(i%4===3 && a>=128),0);
  Hall.diskContacts=(items,point,radius,angle)=>{
    const frame={x:point.x,y:point.y,w:n,h:n,size:2*radius/n,angle};
    const taken=new Uint8Array(n*n),contacts=[];
    for(let j=items.length-1;j>=0;j--){
      const item=items[j],p=Hall.localPoint(item,point),r=radius/item.size;
      if(p.x < -r || p.y < -r || p.x>item.w+r || p.y>item.h+r)continue;
      for(const region of item.regions || [])sample(item,region);
      sample(item,item);
    }
    return contacts;
    function sample(item,{path,surface}){
      const pos=Hall.localPoint(frame,item),scale=item.size/frame.size;
      brush.clearRect(0,0,n,n);
      brush.save();
      brush.clip(circle);
      brush.translate(pos.x,pos.y);brush.rotate(item.angle-angle);brush.scale(scale,scale);
      brush.translate(-item.w/2,-item.h/2);
      if(item.visibleMask)brush.clip(item.visibleMask,'evenodd');
      brush.fill(path,'evenodd');
      brush.restore();
      const data=brush.getImageData(0,0,n,n).data;
      let visible=0,obscured=false;
      for(let i=0;i<taken.length;i++){
        if(data[4*i+3]<128)continue;
        if(taken[i])obscured=true;
        else{taken[i]=1;visible++;continue;}
        data[4*i+3]=0;
      }
      if(!visible)return;
      const area=visible/diskArea;
      if(!obscured){contacts.push({item,surface,area});return;}
      // Only a partially hidden surface needs a mask; ordinary marks stay small.
      const spans=[];
      for(let y=0;y<n;y++){
        let x=0;
        while(x<n){
          if(data[(y*n+x)*4+3]<128){x++;continue;}
          const left=x++;
          while(x<n && data[(y*n+x)*4+3]>=128)x++;
          spans.push(y,left,x-left);
        }
      }
      contacts.push({item,surface,area,mask:{n,spans}});
    }
  };
})();
