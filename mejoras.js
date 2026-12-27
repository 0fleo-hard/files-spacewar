/* Mejoras de Guerra Espacial: batallas de fondo, humo negro y rayo Kamehameha.
   Se carga DESPUÉS del script principal de index.html. Es solo visual: no cambia
   daño, puntuación ni dificultad. */
(() => {
'use strict';

const rnd = (a, b) => a + Math.random() * (b - a);
const ADD = THREE.AdditiveBlending;

/* ---------- texturas y sprites ---------- */
function radial(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const GLOW_T = radial([[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.8)'], [.6, 'rgba(255,255,255,.22)'], [1, 'rgba(255,255,255,0)']]);
/* humo: varias manchas superpuestas para que se vea como una nube y no como un aro.
   Es negro grisáceo: en negro puro no se distinguiría del espacio. */
const SMOKE_T = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  [[32, 32, 26], [22, 28, 17], [42, 25, 16], [40, 42, 18], [24, 42, 15], [33, 20, 14]].forEach(([cx, cy, r]) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(30,27,28,.95)');
    g.addColorStop(.6, 'rgba(48,44,45,.7)');
    g.addColorStop(1, 'rgba(62,58,60,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
  });
  return new THREE.CanvasTexture(c);
})();

function sprite(map, color, additive, parent) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map, color, transparent: true, depthWrite: false,
    blending: additive ? ADD : THREE.NormalBlending
  }));
  sp.visible = false;
  (parent || sc).add(sp);
  return sp;
}

/* grupo de partículas reutilizables (no se crean objetos durante la partida) */
function pool(n, map, additive) {
  const items = Array.from({ length: n }, () => ({ sp: sprite(map, 0xffffff, additive), t: 0 }));
  let i = 0;
  return {
    emit(x, y, z, vx, vy, vz, life, s0, s1, color, alpha) {
      const p = items[i = (i + 1) % n];
      Object.assign(p, { t: life, life, vx, vy, vz, s0, s1, alpha });
      p.sp.position.set(x, y, z);
      p.sp.material.color.setHex(color);
      p.sp.material.rotation = rnd(0, 6.3);
    },
    update(dt) {
      for (const p of items) {
        if (p.t <= 0) { p.sp.visible = false; continue; }
        p.t -= dt;
        const k = Math.max(0, p.t / p.life), q = p.sp.position;
        q.x += p.vx * dt; q.y += p.vy * dt; q.z += p.vz * dt;
        p.sp.scale.setScalar(p.s0 + (p.s1 - p.s0) * (1 - k));
        p.sp.material.opacity = p.alpha * Math.min(1, k * 1.8);
        p.sp.visible = true;
      }
    },
    clear() { for (const p of items) { p.t = 0; p.sp.visible = false; } }
  };
}
const smoke = pool(420, SMOKE_T, false);
const flash = pool(90, GLOW_T, true);

/* probabilidad independiente de los FPS de emitir "rate" partículas por segundo */
const often = (rate, dt) => Math.random() < rate * dt;

