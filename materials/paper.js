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
      c.save();
      c.globalCompositeOperation='multiply';
      c.filter=filter;
      c.drawImage(image,...rect);
      c.restore();
    }
  });
})();
