(() => {
  'use strict';
  const H=window.Hall,label=H.inkLabel,cap=H.inkCap;
  const bottle=new Image();
  bottle.src=new URL('bottle.webp',document.currentScript.src);

  // Keep the silhouette, printed label and pointer in the same source frame.
  const x=144,y=55,scale=6,w=136,h=220;
  const outline=new Path2D(cap.edge+
    'Q745 283 723 292 L724 316 Q726 346 761 358 L841 393 Q872 408 901 441 '+
    'L944 493 Q958 510 952 534 L814 1323 Q809 1367 771 1368 L331 1368 '+
    'Q293 1366 287 1323 L152 534 Q146 510 161 493 L206 438 Q231 408 268 390 '+
    'L348 356 Q381 341 382 316 L382 292 Q360 283 370 264Z');
  const frame=new DOMMatrix().scale(1/scale).translate(-x,-y);
  function local(path){
    const result=new Path2D();result.addPath(path,frame);return result;
  }
  const tag=label.bounds;
  const path=local(outline),paper=local(label.outline);
  const item=H.shapes.piece('ink','墨水 · '+label.title,w,h,path,c=>{
    c.transform(frame.a,frame.b,frame.c,frame.d,frame.e,frame.f);
    // Only the glass below the screw joint belongs to the bottle body.
    const height=bottle.naturalHeight-cap.seam;
    c.drawImage(bottle,0,cap.seam,bottle.naturalWidth,height,0,cap.seam,bottle.naturalWidth,height);
    cap.paint(c,bottle);
  },{
    ready:Promise.all([bottle.decode(),label.ready]),properties:H.portable,detail:1.9,
    shadow:{
      rest:{height:1.4,blur:11,color:'#1e0905b0'},
      raised:{height:2.8,blur:22,color:'#1e090589'},
      draw(c){c.fill(path);}
    },
    drawRelief(c,angle){
      // Draw into each view at its own scale, before the paper's stamp marks.
      label.paint(c,frame);
      if(this.state.pages?.label?.length)H.drawMarks(c,paperSurface,paper,angle);
    },
    activationPoint(){return frame.transformPoint({x:tag.x+tag.w/2,y:tag.y+tag.h/2});},
    interact(p,ctx){
      const surface=H.surfaceAt(item,p);
      if(label.href && surface===paperSurface){
        return {cursor:'pointer',hint:'访问 '+label.title,tap:()=>H.followLink({href:label.href})};
      }
      return {hint:surface===lid?'墨水瓶盖':null,tap:()=>ctx.edit(ctx.raise)};
    }
  });
  const paperSurface=H.surface(item,'label',{properties:{stampable:true}});
  const lid={};
  item.regions=[{path:paper,surface:paperSurface},{path:local(cap.outline),surface:lid}];
})();
