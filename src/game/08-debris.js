// Renderer-only fragments. One draw call, with oldest pieces recycled during dense pickups.
function createStormDebris(THREE, scene) {
  const limit = 160, pool = Array.from({length:limit}, () => ({ life:0 }));
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), limit);
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)');
  mesh.name = 'Storm debris';
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.visible = false;
  mesh.count = 0;
  scene.add(mesh);
  // Reserve three broken shock rings in the same draw call as the splinters.
  const arcs = Array.from({length:12}, (_,i) => {
    const a = i*Math.PI/6;
    return {a,x:Math.sin(a),z:Math.cos(a)};
  });
  const waves = Array.from({length:3}, () => ({age:1}));
  const capacity = limit - waves.length*arcs.length;
  let cursor = 0, waveCursor = 0;
  function impact(x,z,radius,gold) {
    const wave = waves[waveCursor];
    waveCursor = (waveCursor+1)%waves.length;
    wave.x = x; wave.z = z; wave.radius = radius; wave.gold = gold; wave.age = 0;
  }
  // Width, wall height, depth, ridge rise and roof paint from 03-geometry.
  const buildings = {
    shed:[3,2.3,2.4,.9,0x8a8a84], house:[10,4.6,8,3,0x7d5a4e],
    bighouse:[11,7.5,9,3.4,0x6e6a66], barn:[14,7,10,4.5,0x9a9a94],
    church:[10,6,16,3.5,0x7a7a76], gingerhouse:[9,5.5,7,3.8,0xfbf6f0]
  };

  function onEvent(e,G) {
    if (G.stage !== 'town' || reduced.matches) return;
    // Only completed pickups trigger the second pulse at the funnel.
    if (e.kind === 'absorb' && G.comboCount >= 3 && G.comboCount%3 === 0) {
      impact(G.pos.x,G.pos.z,G.funnelR()*(2.6 + Math.min(12,G.comboCount)*.12),true);
    }
    if (e.kind !== 'pull' || e.tier < 3) return;
    const o = G.objs[e.id], id = o.type.id, paint = o.type.colors[o.colorIndex];
    const rnd = mulberry32((e.id * 7919 + G.tick) >>> 0);
    const f5 = G.tier >= 6, s = o.scale, size = o.type.size;
    const c = Math.cos(o.ry), sn = Math.sin(o.ry);
    if (buildings[id] || id === 'silo' || id === 'elevator') impact(o.startX,o.startZ,o.size*.85,false);
    function piece(x,y,z,w,h,d,color,tilt=0,delay=0) {
      const p = pool[cursor];
      cursor = (cursor + 1) % capacity;
      const dx = s*(x*c + z*sn), dz = s*(z*c - x*sn);
      p.x = o.startX + dx; p.y = s*y; p.z = o.startZ + dz;
      p.w = s*w; p.h = s*h; p.d = s*d; p.color = color;
      p.rx = 0; p.ry = o.ry; p.rz = tilt;
      p.spin = (rnd()<.5 ? -1 : 1)*(2 + rnd()*5);
      p.vx = dx*2 + (rnd()-.5)*5; p.vz = dz*2 + (rnd()-.5)*5;
      p.vy = (4 + rnd()*6 + Math.sqrt(o.size))*(f5 ? 1.35 : 1);
      p.age = -delay; p.life = 1.25 + rnd()*.8 + (f5 ? .45 : 0);
    }
    if (buildings[id]) {
      const [w,h,d,r,roof] = buildings[id];
      for (const side of [-1,1]) {
        piece(side*w/4,h+r/2,0,Math.hypot(w/2,r),.16,d+.4,roof,-side*Math.atan2(r,w/2));
        piece(side*w/2,h/2,0,.16,h,d*.65,paint);
        piece(0,h/2,side*d/2,w*.65,h*.8,.15,paint);
      }
      for (let i=0;i<(f5 ? 10 : 5);i++) {
        piece((rnd()-.5)*w,h*rnd(),(rnd()-.5)*d,w*(.2+.28*rnd()),.18,.32,i%2 ? 0xbb8049 : 0xf1d09b,0,.09+i*.018);
      }
      // Bright loft beams tumble out after the roof separates.
      for (const side of [-1,1]) {
        piece(side*w*.22,h,0,.28,.32,d*.78,0xffc676,0,.12);
        piece(0,h,side*d*.32,w*.72,.32,.28,0xbf7346,0,.18);
      }
    } else if (id === 'tree' || id === 'pine') {
      for (let i=0;i<6;i++) {
        piece((rnd()-.5)*3,size*(.4+.45*rnd()),(rnd()-.5)*3,2,.45,i%2 ? 1.3 : .35,i%2 ? paint : 0x795033,rnd()*3);
      }
    } else if (id === 'silo' || id === 'elevator' || id === 'icecastle' || id === 'igloo') {
      for (let i=0;i<8;i++) {
        piece((rnd()-.5)*4,size*(.18+.55*rnd()),(rnd()-.5)*4,size*.16,size*.22,.48,paint);
      }
    } else if (id === 'fence' || id === 'table') {
      for (let i=-2;i<=2;i++) piece(i*.4,.7,0,.28,1.3,.13,paint);
    } else if (id === 'car' || id === 'rv' || id === 'boat' || id === 'bus' || id === 'dumpster') {
      for (const side of [-1,1]) {
        piece(0,1,side*.8,size*.32,1,.15,paint);
        piece(side*size*.22,1.6,0,1.3,.1,1,0x789aaf);
      }
    }
  }

  function reset() {
    for (const p of pool) p.life = 0;
    for (const wave of waves) wave.age = 1;
    waveCursor = cursor = mesh.count = 0;
    mesh.visible = false;
  }

  function update(G,dt) {
    if (G.stage !== 'town' || reduced.matches) {
      reset();
      return;
    }
    const radius = G.funnelR(), speed = (G.tier >= 6 ? 4 : 3)*radius + 8;
    let count = 0;
    for (const wave of waves) {
      if (wave.age >= 1) continue;
      wave.age += dt/(wave.gold ? .48 : .36);
      if (wave.age >= 1) continue;
      const fade = 1-wave.age, r = wave.radius*(1-.75*fade*fade);
      const width = wave.radius*.095*fade;
      for (const arc of arcs) {
        dummy.position.set(wave.x+r*arc.x,.16+width*.15,wave.z+r*arc.z);
        dummy.rotation.set(0,arc.a,0);
        dummy.scale.set(r*.46*fade,width*.3,width);
        dummy.updateMatrix();
        mesh.setMatrixAt(count,dummy.matrix);
        mesh.setColorAt(count++,tint.setHex(wave.gold ? 0xffc530 : 0xffefd2));
      }
    }
    for (let i=0;i<capacity;i++) {
      const p = pool[i];
      if (!p.life) continue;
      p.age += dt;
      if (p.age < 0) continue;
      if (p.age >= p.life) { p.life = 0; continue; }
      const dx = p.x-G.pos.x, dz = p.z-G.pos.z, distance = Math.hypot(dx,dz);
      // Let the roof separate first, then entrain it in the pickup spiral.
      const wind = Math.min(1,p.age*4)*Math.min(1,3*radius/(distance+.1));
      const flow = speed/Math.max(distance,radius*.6,.1);
      const drag = 1-Math.exp(-5*wind*dt);
      p.vx += ((-dz-.65*dx)*flow-p.vx)*drag;
      p.vz += ((dx-.65*dz)*flow-p.vz)*drag;
      p.vy += (wind*17*(1-p.age/p.life)-9.81)*dt;
      p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt;
      if (p.y <= 0) { p.life = 0; continue; }
      p.rx += p.spin*dt; p.ry += (2+wind*3)*dt; p.rz += p.spin*.6*dt;
      const k = Math.min(1,(p.life-p.age)*3);
      dummy.position.set(p.x,p.y,p.z);
      dummy.rotation.set(p.rx,p.ry,p.rz,'YXZ');
      dummy.scale.set(k*p.w,k*p.h,k*p.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(count,dummy.matrix);
      mesh.setColorAt(count++,tint.setHex(p.color));
    }
    mesh.count = count;
    mesh.visible = count > 0;
    if (count) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
  return {onEvent,update,reset, replacesBuilding: o => !reduced.matches && !!buildings[o.type.id]};
}
