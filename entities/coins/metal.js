// The engraving turns with the coin. The bevel and edge catch light in desk space.
(() => {
  'use strict';
  const diameter=96,center=diameter/2,r=center-2;
  function metal([dark,shade,mid,light]){
    // Project the visible half of a cylinder towards +x. The reeds bunch
    // together naturally near the two tangents.
    function edge(c,rx,depth){
      if(depth<.05)return;
      c.save();
      const g=c.createLinearGradient(0,-r,0,r);
      for(const [t,col] of [[0,dark],[.16,mid],[.28,light],[.45,shade],[.73,mid],[1,dark]])
        g.addColorStop(t,col);
      c.beginPath();
      c.ellipse(depth,0,rx,r,0,-Math.PI/2,Math.PI/2);
      c.ellipse(0,0,rx,r,0,Math.PI/2,-Math.PI/2,true);
      c.closePath();c.fillStyle=g;c.fill();
      c.lineWidth=.65;c.strokeStyle=dark;c.stroke();
      c.beginPath();
      for(let i=-30;i<=30;i++){
        const a=i*Math.PI/62,x=rx*Math.cos(a),y=r*Math.sin(a);
        c.moveTo(x,y);c.lineTo(x+depth,y);
      }
      c.globalAlpha=.8;c.stroke();
      c.translate(0,.65);c.strokeStyle=light;c.globalAlpha=.45;c.stroke();
      c.restore();
    }
    function finishFace(c,tilt){
      c.save();c.rotate(Math.PI/2);edge(c,r,2.4*(1-tilt));c.restore();
      const g=c.createLinearGradient(-25,-40,25,40);
      for(const [t,col] of [[0,light],[.27,mid],[.5,shade],[.77,light],[1,shade]])
        g.addColorStop(t,col);
      c.beginPath();c.arc(0,0,r,0,Math.PI*2);
      c.strokeStyle=dark;c.lineWidth=2.5;c.stroke();
      c.strokeStyle=g;c.lineWidth=1.35;c.stroke();
      c.clip();
      c.fillStyle=g;c.globalAlpha=.08;c.fillRect(-r,-r,2*r,2*r);
    }
    function drawRelief(c,angle){
      c.save();c.translate(center,center);c.rotate(-angle);
      finishFace(c,0);c.restore();
    }

    // Give both motions the same rigid disc, including the changing side
    // of the exposed rim on every half-turn.
    function disc(c,coin,phase){
      const a=Math.PI*phase,sin=Math.sin(a),cos=Math.cos(a);
      const tilt=Math.abs(sin),width=Math.abs(cos),depth=6*tilt;
      const sign=sin*cos>0?-1:1;
      c.translate(-sign*depth/2,0);
      c.save();c.scale(sign,1);edge(c,r*width,depth);c.restore();
      if(width>.001){
        c.scale(width,1);
        c.save();c.rotate(coin.angle);
        c.drawImage(cos>0?coin.bitmap:coin.backBitmap,-center,-center,diameter,diameter);
        c.restore();
        finishFace(c,tilt);
      }
      return width;
    }

    let turn;
    function stop(){
      if(!turn)return;
      cancelAnimationFrame(turn.frame);
      turn.cleanup();
      turn=null;
    }
    function animate(coin,face,shadow,factor,motion){
      stop();
      const layer=face.cloneNode(),c=layer.getContext('2d');
      const matrix=face.getContext('2d').getTransform();
      // Compress across the desk's horizontal axis, after its light offset.
      const pose=x=>`rotate(${-coin.angle}rad) scaleX(${x}) rotate(${coin.angle}rad)`;
      const projection=shadow.animate({transform:[pose(1),pose(.38)]},
        {duration:1000,composite:'add',fill:'both'});
      projection.pause();
      turn=motion;
      turn.cleanup=()=>{
        layer.remove();face.hidden=false;projection.cancel();
        shadow.style.opacity=shadow.style.filter='';
      };
      face.after(layer);face.hidden=true;
      const start=performance.now();
      const draw=now=>{
        if(!motion.step(Math.max(0,now-start))){stop();return;}
        const {phase,height,air}=motion;
        // Translate the whole temporary canvas so a high toss is never
        // cropped by the small padding reserved for an ordinary flip.
        const dy=-height*factor;
        layer.style.transform=`translate(${dy*Math.sin(coin.angle)}px,${dy*Math.cos(coin.angle)}px) scale(${1+.36*air})`;
        c.resetTransform();c.clearRect(0,0,layer.width,layer.height);
        c.save();c.setTransform(matrix);c.translate(center,center);
        c.rotate(-coin.angle);
        const width=disc(c,coin,phase);
        c.restore();
        projection.currentTime=1000*(1-width);
        shadow.style.opacity=(1-.68*Math.abs(Math.sin(Math.PI*phase)))*(1-.77*air);
        if(air)shadow.style.filter=`blur(${7*air*factor}px)`;
        motion.frame=requestAnimationFrame(draw);
      };
      draw(start);
    }
    function flip(face,shadow,back,factor){
      if(turn && !turn.flight){turn.to=Number(back);return;}
      let t=back?0:1,last=0;
      animate(this,face,shadow,factor,{
        to:Number(back),air:0,
        step(ms){
          const d=(ms-last)/360;
          last=ms;
          t=this.to?Math.min(1,t+d):Math.max(0,t-d);
          this.phase=t*t*(3-2*t);
          this.height=12*Math.sin(Math.PI*this.phase);
          return t!==this.to;
        }
      });
    }
    function toss(face,shadow,back,factor,from){
      // Continue from the exact angle shown when the second tap arrived.
      // Even half-turns show the portrait and odd ones show the emblem.
      const start=turn?.phase ?? Number(from),lift=turn?.height ?? 0;
      const direction=turn?(turn.to?1:-1):(from?-1:1);
      const end=direction*6+Number(back),flight=740;
      animate(this,face,shadow,factor,{
        flight:true,air:0,
        step(ms){
          if(ms<flight){
            const t=ms/flight;
            this.phase=start+(end-start)*t;
            this.air=4*t*(1-t);
            this.height=lift*(1-t)+138*this.air;
          }else{
            // Two shorter rebounds, with no additional change of side.
            const dt=ms-flight;
            if(dt>=240)return false;
            const first=dt<160,t=first?dt/160:(dt-160)/80;
            const arc=4*t*(1-t);
            this.phase=end+direction*(first ? .135 : -.05)*arc;
            this.air=(first ? .09 : .0225)*arc;
            this.height=138*this.air;
          }
          return true;
        }
      });
    }
    return {drawRelief,flip,toss,stop,flying:()=>!!turn?.flight};
  }
  Hall.coin={diameter,metal};
})();
