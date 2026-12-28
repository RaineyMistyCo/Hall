// Grouping only changes the shelf presentation. A group never owns entity data.
(() => {
  'use strict';
  const groups={
    postcards:{name:'明信片',display:'collection',shape:'fan'},
    coins:{name:'硬币',display:'collection',shape:'round'},
    leaves:{name:'树叶',display:'collection',shape:'fan'},
    clips:{name:'回形针',display:'stack'}
  };
  Hall.pockets=items=>{
    const pockets=new Map();
    for(const item of items){
      const group=groups[item.group];
      const key=group?item.group:item.id;
      if(!pockets.has(key))pockets.set(key,{key,...group,members:[]});
      pockets.get(key).members.push(item);
    }
    return [...pockets.values()];
  };
})();
