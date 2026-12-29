const assert=require('node:assert/strict');
const requests=[];
global.window=global;
global.Image=class {
  decode(){requests.push(this.src);return Promise.resolve();}
};
global.document={createElement:()=>({getContext:()=>({scale(){},clip(){}})})};
global.Hall={};
require('../core/art');
(async()=>{
  const seen=[];
  const piece=src=>({w:1,h:1,assets:{face:src,stock:'shared'},
    paint(c,art){seen.push(art);}
  });
  const first=piece('one'),second=piece('two');
  await Hall.prepare([first]);
  assert.deepEqual(requests,['one','shared']);
  const background=await Hall.prepare([second,first],{background:'shared'});
  assert.deepEqual(requests,['one','shared','two']);
  assert.equal(seen[0].stock,background.background);
  assert.equal(seen[0].face,seen[2].face);
  assert.notEqual(seen[0].face,seen[1].face);
  assert.deepEqual(Object.keys(background),['background']);
  console.log('Hall OK: isolated artwork scopes and shared decode.');
})();