/* ---------- batallas de fondo ---------- */
const geo = {
  body: new THREE.ConeGeometry(.42, 2.6, 6).rotateZ(-Math.PI / 2),
  wing: new THREE.BoxGeometry(.7, 2.6, .12),
  stripe: new THREE.BoxGeometry(.72, .35, .14),
  core: new THREE.SphereGeometry(.55, 8, 6),
  strut: new THREE.BoxGeometry(.3, 2.2, .18),
  claw: new THREE.BoxGeometry(1.7, .28, .3),
  bolt: new THREE.BoxGeometry(1.7, .14, .14)
};
const phong = (color, emissive) => new THREE.MeshPhongMaterial({ color, emissive, flatShading: true });
const mat = {
  ally: phong(0xe8eef3, 0x3a4652), allyTrim: phong(0x3da5ff, 0x1a5fa8),
  foe: phong(0x8a929b, 0x24282e), foeTrim: phong(0xff4a3a, 0x9a1a10),
  boltAlly: new THREE.MeshBasicMaterial({ color: 0x5dff9a, blending: ADD, transparent: true, depthWrite: false }),
  boltFoe: new THREE.MeshBasicMaterial({ color: 0xff5340, blending: ADD, transparent: true, depthWrite: false })
};
function part(g, geom, m, x, y) {
  const o = new THREE.Mesh(geom, m);
  o.position.set(x || 0, y || 0, 0);
  g.add(o);
  return o;
}
/* naves vistas desde arriba, con la proa hacia +X */
function model(ally) {
  const g = new THREE.Group();
  if (ally) {
    part(g, geo.body, mat.ally, .2);
    part(g, geo.wing, mat.ally, -.55);
    for (const k of [-1, 1]) part(g, geo.stripe, mat.allyTrim, -.55, k * 1.05);
  } else {
    part(g, geo.core, mat.foe);
    part(g, geo.strut, mat.foe);
    for (const k of [-1, 1]) part(g, geo.claw, mat.foeTrim, .35, k * 1.15);
  }
  const engine = sprite(GLOW_T, ally ? 0x4db2ff : 0xff7a3c, true, g);
  engine.position.set(-1.25, 0, 0);
  engine.scale.setScalar(1.5);
  engine.visible = true;
  g.scale.setScalar(1.15);
  sc.add(g);
  return g;
}

/* 8 rumbos: horizontal, vertical y diagonal, en ambos sentidos.
   Se reparten sin repetir hasta usarlos todos. */
let headings = [];
function nextHeading() {
  if (!headings.length) {
    headings = [0, 1, 2, 3, 4, 5, 6, 7];
    for (let i = 7; i > 0; i--) {
      const j = Math.random() * (i + 1) | 0;
      [headings[i], headings[j]] = [headings[j], headings[i]];
    }
  }
  return headings.pop() * Math.PI / 4;
}

let fights = [], bolts = [], count = 0;

function spawnFight(progress) {
  const angle = nextHeading(), z = rnd(-52, -28), dist = cam.position.z - z;
  const halfH = dist * Math.tan(cam.fov * Math.PI / 360), halfW = halfH * cam.aspect;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  /* centro de la ruta, repartido por la pantalla */
  const cx = cam.position.x + rnd(-.55, .55) * halfW;
  const cy = cam.position.y - dist * .058 + rnd(-.55, .55) * halfH;
  const reach = Math.min(halfW / Math.max(.01, Math.abs(dx)), halfH / Math.max(.01, Math.abs(dy))) + 4;
  const clash = ++count % 3 === 0;       // una de cada tres es un choque frontal
  const allyLeads = Math.random() < .5;  // quién va delante
  const speed = rnd(9, 14);

  const make = (ally, along, dir, hp) => ({
    ally, dir, hp, max: hp, along, side: 0, dead: false,
    g: model(ally), x: 0, y: 0
  });
  const off = (progress || 0) * reach;
  const ships = clash
    ? [make(allyLeads, -reach + off, 1, 1), make(!allyLeads, reach - off, -1, 1)]
    : [make(!allyLeads, -reach + off, 1, 6), make(allyLeads, -reach + off + rnd(8, 12), 1, rnd(3, 6) | 0)];

  fights.push({ clash, ships, angle, dx, dy, cx, cy, z, reach, speed, t: rnd(0, 6), cd: rnd(.2, .6) });
  place(fights[fights.length - 1], 0);
}

function place(f, dt) {
  f.t += dt;
  f.ships.forEach((p, i) => {
    if (p.dead) return;
    p.along += p.dir * f.speed * dt;
    /* el perseguido esquiva; en un choque van en línea recta */
    p.side = f.clash ? 0 : Math.sin(f.t * 2.1 - i * .7) * (i ? 1.8 : 1.4);
    p.x = f.cx + f.dx * p.along - f.dy * p.side;
    p.y = f.cy + f.dy * p.along + f.dx * p.side;
    p.g.position.set(p.x, p.y, f.z);
    p.g.rotation.z = f.angle + (p.dir < 0 ? Math.PI : 0);
  });
}

