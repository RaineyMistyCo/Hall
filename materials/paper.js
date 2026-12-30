(() => {
  'use strict';
  Hall.defineMaterial('paper',{
    impression:'stamp',rate:.15,absorbed:'blot',
    pickup(level){
      const share=level*.55;
      return level-share<.05?level:share;
    }
  });

  // Both canvas and HTML repeat the same two tiles at two samples per paper
  // pixel. Grain belongs to the stock, independent of the size of the cut.
  const stocks={
    plain:{name:'普通纸',rgb:[250,239,215],seed:91,tooth:1},
    card:{name:'厚卡纸',rgb:[248,228,196],seed:175,tooth:1.45}
  };
  const size=512;
  function texture(stock){
    if(stock.tile)return stock.tile;
    let seed=stock.seed;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const c=canvas.getContext('2d'),pixels=c.createImageData(size,size);
    const grain=new Float32Array(size*size);
    // Wrap the low-frequency variations at both edges of the repeat.
    for(const step of [2,8,32]){
      const n=size/step,noise=Float32Array.from({length:n*n},()=>random()-.5);
      const sample=(x,y)=>noise[(y%n)*n+x%n];
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const u=Math.floor(x/step),v=Math.floor(y/step),a=x%step/step,b=y%step/step;
        grain[y*size+x]+=((1-a)*sample(u,v)+a*sample(u+1,v))*(1-b)+
          ((1-a)*sample(u,v+1)+a*sample(u+1,v+1))*b;
      }
    }
    for(let i=0;i<grain.length;i++){
      const d=((random()-.5)*10+grain[i]*6)*stock.tooth;
      for(let j=0;j<3;j++)pixels.data[i*4+j]=stock.rgb[j]+d;
      pixels.data[i*4+3]=255;
    }
    c.putImageData(pixels,0,0);
    c.lineWidth=.85;
    for(let i=0;i<3400;i++){
      const x=random()*size,y=random()*size,length=(2+random()*6)*stock.tooth;
      c.strokeStyle=i%2?'#79431329':'#fffffca1';
      c.beginPath();c.moveTo(x,y);c.lineTo(x+length,y+(random()-.5)*length);c.stroke();
    }
    return stock.tile=canvas;
  }
  // Some mobile canvas backends silently skip drawImage with a filter and
  // multiply together. Composite in strips on touch devices and on engines
  // without canvas filters. Keep the target's existing clip and opacity.
  function printInk(c,filter,image,rect){
    const {width,height}=c.canvas;
    const strip=document.createElement('canvas');
    strip.width=width;strip.height=Math.min(192,height);
    const ctx=strip.getContext('2d',{willReadFrequently:true});
    if(!ctx)return false;
    const percent=(op,fallback)=>{
      const match=filter.match(new RegExp(op+'\\((\\d+)%\\)'));
      return match?Number(match[1])/100:fallback;
    };
    const bright=percent('brightness',1),contrast=percent('contrast',1);
    const scale=bright*contrast,offset=127.5*bright*(1-contrast);
    const saturation=percent('saturate',1)*(1-percent('grayscale',0));
    const sepia=percent('sepia',0);
    const m=c.getTransform();
    try{
      ctx.imageSmoothingQuality=c.imageSmoothingQuality;
      c.resetTransform();
      c.globalCompositeOperation='source-over';
      for(let y=0;y<height;y+=strip.height){
        const h=Math.min(strip.height,height-y);
        ctx.resetTransform();
        ctx.clearRect(0,0,width,h);
        ctx.setTransform(m.a,m.b,m.c,m.d,m.e,m.f-y);
        ctx.drawImage(image,...rect);
        const pixels=ctx.getImageData(0,0,width,h),data=pixels.data;
        const paper=c.getImageData(0,y,width,h).data;
        for(let i=0;i<data.length;i+=4){
          if(!data[i+3])continue;
          let r=data[i],g=data[i+1],b=data[i+2];
          if(saturation!==1){
            const gray=(.213*r+.715*g+.072*b)*(1-saturation);
            r=r*saturation+gray;g=g*saturation+gray;b=b*saturation+gray;
          }
          // The sepia engraving is greyscale before toning.
          if(sepia){r*=1+.351*sepia;g*=1+.203*sepia;b*=1-.063*sepia;}
          data[i]=Math.min(255,r*scale+offset)*paper[i]/255;
          data[i+1]=Math.min(255,g*scale+offset)*paper[i+1]/255;
          data[i+2]=Math.min(255,b*scale+offset)*paper[i+2]/255;
        }
        ctx.putImageData(pixels,0,0);
        c.drawImage(strip,0,0,width,h,0,y,width,h);
      }
      return true;
    }catch(error){
      // file: previews may prohibit pixel reads. Retain the illustration.
      if(error.name!=='SecurityError')throw error;
      return false;
    }finally{
      c.setTransform(m);
      strip.width=strip.height=0;
    }
  }
  Hall.stock=Object.freeze({
    name:kind=>stocks[kind].name,
    paint(c,kind,w,h){
      c.save();
      c.scale(.5,.5);
      c.fillStyle=c.createPattern(texture(stocks[kind]),'repeat');
      c.fillRect(0,0,2*w,2*h);
      c.restore();
    },
    background(kind){
      const stock=stocks[kind];
      return stock.css??='url('+texture(stock).toDataURL()+') left top / '+size/2+'px repeat';
    },
    // Lift the scanned ground before printing linework on the common stock.
    ink(c,filter,image,...rect){
      const debug=Hall.textureDebug;
      const compatible=debug?.compatible??(navigator.maxTouchPoints>0||!('filter' in c));
      const check=debug?.begin(c,image,rect,compatible);
      c.save();
      try{
        if(compatible){
          if(printInk(c,filter,image,rect))return;
        }else{
          c.globalCompositeOperation='multiply';
          c.filter=filter;
        }
        c.drawImage(image,...rect);
      }finally{c.restore();check?.();}
    }
  });
})();
