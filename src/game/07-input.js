// =====================================================================================================
// INPUT — one finger. Screen point -> ray -> ground plane (y = 0) -> finger target. Shared by touch and bot.
// =====================================================================================================
function screenToGround(cam, sx, sy, w, h, out) {
  // cam: {x,y,z, pitch, fov, aspect}. Build the ray without THREE so the logic stays self-contained.
  const nx = (sx / w) * 2 - 1, ny = 1 - (sy / h) * 2;
  const tanF = Math.tan(cam.fov * Math.PI / 360);
  // camera looks toward -z pitched down by cam.pitch; camera basis: right = +x
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  // forward vector in world: (0, -sp, -cp); up vector: (0, cp, -sp)
  const dxv = nx * tanF * cam.aspect, dyv = ny * tanF;
  const rx = dxv, ry = -sp + dyv * cp, rz = -cp - dyv * sp;
  if (ry >= -1e-4) { // pointing at or above the horizon: clamp to a far point in that direction
    const t = 4000 / Math.hypot(rx, rz); out.x = cam.x + rx * t; out.z = cam.z + rz * t; return out;
  }
  const t = -cam.y / ry;
  out.x = cam.x + rx * t; out.z = cam.z + rz * t; return out;
}

// Measure a pull in screen fractions. A small diagonal on a wide display can
// cover several boat lengths, and the camera can still be looking out to sea.
function aimBeachTouch(G, x, y, target) {
  const f = G.finger;
  // After lifting at sea, a steady low centre hold can also mean "back".
  // Never arm it on a passing drag, or keep it after a change of course.
  if (!f.down) {
    f.pressX = x;
    f.pressY = y;
    f.shoreAt = G.wet && y >= .8 && Math.abs(x-.5) < .12 ? G.levelT + .45 : 0;
  }
  // Compare with touchdown, not the last sample: tiny moves add up at 60 Hz.
  const steady = Math.hypot(x-f.pressX, y-f.pressY) <= .04;
  if (!steady) f.shoreAt = 0;
  if (!f.down || y < .5 || y < f.pullY) {
    f.pullX = x;
    f.pullY = y;
  }
  if (!G.wet || y <= .72) return;
  const dx = Math.abs(x - f.pullX), dy = y - f.pullY;
  const pull = dy > .2 && dy > dx;
  const sand = shoreline(target.x);
  // A fresh press low on the sand also works after lifting offshore.
  const press = steady && Math.abs(target.x - G.pos.x) < 5 &&
    target.z > G.pos.z && sand - target.z < 6;
  // A deliberate stroke aims at sand even beyond the camera's view.
  // It only changes the destination. Travel, turning and pickups are normal.
  if (pull || (press && sand - G.pos.z < 10)) target.z = Math.max(target.z, sand + 2.5);
}

