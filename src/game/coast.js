// One lit surface for the entire cove. The moving front and the flood disc
// share world coordinates with the collision simulation, even at F5 scale.
function createCoast(THREE,scene) {
  const group=new THREE.Group();
  scene.add(group);
  const sea=new THREE.MeshStandardMaterial({roughness:.85});
  const flow={value:0}, eye={value:new THREE.Vector4()};
  sea.onBeforeCompile=sh=>{
    sh.uniforms.flow=flow;
    sh.uniforms.eye=eye;
    sh.vertexShader='varying vec2 beachXZ;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n beachXZ=(modelMatrix*vec4(position,1.)).xz;');
    sh.fragmentShader='varying vec2 beachXZ; uniform float flow; uniform vec4 eye;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
      vec2 p=beachXZ;
      float x=p.x-22.;
      float depth=20.+2.4*sin(x*.082)+.55*sin(x*.245)-p.y;
      float crest=depth+.25*sin(flow*2.+x*.7)+.11*sin(x*2.35+flow*2.);
      float sparkle=sin(x*3.+sin(p.y*4.-flow*2.))+sin(p.y*9.+x*.8+flow*2.);
      float wash=sin(p.y*2.4-.7*flow+sin(x*.9+flow*.45));
      vec3 water=mix(vec3(.03,.74,.66),vec3(.008,.24,.60),smoothstep(0.,43.,depth));
      float detail=1.-smoothstep(.035,.38,length(fwidth(p)));
      water+=.21*detail*smoothstep(1.71,2.,sparkle)+.037*wash*(.15+.85*detail);
      float sandGrain=fract(sin(dot(floor(p*28.),vec2(31.2,12.8)))*3511.);
      vec3 sand=mix(vec3(.93,.65,.30),vec3(.65,.36,.13),smoothstep(-2.,0.,depth))+.042*sandGrain;
      vec3 tint=mix(sand,water,smoothstep(-.23,.23,crest));
      float foam=1.-smoothstep(.04,.39,abs(crest));
      foam+=.42*(1.-smoothstep(.01,.13,abs(crest-1.2-.13*wash)));
      tint=mix(tint,vec3(.93,1.,.96),clamp(foam+.03*sparkle*detail,0.,1.));
      bool pier=abs(p.x+12.)<5.5&&p.y<40.&&p.y>-37.;
      bool deck=abs(p.x+12.)<10.&&abs(p.y+27.)<9.;
      if(abs(p.y-40.)<4. || pier || deck){
        vec2 q=pier||deck?p:p.yx;
        float seam=step(.055,fract(q.y*1.5));
        tint=mix(vec3(.18,.061,.024),vec3(.54,.236,.085)+.06*sin(floor(q.y*1.5)*14.),seam);
        if(abs(abs(p.y-40.)-3.6)<.12 || (pier&&!deck&&abs(p.x+12.)>5.1)) tint=vec3(.95,.68,.39);
      }
      vec2 v=p-eye.xy;
      float r=length(v);
      if(eye.z>.01){
        float u=r/eye.z;
        float swirl=sin(atan(v.y,v.x)*3.+u*12.+flow*5.);
        float rim=1.-smoothstep(.01,.08,abs(u-1.+.035*swirl));
        tint=mix(tint,vec3(.05,.66,.93)+.14*swirl,eye.w*(1.-smoothstep(.92,1.,u)));
        tint+=vec3(.67,.96,1.)*rim;
      }
      diffuseColor.rgb=tint;`);
  };
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(3500,3500),sea);
  surface.rotation.x=-Math.PI/2; surface.receiveShadow=true; group.add(surface);
  const dummy=new THREE.Object3D(), color=new THREE.Color();
  function batch(geo,n) {
    const mesh=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial(),n);
    mesh.frustumCulled=false;
    group.add(mesh);
    return mesh;
  }
  function put(mesh,i,c,x,y,z,w,h,d,rz=0,ry=0) {
    dummy.position.set(x,y,z);
    dummy.rotation.set(0,ry,rz);
    dummy.scale.set(w,h,d);
    dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
    mesh.setColorAt(i,color.setHex(c));
  }
  function finish(mesh,n) {
    mesh.count=n;
    mesh.instanceMatrix.needsUpdate=true;
    if(n) mesh.instanceColor.needsUpdate=true;
  }
  const rails=batch(new THREE.BoxGeometry(),64);
  let n=0;
  for(const x of [-17.27,-6.73]) {
    for(let z=-17;z<35;z+=4) {
      put(rails,n++,0x824220,x,.56,z,.39,1.12,.39);
      put(rails,n++,0xffeda5,x,1.18,z,.49,.24,.49);
    }
    put(rails,n++,0xf9c98d,x,.78,7,.19,.21,48);
  }
  finish(rails,n);
  const splash=batch(new THREE.OctahedronGeometry(1),56);
  const parts=batch(new THREE.BoxGeometry(),48);
  function update(G,reduced,fold) {
    const time=reduced?0:G.time;
    flow.value=time;
    const fr=G.funnelR(), spray=G.water*(1-fold);
    eye.value.set(G.pos.x,G.pos.z,Math.max(G.waveRadius,fr*3*spray),G.flood ? .79 : .39);
    let n=0;
    if(spray>.01&&!reduced) for(let i=0;i<56;i++) {
      const h=(time*1.29+i*.618)%1, a=i*2.4-time*4.5+h*2;
      const r=fr*(.85+h*2.18), s=fr*spray*(.055+.13*(1-h));
      put(splash,n++,i%3?0xe4ffff:0x4ce3ff,G.pos.x+r*Math.cos(a),
        fr*(.08+Math.sin(h*Math.PI)*(1+i%6*.35)),G.pos.z+r*Math.sin(a),s,2*s,s,h*4,a);
    }
    finish(splash,n);
    n=0;
    const wheel=G.absorbing.find(o=>o.type.id==='wheel');
    if(wheel&&!reduced) {
      // Rattle, peel gondolas and rim segments loose in sequence, then reel
      // the spokes in around the eye. Each cabin follows its own falling arc.
      const t=wheel.absorbT;
      for(let i=0;i<12;i++) {
        const a=i*TAU/12+t*1.4, k=clamp((t-i*.018)/.8,0,1), pull=k*k;
        const r=7.6*wheel.scale*(1+.52*Math.sin(k*Math.PI));
        const x=lerp(wheel.x+r*Math.cos(a),G.pos.x,pull)+Math.sin(k*TAU)*k*fr;
        const z=lerp(wheel.z,G.pos.z,pull)+Math.sin(k*Math.PI)*Math.cos(a)*fr;
        const y=lerp(9*wheel.scale+r*Math.sin(a),fr*2,pull)+10*k*(1-k);
        const s=wheel.scale*(1-pull), tilt=k*k*8;
        put(parts,n++,BEACH_TYPES[0].colors[i%5],x,y,z,s*1.84,s*1.44,s*2.3,tilt,tilt*.4);
        put(parts,n++,0xffebaf,x,y+s*.75,z,s*2,s*.24,s*2.5,tilt,tilt*.4);
        put(parts,n++,0xff4864,x,y,z-s,s*.28,s*4,s*.36,a+tilt,tilt);
        put(parts,n++,0xffb422,lerp(x,G.pos.x,pull*.3)-3.8*s*Math.cos(a),
          y-3.8*s*Math.sin(a),z,7.6*s,.23*s,.32*s,a-tilt,tilt);
      }
    }
    finish(parts,n);
  }
  return {group,update};
}