function explode(f, p) {
  p.dead = true;
  sc.remove(p.g);
  p.g.traverse(o => { if (o.isSprite) o.material.dispose(); });
  flash.emit(p.x, p.y, f.z, 0, 0, 0, .45, 2, 9, 0xffa63c, 1);
  for (let i = 0; i < 8; i++) {
    flash.emit(p.x, p.y, f.z, rnd(-8, 8), rnd(-8, 8), rnd(-3, 3), rnd(.3, .7), 1.1, .2, 0xffd88a, 1);
    smoke.emit(p.x, p.y, f.z, rnd(-3, 3), rnd(-3, 3), 0, rnd(.9, 1.8), 1.4, 4.5, 0xffffff, .9);
  }
}

function shoot(f, from, to) {
  const lead = .18;
  const tx = to.x + f.dx * to.dir * f.speed * lead + rnd(-.8, .8);
  const ty = to.y + f.dy * to.dir * f.speed * lead + rnd(-.8, .8);
  const a = Math.atan2(ty - from.y, tx - from.x);
  const m = new THREE.Mesh(geo.bolt, from.ally ? mat.boltAlly : mat.boltFoe);
  m.position.set(from.x + Math.cos(a) * 1.8, from.y + Math.sin(a) * 1.8, f.z);
  m.rotation.z = a;
  sc.add(m);
  bolts.push({ m, f, to, vx: Math.cos(a) * 42, vy: Math.sin(a) * 42, t: .9 });
}

function damageTrail(f, p, dt) {
  const hurt = 1 - p.hp / p.max;
  if (hurt <= 0) return;
  if (often(8 + hurt * 30, dt))
    smoke.emit(p.x - f.dx * p.dir * 1.2, p.y - f.dy * p.dir * 1.2, f.z, rnd(-.6, .6), rnd(-.2, 1), 0, .7 + hurt, .9, 2 + hurt * 2.4, 0xffffff, .55 + hurt * .4);
  if (hurt > .55 && often(14, dt))
    flash.emit(p.x + rnd(-.4, .4), p.y + rnd(-.4, .4), f.z + .5, 0, .5, 0, .22, 1, .3, 0xff7a2a, .9);
}

function battles(dt) {
  const wanted = cam.aspect < .8 ? 4 : 6;
  while (fights.length < wanted) spawnFight(count < wanted ? rnd(.1, .8) : 0);

  for (const f of fights) {
    place(f, dt);
    const [a, b] = f.ships;
    for (const p of f.ships) if (!p.dead) damageTrail(f, p, dt);
    if (a.dead || b.dead) continue;
    if (f.clash) {
      /* se hostigan mientras se acercan y terminan estrellándose */
      if (b.along - a.along < 1.6) { explode(f, a); explode(f, b); continue; }
      f.cd -= dt;
      if (f.cd <= 0) { f.cd = rnd(.25, .5); shoot(f, a, b); shoot(f, b, a); }
    } else if (Math.abs(a.along) < f.reach) {
      f.cd -= dt;
      if (f.cd <= 0) {
        f.cd = rnd(.18, .42);
        shoot(f, a, b);                      // el perseguidor dispara
        if (Math.random() < .2) shoot(f, b, a); // y a veces le responden
      }
    }
  }

  bolts = bolts.filter(o => {
    o.t -= dt;
    const q = o.m.position;
    q.x += o.vx * dt; q.y += o.vy * dt;
    let hit = false;
    if (!o.to.dead && Math.hypot(q.x - o.to.x, q.y - o.to.y) < 1.4) {
      hit = true;
      flash.emit(q.x, q.y, q.z + .5, 0, 0, 0, .18, 1.2, 3, 0xffc46a, 1);
      if (!o.f.clash && --o.to.hp <= 0) explode(o.f, o.to);
    }
    if (!hit && o.t > 0) return true;
    sc.remove(o.m);
    return false;
  });

  fights = fights.filter(f => {
    const gone = f.ships.every(p => p.dead || p.along * p.dir > f.reach + 6);
    if (gone) f.ships.forEach(p => { if (!p.dead) { sc.remove(p.g); p.g.traverse(o => { if (o.isSprite) o.material.dispose(); }); } });
    return !gone;
  });
}

