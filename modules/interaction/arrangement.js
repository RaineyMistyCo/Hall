// Reproject stored positions onto the current composition. No DOM events or storage here.
(() => {
  'use strict';
  const H=window.Hall;
  const ids=Object.keys(H.objects);
  H.arrangement=(desk)=>{
    const find=id=>desk.items.find(i=>i.id===id);
    function snapshot() {
      const {bundle,ink}=desk;
      const {base,width,height}=desk.layout;
      const clip=bundle.length && find('clip');
      return JSON.stringify({bundle,ink,items:desk.items.map(i=>({
        id:i.id,dx:(i.x-base[i.id].x)/width,dy:(i.y-base[i.id].y)/height,
        joint:clip && i.paper && bundle.includes(i.id) ? H.localPoint(i,clip) : undefined,
        turn:i.angle-base[i.id].angle,marks:i.marks,reverse:i.reverse
      }))});
    }
    function restore(data) {
      const {base,width,height}=desk.layout;
      const records=data?.items || Object.keys(base).map(id=>({id,marks:[],dx:0,dy:0,turn:0}));
      if(records.length!==ids.length || new Set(records.map(r=>r.id)).size!==ids.length) throw Error('object list');
      desk.items=records.map(({id,dx,dy,turn,marks,reverse})=>{
        if(!ids.includes(id)||![dx,dy,turn].every(Number.isFinite)||!Array.isArray(marks))throw Error('invalid pose');
        for(const m of marks) {
          if(m.points ? (!Array.isArray(m.points)|| !m.points.length||m.points.length%2||!m.points.every(Number.isFinite)||!Number.isFinite(m.width))
              : ![m.x,m.y,m.size,m.angle,m.ink].every(Number.isFinite))throw Error('invalid mark');
        }
        const pos=base[id];
        return {...H.objects[id],...pos,x:pos.x+dx*width,y:pos.y+dy*height,angle:pos.angle+turn,marks,reverse};
      });
      const bundle=desk.bundle=data?.bundle?.filter(id=>ids.includes(id)) || [];
      // Keep the same spot on each sheet under the clip, even across a change of orientation.
      for (const i of desk.items) {
        const m=Math.min(42,Math.min(i.w,i.h)*i.size/3);
        i.x=H.clamp(i.x,Math.min(m,base[i.id].x),Math.max(width-m,base[i.id].x));
        i.y=H.clamp(i.y,Math.min(m,base[i.id].y),Math.max(height-m,base[i.id].y));
      }
      for (const {id,joint} of records) {
        if(!bundle.includes(id) || !Number.isFinite(joint?.x) || !Number.isFinite(joint?.y))continue;
        const i=find(id),p=H.globalPoint(i,joint),clip=find('clip');
        i.x+=clip.x-p.x; i.y+=clip.y-p.y;
      }
      desk.ink=Number.isFinite(data?.ink)?data.ink:1;
    }
    function group(item) {
      return desk.bundle.includes(item.id) ? desk.items.filter(i=>desk.bundle.includes(i.id)) : [item];
    }
    function raise(item) {
      const g=group(item);
      desk.items=[...desk.items.filter(i=>!g.includes(i)),...g];
    }
    function move(item,x,y) {
      const g=group(item);
      let dx=x-item.x,dy=y-item.y;
      for(const i of g) {
        const m=Math.min(38,Math.min(i.w,i.h)*i.size*.28);
        dx=H.clamp(dx,Math.min(m-i.x,0),Math.max(desk.layout.width-m-i.x,0));
        dy=H.clamp(dy,Math.min(m-i.y,0),Math.max(desk.layout.height-m-i.y,0));
      }
      for(const i of g){i.x+=dx;i.y+=dy;}
    }
    function turn(item,radians){
      const cos=Math.cos(radians),sin=Math.sin(radians);
      for(const i of group(item)) {
        const dx=i.x-item.x,dy=i.y-item.y;
        i.x=item.x+dx*cos-dy*sin;
        i.y=item.y+dx*sin+dy*cos;
        i.angle+=radians;
      }
    }
    return {find,snapshot,restore,move,turn,raise};
  };
})();
