// helper: boot game, quiet camera
module.exports=(o={})=>{const v=require('./rig')({W:o.W||1600,H:o.H||1000,seed:5,...o});const log=console.warn;
v.run(`setVillageTime(${o.h||11},${o.m||0},0,[24,12]); player.x=0;player.z=12; for(let i=0;i<20;i++)simulate(1/20); tick(1/60); weather.snow=0.05;`);
v.run(`globalThis.QQ=(px,py,pz,lx,ly,lz,fov=40)=>{ camera.clearViewOffset(); camera.aspect=${(o.W||1600)/(o.H||1000)}; camera.fov=fov; camera.near=0.1; camera.updateProjectionMatrix(); camera.position.set(px,py,pz); camera.lookAt(lx,ly,lz); camera.updateMatrixWorld(true); cullCrowd(); updateLights(1,time); sun.target.position.set(lx,0,lz); sun.position.copy(sun.target.position).addScaledVector(SUN_DIR,120); renderer.shadowMap.needsUpdate=true; renderer.render(scene,camera); return JSON.stringify(renderer.info.render); }`);
return v;};