function clearBattles() {
  fights.forEach(f => f.ships.forEach(p => { if (!p.dead) { sc.remove(p.g); p.g.traverse(o => { if (o.isSprite) o.material.dispose(); }); } }));
  bolts.forEach(o => sc.remove(o.m));
  fights = []; bolts = []; count = 0;
}

/* ---------- humo de la nave del jugador y de los enemigos ---------- */
function gameSmoke(dt) {
  if (s.over) return;
  for (const f of s.foes) {
    const hurt = 1 - f.hp / f.max;
    if (f.hp <= 0 || hurt <= 0) continue;
    if (often(10 + hurt * 34, dt))
      smoke.emit(f.x + rnd(-.5, .5) * f.r, f.y + rnd(-.2, .5) * f.r, f.z - .3,
        rnd(-.8, .8), rnd(1.2, 3), f.boss ? 0 : f.vz * .55,
        .8 + hurt * .7, f.r * .55, f.r * (1.2 + hurt), 0xffffff, .55 + hurt * .4);
    if (hurt > .6 && often(12, dt))
      flash.emit(f.x + rnd(-.5, .5) * f.r, f.y + rnd(-.4, .4) * f.r, f.z + .8, 0, 1, f.vz, .2, f.r * .7, .2, 0xff7a2a, .9);
  }
  const hurt = 1 - s.hp / 100;
  /* con poco daño sale un hilo; cerca de la destrucción, una columna densa */
  if (hurt > 0 && often(6 + hurt * 40, dt)) {
    const k = Math.random() < .5 ? -1 : 1;
    smoke.emit(s.x + k * 1.1, s.y + .1, 1.7, rnd(-.6, .6) - s.vx * .1, rnd(1, 2.4), rnd(3, 6),
      .5 + hurt * .4, .25, .6 + hurt * .9, 0xffffff, .4 + hurt * .35);
  }
}

/* ---------- Kamehameha ---------- */
const kame = new THREE.Group();
kame.visible = false;
sc.add(kame);
const glowMesh = (color, opacity) => new THREE.MeshBasicMaterial({
  color, transparent: true, opacity, blending: ADD, depthWrite: false, fog: false, side: THREE.DoubleSide
});
/* tubo de radio 1 y largo 1 que se abre desde la esfera hacia delante (-Z) */
const tube = (start) => new THREE.CylinderGeometry(1, start, 1, 28, 1, true)
  .translate(0, .5, 0).rotateX(-Math.PI / 2);
const ball = new THREE.SphereGeometry(1, 24, 18);
const layers = [[.95, 0x0a46ff, .38], [.66, 0x17a6ff, .55], [.32, 0xeaffff, .92]].map(([w, c, o], i) => {
  const m = glowMesh(c, o);
  if (i < 2) m.blending = THREE.NormalBlending; // azul sólido: no se lava sobre el fondo claro
  const t = new THREE.Mesh(tube(.45), m), head = new THREE.Mesh(ball, m);
  t.renderOrder = head.renderOrder = 2 + i;
  kame.add(t, head);
  return { w, t, head };
});
const orb = new THREE.Mesh(ball, glowMesh(0xffffff, .95)),
  orbShell = new THREE.Mesh(ball, glowMesh(0x39c5ff, .45));
