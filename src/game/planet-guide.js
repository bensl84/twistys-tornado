// Only the eight solar orbits have names. Moons and spacecraft also orbit,
// and several pieces of debris count toward Galaxy, but none is a planet.
function firstPlanetTarget(g, current) {
  let nearest = null, distance = Infinity;
  for (const o of g.orbiters) {
    if (!o.orbit.name) continue;
    if (o.state === 1) return null; // The tidal animation already has the stage.
    if (o.state !== 0 || o.size > g.power) continue;
    const d = Math.hypot(o.x - g.pos.x, o.z - g.pos.z);
    if (d < distance) { nearest = o; distance = d; }
  }
  // Orbit motion and tiny turns shouldn't flip the compass between neighbours.
  // Yield when a newly edible planet is less than half as far away.
  if (current && current.state === 0 && current.size <= g.power &&
      Math.hypot(current.x - g.pos.x, current.z - g.pos.z) <= 2 * distance) return current;
  return nearest;
}

function createPlanetGuide(THREE) {
  const hint = document.getElementById('planet-guide');
  const needle = document.getElementById('planet-bearing');
  const label = document.getElementById('planet-name');
  const marker = document.getElementById('planet-marker');
  const live = document.getElementById('planet-status');
  const point = new THREE.Vector3();
  const directions = ['up','up and right','right','down and right','down','down and left','left','up and left'];
  let active, target, announced, reward, until;
  function hide() {
    if (!hint.hidden) hint.hidden = true;
    if (!marker.hidden) marker.hidden = true;
  }
  function start(game, collected) {
    hide();
    active = game.stage === 'solar' && !SOLAR_ORBITS.some(p => collected[p.id]);
    target = announced = reward = null;
    hint.classList.remove('caught');
    live.textContent = '';
  }
  function caught(g, o) {
    if (!active || !o.orbit?.name || g.timedOut) return;
    active = false;
    reward = o.orbit.name;
    until = g.levelT + 2.7;
    live.textContent = 'First planet! You swallowed '+reward+'!';
    hint.classList.add('caught');
    label.textContent = 'You swallowed '+reward+'!';
    hint.setAttribute('aria-label',label.textContent);
    marker.hidden = true;
    return reward;
  }
  function update(g, renderer) {
    if (!active && !reward) return;
    // Give the Sun and its countdown the whole screen. The result keeps
    // the first planet's name even if the player caught it at the buzzer.
    if (g.won || g.superSized || g.timedOut || g.overview || g.levelLimit-g.levelT<=TUNING.SUPER_SIZE_AT_S) {
      hide();
      return;
    }
    if (reward) {
      if (g.levelT >= until) { hide(); reward = null; return; }
      if (hint.hidden) hint.hidden = false;
      return;
    }
    target = firstPlanetTarget(g, target);
    if (!target) { if (!hint.hidden) hide(); return; }
    // Project the ground bearing through the camera pitch. Unlike projecting
    // a distant point, this still points down for a planet behind the camera.
    const dx = target.x-g.pos.x, dz = target.z-g.pos.z;
    const angle = Math.atan2(dx,-dz*Math.sin(g.camPitch));
    const name = target.orbit.name;
    const direction = directions[(Math.round(angle*4/Math.PI)+8)%8];
    const description = 'Drag '+direction+' toward '+name;
    if (hint.getAttribute('aria-label') !== description) hint.setAttribute('aria-label',description);
    if (!announced) { live.textContent = description; announced = true; }
    if (label.textContent !== name) label.textContent = name;
    needle.style.transform = 'rotate('+angle.toFixed(3)+'rad)';
    if (hint.hidden) hint.hidden = false;
    const {camera,width,height} = renderer;
    point.set(target.x,target.size*.5,target.z).applyMatrix4(camera.matrixWorldInverse);
    const radius = clamp(6 + target.size*height*camera.projectionMatrix.elements[5]/(-4*point.z),18,68);
    point.applyMatrix4(camera.projectionMatrix);
    const x = (point.x+1)*width/2, y = (1-point.y)*height/2;
    // Keep the small sight clear of the stats, map and bottom buttons.
    const pad = radius+4;
    const visible = Math.abs(point.z)<1 && x>pad && x<width-pad && y>pad && y<height-74-pad &&
      (x>234+pad || y>194+pad) && (x<width-80-pad || y>80+pad);
    if (marker.hidden === visible) marker.hidden = !visible;
    if (visible) marker.style.transform = 'translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) scale('+(radius/22).toFixed(2)+')';
  }
  return {start,update,hide,caught};
}
