// A single reusable pool draws the five combo accents. The little F5s
// share the parent's two shader passes, including its waterspout shape.
function createPowerEffects(THREE,scene,funnel,core) {
  const satellites=Array.from({length:3},()=>{
    const eye=new THREE.Group();
    eye.add(funnel.clone(),core.clone());
    eye.visible=false;
    scene.add(eye);
    return eye;
  });
  const pool=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),96);
  pool.frustumCulled=false;
  pool.visible=false;
  pool.name='Combo effects';
  scene.add(pool);
  const dummy=new THREE.Object3D(),color=new THREE.Color();
  const up=new THREE.Vector3(0,1,0),dir=new THREE.Vector3();
  let count=0;
  function piece(c,x,y,z,w,h,d,ry=0,rz=0) {
    if(count>=96) return;
    dummy.position.set(x,y,z); dummy.scale.set(w,h,d);
    dummy.rotation.set(0,ry,rz); dummy.updateMatrix();
    pool.setMatrixAt(count,dummy.matrix); pool.setColorAt(count++,color.setHex(c));
  }
  function arc(x,y,z,u,v,w,r,t) {
    let px=x,py=y,pz=z;
    for(let i=1;i<=7;i++) {
      const k=i/7, amp=i===7?0:r*.42;
      const ax=lerp(x,u,k)+amp*Math.sin(i*13+t*25), ay=lerp(y,v,k)+amp*Math.cos(i*2.4+t*19);
      const az=lerp(z,w,k)+amp*Math.cos(i*14+t*30);
      dir.set(ax-px,ay-py,az-pz);
      const len=dir.length();
      if(len>.001) {
        dummy.position.set((px+ax)/2,(py+ay)/2,(pz+az)/2);
        dummy.quaternion.setFromUnitVectors(up,dir.normalize());
        for(const [size,c] of [[.149,0x00baff],[.072,0xf2ffff]]) {
          dummy.scale.set(size*r,len+.08*r,size*r); dummy.updateMatrix();
          pool.setMatrixAt(count,dummy.matrix);pool.setColorAt(count++,color.setHex(c));
        }
      }
      px=ax;py=ay;pz=az;
    }
  }
  function update(G,reduced) {
    count=0;
    const b=G.burst, orbit=G.sisters, fr=G.funnelR(), {x,z}=G.pos;
    for(const [i,mini] of satellites.entries()) {
      mini.visible=!!orbit && orbit.scale>0;
      if(!mini.visible) continue;
      const eye=orbit.eyes[i], size=orbit.scale*.32;
      mini.position.set(eye.x,0,eye.z);
      mini.scale.setScalar(size);
      if(!reduced) for(let j=0;j<7;j++) {
        const a=j*TAU/7+G.time*5, r=fr*size*2;
        piece(0xcdf6ff,eye.x+r*Math.cos(a),fr*.1,eye.z+r*Math.sin(a),r*.13,r*.09,r*.6,-a);
      }
    }
    if(b && !reduced) {
      const t=G.levelT-b.start, k=t/POWER_SECONDS;
      if(b.kind==='Fire') {
        for(const p of b.path) for(let i=0;i<5;i++) {
          const life=Math.max(0,1-(t-p.at)/.54);
          const a=i*2.4+p.at*17, r=(i%2?2.46:1.64)*fr;
          const h=fr*life*(.8+.25*Math.sin(16*t+i));
          piece(i%2?0xff4c16:0xffc624,p.x+r*Math.cos(a),h*.66,p.z+r*Math.sin(a),
            .36*h,1.85*h,.42*h,a,.34);
        }
      } else if(b.kind==='Electric' && k<.63) {
        for(let i=0;i<3;i++) {
          const o=b.targets[i], a=i*TAU/3+k;
          arc(x,fr*2,z,o?.x??x+fr*3*Math.cos(a),o?o.size*.6:.08,o?.z??z+fr*3*Math.sin(a),fr,t);
        }
      } else if(b.kind==='Ice') {
        for(const o of b.targets) {
          const r=Math.max(o.size,fr*.5), fly=clamp((t-.42)/.55,0,1);
          for(let i=0;i<9;i++) {
            const a=i*TAU/9, spread=r*(.56+1.3*fly), h=r*(1-fly);
            piece(i%2?0x75dcff:0xe1ffff,o.x+Math.cos(a)*spread,h*.54+2*r*fly*(1-fly),
              o.z+Math.sin(a)*spread,h*.21,h*(i%2 ? .92 : 1.36),h*.18,-a,-.28+fly*3);
          }
        }
      } else if(b.kind==='Gold' || b.kind==='Galaxy' || (b.kind==='Ice'&&!b.targets.length)) {
        const gold=b.kind==='Gold';
        for(let i=0;i<40;i++) {
          const a=TAU*i/40+t*3, r=fr*(gold?1.8+2*k:2+4*Math.sin(k*Math.PI))*(1+.06*Math.sin(a*3));
          const s=fr*Math.sin(k*Math.PI);
          const c=gold?(i%2?0xffb500:0xffef84):b.kind==='Ice'?0x98faff:i%2?0x9653ff:0xff84ff;
          piece(c,x+r*Math.cos(a),fr*(gold ? .36+2*k:.3+.18*Math.sin(a)),z+r*Math.sin(a),
            .14*s,(gold ? .45:.16)*s,(gold ? .3:.67)*s,-a,gold?k*4:0);
        }
      }
    }
    pool.visible=count>0; pool.count=count;
    if(count){pool.instanceMatrix.needsUpdate=true;pool.instanceColor.needsUpdate=true;}
  }
  return {update};
}