const halo = sprite(GLOW_T, 0x2f9dff, true, kame), heart = sprite(GLOW_T, 0xffffff, true, kame);
halo.visible = heart.visible = true;
kame.add(orb, orbShell);
orbShell.renderOrder = 6; orb.renderOrder = 7;
halo.renderOrder = 5; heart.renderOrder = 8;
/* las chispas del juego eran cuadradas: se redondean */
PL.material.map = GLOW_T;
PL.material.needsUpdate = true;
const ringGeo = new THREE.TorusGeometry(1, .045, 6, 40);
const rings = Array.from({ length: 9 }, () => {
  const r = new THREE.Mesh(ringGeo, glowMesh(0x9fe8ff, .7));
  kame.add(r);
  return r;
});
const sparks = Array.from({ length: 36 }, () => {
  const sp = sprite(GLOW_T, 0xaef0ff, true, kame);
  sp.visible = true;
  sp.renderOrder = 9;
  return sp;
});

function kamehameha(dt, time) {
  BM.visible = BC.visible = BO.visible = false; // fuera los bloques rectangulares
  const on = s.beam > 0 && !s.over;
  kame.visible = on;
  if (!on) return;

  const age = 4.5 - s.beam, w = bw(age), grow = Math.min(1, age / .2);
  const len = 120 * grow, pulse = 1 + Math.sin(time * 34) * .07;
  const fade = Math.min(1, s.beam / .3);
  const radius = Math.max(.55, w * .5) * fade;
  const z0 = -2.6; // la esfera nace justo delante de la proa
  kame.position.set(s.x, s.y, 0);

  for (const l of layers) {
    const r = radius * l.w * pulse;
    l.t.position.z = z0; l.t.scale.set(r, r, len);
    l.head.position.z = z0 - len; l.head.scale.setScalar(r * 1.35);
  }
  const core = (.55 + radius * .22) * pulse;
  orb.position.z = orbShell.position.z = halo.position.z = heart.position.z = z0;
  orb.scale.setScalar(core * .7);
  orbShell.scale.setScalar(core * 1.25);
  halo.scale.setScalar(core * 6);
  halo.material.opacity = .6 * fade;
  heart.scale.setScalar(core * 1.8);

  rings.forEach((r, i) => {
    const k = (time * 1.6 + i / rings.length) % 1;
    r.position.z = z0 - k * Math.min(len, 55);
    r.scale.setScalar(radius * (.65 + .45 * k) * (i % 2 ? 1.12 : .95));
    r.material.opacity = .75 * (1 - k) * grow;
  });
  sparks.forEach((p, i) => {
    const k = (time * (1.1 + (i % 5) * .12) + i / sparks.length) % 1;
    const a = time * 9 + i * 2.4;
    if (i % 3 === 0) {          // energía que converge hacia la esfera
      const d = (1 - k) * core * 4;
      p.position.set(Math.cos(i * 2.4) * d, Math.sin(i * 2.4) * d, z0 + (i % 2 ? d : -d) * .4);
    } else {                    // espiral alrededor del rayo
      const rr = radius * (.8 + .25 * Math.sin(i));
      p.position.set(Math.cos(a) * rr, Math.sin(a) * rr, z0 - k * Math.min(len, 70));
    }
    p.scale.setScalar(.35 + radius * .14);
  });
}

/* ---------- enganche con el juego: se actualiza justo antes de dibujar ---------- */
const draw = R.render.bind(R);
let prev = performance.now(), game = null;
R.render = (scene, camera) => {
  const now = performance.now(), dt = Math.min(.05, (now - prev) / 1000);
  prev = now;
  if (game !== s) { game = s; smoke.clear(); flash.clear(); clearBattles(); } // partida nueva
  battles(dt);
  gameSmoke(dt);
  smoke.update(dt);
  flash.update(dt);
  kamehameha(dt, now / 1000);
  draw(scene, camera);
};
})();
