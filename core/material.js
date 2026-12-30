// A material supplies defaults. The object still decides which contacts it accepts.
(() => {
  'use strict';
  const materials=new Map();
  Hall.defineMaterial=(id,response)=>{
    if(!id || materials.has(id))throw Error('Missing or duplicate material: '+id);
    materials.set(id,Object.freeze({id,...response}));
  };
  Hall.material=(id='paper')=>{
    if(!materials.has(id))throw Error('Unknown material: '+id);
    return materials.get(id);
  };
})();
