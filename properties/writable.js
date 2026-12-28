(() => {
  'use strict';
  Hall.properties.writable=(surface,options)=>{
    // A stroke can leave the surface and re-enter without joining across a gap.
    surface.write=(width)=>{
      let line;
      return point=>{
        if(!point){line=null;return;}
        if(!line){
          line={points:[],width:options.width??width,back:!!surface.state?.reverse};
          surface.marks.push(line);
        }
        const a=line.points;
        if(!a.length || Math.hypot(point.x-a.at(-2),point.y-a.at(-1))>1.4){
          a.push(Math.round(point.x*10)/10,Math.round(point.y*10)/10);
          surface.invalidate();
        }
      };
    };
  };
})();
