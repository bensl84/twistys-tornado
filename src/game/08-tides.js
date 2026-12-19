// One textured, segmented globe per captured planet. The GPU moves each
// wedge as a unit. Gameplay still owns the pickup, mass and collection entry.
function createTides(THREE, scene, reduced) {
  const effects = new Map();
  const planets = new Set(SOLAR_ORBITS.map(p => p.id));
  const geometry = new THREE.BufferGeometry();
  const positions = [], uvs = [], pieces = [], faces = [], indices = [];
  const rnd = mulberry32(8192);
  // The globe uses the same equirectangular UVs and orientation as SphereGeometry.
  function vertex(u, v, radius, piece, face) {
    const a = TAU * u, b = Math.PI * v;
    positions.push(-radius*Math.cos(a)*Math.sin(b), radius*Math.cos(b), radius*Math.sin(a)*Math.sin(b));
    uvs.push(u, 1-v);
    pieces.push(...piece);
    faces.push(face);
    return faces.length-1;
  }
  function quad(a,b,c,d) { indices.push(a,b,c, a,c,d); }
  for (let row=0; row<4; row++) for (let col=0; col<8; col++) {
    const piece = [(col+.5)/8, (row+.5)/4, rnd()];
    const base = faces.length;
    for (let j=0;j<=4;j++) for (let i=0;i<=5;i++) {
      // Adjacent pieces share the same wavy cut, including at the UV seam.
      const u=(5*col+i)/40, v=(4*row+j)/16;
      const du=.023*Math.sin(16*v+TAU*u)*Math.sin(Math.PI*u);
      const dv=.024*Math.sin(7*TAU*u+8*v)*Math.sin(Math.PI*v);
      const n = vertex(u+du, v+dv, 1, piece, 0);
      if (i && j) quad(n-7,n-6,n,n-1);
    }
    // Dark rock below a narrow incandescent seam along each broken edge.
    const edgeStart = faces.length;
    const outline = [0,1,2,3,4,5,11,17,23,29,28,27,26,25,24,18,12,6,0];
    for (const k of outline) {
      const u=uvs[2*(base+k)], v=1-uvs[2*(base+k)+1];
      const n=vertex(u,v,1,piece,1);
      vertex(u,v,.91,piece,2);
      vertex(u,v,.38,piece,3);
      if (n>edgeStart) { quad(n-3,n,n+1,n-2); quad(n-2,n+1,n+2,n-1); }
    }
    // Slender strips trail each fragment on the same curved trajectory.
    for (let i=0;i<=12;i++) {
      const n=vertex(i/12,0,1,piece,5);
      vertex(i/12,1,1,piece,5);
      if (i) quad(n-2,n-1,n+1,n);
    }
  }
  const shellCount = indices.length;
  for (let i=0;i<36;i++) {
    const piece = [(i+.5)/36,.5,rnd()];
    for (let j=0;j<=3;j++) {
      const u=(i+j/3)/36;
      const n=vertex(u,.5,1.36,piece,4);
      vertex(u,.5,2.18,piece,4);
      if (j) quad(n-2,n-1,n+1,n);
    }
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setAttribute('piece',new THREE.Float32BufferAttribute(pieces,3));
  geometry.setAttribute('face',new THREE.Float32BufferAttribute(faces,1));
  geometry.setIndex(indices);
  // Only the draw range differs. Share all five vertex buffers and the index.
  const plain = new THREE.BufferGeometry();
  for (const [key, attr] of Object.entries(geometry.attributes)) plain.setAttribute(key, attr);
  plain.setIndex(geometry.index);
  plain.setDrawRange(0,shellCount);
  const vertexShader = `
    attribute vec3 piece;
    attribute float face;
    uniform float age, angle, startYaw, radius, ringTilt;
    uniform vec3 offset;
    varying float layer, heat, light;
    varying vec2 tex;
    mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    void main(){
      vec3 p = position;
      float a=piece.x*6.2831853, b=piece.y*3.14159265;
      vec3 axis=vec3(-cos(a)*sin(b),cos(b),sin(a)*sin(b));
      bool trail=face>4.5, ring=face>3.5 && !trail;
      if(ring){p.yz=turn(ringTilt)*p.yz;axis.yz=turn(ringTilt)*axis.yz;}
      p.xz=turn(-startYaw)*p.xz;
      axis.xz=turn(-startYaw)*axis.xz;
      vec3 dir=vec3(cos(angle),0.,sin(angle));
      float side=dot(axis,dir);
      float strain=smoothstep(0.,.27,age);
      float split=smoothstep(.20,.48,age);
      float flight=smoothstep(.36+.065*side+.055*piece.z,.84+.15*piece.z,age);
      float tail=trail ? uv.x*.105*sin(flight*3.14159265) : 0.;
      flight-=tail;
      // Stretch along the tidal axis, squeezing the two perpendicular axes.
      float pull=strain*(1.-split*.85);
      p=p*(1.-.28*pull)+dir*dot(p,dir)*1.18*pull;
      p+=axis*split*(.28+.53*piece.z);
      p.xy=turn((piece.z-.5)*flight*7.)*p.xy;
      float arc=flight*(4.8+piece.z*3.2);
      vec3 center=offset*(1.-smoothstep(0.,.53,age));
      center+=dir*(3.15+piece.z*split)*smoothstep(0.,.53,age);
      center.y+=sin(age*3.14159265)*(.42+piece.z*split*.68);
      center.xz=turn(arc+.85*age)*center.xz;
      center*=1.-flight;
      center.y-=.28*center.z*flight;
      if(trail) {
        float width=.065*sin(3.14159265*flight)*(1.-uv.x);
        p=axis*(1.3+.53*piece.z)+vec3(0.,(uv.y-.5)*width,0.);
        p.xy=turn((piece.z-.5)*flight*7.)*p.xy;
      }
      p*=radius*(1.-.85*flight);
      tex=uv;layer=face;heat=split;light=.58+.42*axis.y;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(center+p,1.);
    }`;
  const fragmentShader = `
    uniform sampler2D surface;
    uniform vec3 ringColor;
    varying float layer, heat, light;
    varying vec2 tex;
    void main(){
      vec3 col=texture2D(surface,tex).rgb*(.46+light);
      if(layer>4.5) col=mix(vec3(2.,.96,.3),vec3(.64,.09,.025),tex.x);
      else if(layer>3.5) col=ringColor*(.52+.34*sin(tex.x*45.));
      else if(layer>.5){
        float rim=1.-smoothstep(1.6,2.35,layer);
        col=mix(vec3(.17,.034,.008),vec3(2.,.72,.12),rim)*heat;
      }
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  function pull(e,G) {
    if (e.kind!=='pull'||G.stage!=='solar'||reduced?.matches) return;
    const o=G.objs[e.id], id=o.type.id;
    if (!planets.has(id)) return;
    let mesh=effects.get(id);
    if (!mesh) {
      const ice=id==='uranus', rings=ice||id==='saturn';
      const uniforms={
        age:{value:0}, angle:{value:0}, startYaw:{value:0}, radius:{value:0},
        offset:{value:new THREE.Vector3()}, surface:{value:o.mesh.material.map},
        ringTilt:{value:ice?1.42:.32},ringColor:{value:new THREE.Color(ice?0x8caeb3:0xc8b38b)}
      };
      mesh=new THREE.Mesh(rings?geometry:plain,new THREE.ShaderMaterial({
        uniforms, vertexShader, fragmentShader, side:THREE.DoubleSide
      }));
      mesh.name='Tidal breakup '+id;
      mesh.frustumCulled=false;
      effects.set(id,mesh);
      scene.add(mesh);
    }
    const u=mesh.material.uniforms;
    u.age.value=0; u.angle.value=o.spiralA; u.startYaw.value=o.ry;
    mesh.userData.body=o;
    mesh.visible=true;
  }
  function reset() {
    for (const mesh of effects.values()) {mesh.visible=false;mesh.userData.body=null;}
  }
  function update(G,dt,center) {
    if (reduced?.matches || G.stage!=='solar') { if(effects.size) reset(); return; }
    const fr=G.funnelR();
    for (const mesh of effects.values()) {
      const o=mesh.userData.body;
      if (!o) continue;
      const u=mesh.material.uniforms;
      if (!G.overview) u.age.value+=dt/1.72;
      // Slow motion and hitstop can outlast the usual pickup animation.
      if (o.state===1) u.age.value=Math.min(u.age.value,.62+.37*o.absorbT);
      if (u.age.value>=1) { mesh.visible=false;mesh.userData.body=null;continue; }
      mesh.visible=!G.overview;
      mesh.position.copy(center);
      mesh.scale.setScalar(fr);
      u.radius.value=o.size*.5/fr;
      u.offset.value.set(o.startX,o.size*.5,o.startZ).sub(center).divideScalar(fr);
    }
  }
  return {pull,reset,update,active:o=>effects.get(o.type.id)?.visible};
}
