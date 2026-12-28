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

    // A rigid disc turns about a vertical diameter. Exposed edge and face
    // width follow the sine and cosine of the same rotation.
    let turn;
    function flip(face,shadow,back){
      // A second tap (or undo) reverses the current turn in place.
      if(turn){turn.to=Number(back);return;}
      const layer=face.cloneNode(),c=layer.getContext('2d');
      const matrix=face.getContext('2d').getTransform();
      const duration=360;
      // Compress across the desk's horizontal axis, after its light offset.
      const pose=x=>`rotate(${-this.angle}rad) scaleX(${x}) rotate(${this.angle}rad)`;
      const projection=shadow.animate({transform:[pose(1),pose(.38)]},
        {duration,composite:'add',fill:'both'});
      projection.pause();
      let last=performance.now(),t=back?0:1;
      turn={to:Number(back)};
      face.after(layer);face.hidden=true;
      const draw=now=>{
        const step=Math.max(0,now-last)/duration;
        last=Math.max(now,last);
        t=turn.to?Math.min(1,t+step):Math.max(0,t-step);
        if(t===turn.to){
          layer.remove();face.hidden=false;
          projection.cancel();shadow.style.opacity='';
          turn=null;return;
        }
        const a=Math.PI*t*t*(3-2*t),lift=Math.sin(a),width=Math.abs(Math.cos(a));
        const sign=t<.5?-1:1,depth=6*lift;
        shadow.style.opacity=1-.68*lift;
        projection.currentTime=duration*(1-width);
        c.resetTransform();c.clearRect(0,0,layer.width,layer.height);
        c.save();c.setTransform(matrix);c.translate(center,center);
        c.rotate(-this.angle);c.translate(-sign*depth/2,-12*lift);
        c.save();c.scale(sign,1);edge(c,r*width,depth);c.restore();
        if(width>.001){
          c.scale(width,1);
          c.save();c.rotate(this.angle);
          c.drawImage(t<.5?this.bitmap:this.backBitmap,-center,-center,diameter,diameter);
          c.restore();
          finishFace(c,lift);
        }
        c.restore();
        requestAnimationFrame(draw);
      };
      draw(last);
    }
    return {drawRelief,flip};
  }
  Hall.coin={diameter,metal};
})();
