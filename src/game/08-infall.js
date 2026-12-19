// One indexed mesh. Each cross section has transparent edges and a bright spine.
function createInfall(THREE, scene) {
  const arms = 6, steps = 64, sparks = 112;
  const count = 3 * (arms * (steps + 1) + sparks * 3);
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const colors = new THREE.BufferAttribute(new Float32Array(count * 4), 4);
  geometry.setAttribute('position', positions.setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', colors.setUsage(THREE.DynamicDrawUsage));
  const indices = [];
  for (let i = 0, v = 0; i < arms + sparks; i++, v += 3) {
    const segments = i < arms ? steps : 2;
    for (let j = 0; j < segments; j++, v += 3) {
      for (let k = v; k < v + 2; k++) indices.push(k, k+1, k+3, k+3, k+1, k+4);
    }
  }
  geometry.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, vertexColors: true, fog: false,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false
  });
  material.forceSinglePass = true;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.name = 'Infall';
  mesh.renderOrder = 6;
  mesh.visible = false;
  scene.add(mesh);

  const point = new THREE.Vector3(), tangent = new THREE.Vector3();
  const view = new THREE.Vector3(), side = new THREE.Vector3();
  const tint = new THREE.Color(), white = new THREE.Color(0xffffff);
  const gold = new THREE.Color(0xffd37c);
  const smooth = THREE.MathUtils.smoothstep;
  let vertex = 0;

  function section(width, alpha) {
    // Keep foreground streamers off the silhouette of the event horizon.
    const along = point.dot(view);
    const projected = Math.sqrt(Math.max(0, point.lengthSq() - along * along));
    alpha *= smooth(projected, .92, 1.36);
    side.crossVectors(tangent, view).normalize().multiplyScalar(width);
    for (let k = -1; k <= 1; k++, vertex++) {
      positions.setXYZ(vertex, point.x + k*side.x, point.y + k*side.y, point.z + k*side.z);
      colors.setXYZW(vertex, tint.r, tint.g, tint.b, k === 0 ? alpha : 0);
    }
  }

  // Follow a helix from the eye outward. Its derivative keeps each strip
  // facing the camera and aligns the spark tails with their flight paths.
  function orbit(u, phase, reach, height, twist) {
    const angle = phase - twist*u;
    const x = Math.cos(angle), z = Math.sin(angle), r = .92 + reach*u;
    point.set(r*x, height*u*u, r*z);
    tangent.set(reach*x + twist*r*z, 2*height*u, reach*z - twist*r*x);
  }

  function reset() { mesh.visible = false; }

  function update(center, radius, progress, color, camera) {
    if (progress <= 0 || progress >= 1 || radius <= 0) return reset();
    mesh.visible = true;
    mesh.position.copy(center);
    mesh.scale.setScalar(radius);
    view.subVectors(camera.position, center).normalize();
    const fold = smooth(progress, 0.12, 0.77);
    const fade = smooth(progress, 0, 0.55) * (1 - smooth(progress, 0.55, 1));
    const spin = progress * 5 + fold * 3;
    // The core is opaque. Fade nearby strands before they pass the lens.
    material.opacity = fade * smooth(camera.position.distanceTo(center) / radius, 1.6, 4.8);
    vertex = 0;
    for (let i = 0; i < arms; i++) {
      const high = i % 2 === 0;
      const height = high ? (10 - i*0.7) * (1 - fold) : 0.5 + i*0.18;
      const reach = (high ? 3.7 : 6.4) * (1 - 0.83*fold);
      const phase = spin + i*Math.PI/3;
      for (let j = 0; j <= steps; j++) {
        const u = j/steps, taper = Math.sin(Math.PI*u);
        orbit(u, phase, reach, height, 5 + fold*2);
        tint.copy(color).lerp(white, 0.08 + 0.65*(1-u)*(1-u));
        section((high ? 0.23 : 0.12)*taper, 0.73*taper);
      }
    }
    for (let i = 0; i < sparks; i++) {
      const age = (i*0.618034 + progress*(1.4 + (i%7)*0.12)) % 1;
      const u = 1 - age*age;
      const brightness = smooth(age, 0, 0.24) * (1 - smooth(age, 0.91, 1));
      const size = 0.035 + (i%5)*0.009;
      orbit(u, i*2.4 + spin*0.25, 4 + i%6, (i%11)*(1 - fold) + 0.3, 2.5);
      tint.copy(i%4 === 0 ? gold : color).lerp(white, 0.58);
      tangent.normalize();
      point.addScaledVector(tangent, -size*2);
      section(0, 0);
      point.addScaledVector(tangent, size*2);
      section(size, brightness);
      point.addScaledVector(tangent, size*(2 + age*11));
      section(0, 0);
    }
    positions.needsUpdate = colors.needsUpdate = true;
  }

  return { update, reset };
}
