// 적 10종: 생김새(색·크기)와 움직임(ai)
// ai 종류: patrol(바닥 왕복) fly(물결 비행) hop(점프 추격) charge(돌진) chase(벽 통과 추격)
//          turret(제자리 사격) shooter(떠다니며 조준 사격) dropper(천장에서 떨어짐)
const ENEMY_TYPES = {
  slime:  { name: '슬라임',     ai: 'patrol',  speed: 40,  hp: 1, w: 26, h: 18, color: '#5fd068' },
  beetle: { name: '가시벌레',   ai: 'patrol',  speed: 110, hp: 1, w: 24, h: 16, color: '#c77dff' },
  bat:    { name: '박쥐',       ai: 'fly',     speed: 90,  hp: 1, w: 24, h: 14, color: '#a07cc0' },
  frog:   { name: '점프개구리', ai: 'hop',     speed: 110, hp: 2, w: 24, h: 20, color: '#2fbf71' },
  boar:   { name: '돌격멧돼지', ai: 'charge',  speed: 50,  hp: 2, w: 32, h: 24, color: '#c07a3a' },
  ghost:  { name: '유령',       ai: 'chase',   speed: 45,  hp: 2, w: 24, h: 26, color: '#dfe6ff' },
  turret: { name: '포탑',       ai: 'turret',  speed: 0,   hp: 2, w: 26, h: 26, color: '#9aa5b1' },
  golem:  { name: '골렘',       ai: 'patrol',  speed: 30,  hp: 4, w: 36, h: 44, color: '#8b7d6b' },
  drone:  { name: '드론',       ai: 'shooter', speed: 60,  hp: 1, w: 26, h: 14, color: '#4cc9f0' },
  rock:   { name: '낙하바위',   ai: 'dropper', speed: 0,   hp: 1, w: 28, h: 24, color: '#7d8590' },
};

let enemies = [], bullets = [];

function boxHits(x, y, w, h) {
  for (const px of [x, x + w / 2, x + w - 1]) for (const py of [y, y + h / 2, y + h - 1]) if (solidAt(px, py)) return true;
  return false;
}
function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// 방에 들어올 때 살아 있는 적을 새로 배치
function spawnEnemies(id) {
  bullets = [];
  enemies = [];
  (level.enemies[id] || []).forEach((info, i) => {
    if (info.dead) return;
    const T = ENEMY_TYPES[info.kind];
    const e = { info, T, w: T.w, h: T.h, hp: T.hp, vx: 0, vy: 0, dir: i % 2 ? 1 : -1, t: Math.random() * 2, hurt: 0, state: 'idle' };
    e.x = info.col * TS + (TS - e.w) / 2;
    if (['fly', 'shooter', 'chase'].includes(T.ai)) e.y = 4 * TS;
    else if (T.ai === 'dropper') e.y = TS;
    else e.y = (ROWS - 1) * TS - e.h;
    e.baseY = e.y;
    enemies.push(e);
  });
}

function moveBox(e, dx, dy) {
  let hitX = false, hitY = false;
  const sx = Math.ceil(Math.abs(dx) / 4) || 1;
  for (let i = 0; i < sx; i++) { if (boxHits(e.x + dx / sx, e.y, e.w, e.h)) { hitX = true; break; } e.x += dx / sx; }
  const sy = Math.ceil(Math.abs(dy) / 4) || 1;
  for (let i = 0; i < sy; i++) { if (boxHits(e.x, e.y + dy / sy, e.w, e.h)) { hitY = true; break; } e.y += dy / sy; }
  return { hitX, hitY };
}
const onFloor = e => boxHits(e.x, e.y + 1, e.w, e.h);
const groundAhead = e => solidAt(e.dir > 0 ? e.x + e.w + 2 : e.x - 2, e.y + e.h + 4);

function shoot(e, tx, ty, speed) {
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2, d = Math.hypot(tx - cx, ty - cy) || 1;
  bullets.push({ x: cx - 4, y: cy - 4, w: 8, h: 8, vx: (tx - cx) / d * speed, vy: (ty - cy) / d * speed });
}

function updateEnemies(dt) {
  const pcx = player.x + player.w / 2, pcy = player.y + player.h / 2;
  for (const e of enemies) {
    e.t += dt;
    if (e.hurt > 0) e.hurt -= dt;
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    const T = e.T;
    switch (T.ai) {
      case 'patrol':
      case 'charge': {
        let sp = T.speed;
        if (T.ai === 'charge') {
          if (e.state !== 'charge' && Math.abs(pcy - cy) < 30 && Math.sign(pcx - cx) === e.dir && e.t > 0.6) { e.state = 'charge'; }
          if (e.state === 'charge') sp = 230;
        }
        e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
        const r = moveBox(e, e.dir * sp * dt, e.vy * dt);
        if (r.hitY) e.vy = 0;
        if (r.hitX || (onFloor(e) && !groundAhead(e))) { e.dir *= -1; e.state = 'idle'; e.t = 0; }
        break;
      }
      case 'hop': {
        e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
        if (onFloor(e) && e.vy >= 0) {
          e.vx = 0;
          if (e.t > 1.2) { e.t = 0; e.dir = Math.sign(pcx - cx) || 1; e.vy = -520; e.vx = e.dir * T.speed; }
        }
        const r = moveBox(e, e.vx * dt, e.vy * dt);
        if (r.hitY) e.vy = 0;
        if (r.hitX) e.vx = 0;
        break;
      }
      case 'fly': {
        e.x += e.dir * T.speed * dt;
        if (e.x < TS || e.x + e.w > W - TS) e.dir *= -1;
        e.y = e.baseY + Math.sin(e.t * 3) * 40;
        break;
      }
      case 'chase': {
        const d = Math.hypot(pcx - cx, pcy - cy) || 1;
        e.x += (pcx - cx) / d * T.speed * dt; e.y += (pcy - cy) / d * T.speed * dt;
        e.dir = Math.sign(pcx - cx) || e.dir;
        break;
      }
      case 'turret': {
        e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
        if (moveBox(e, 0, e.vy * dt).hitY) e.vy = 0;
        e.dir = Math.sign(pcx - cx) || 1;
        if (e.t > 2) { e.t = 0; shoot(e, cx + e.dir * 100, cy, 200); }
        break;
      }
      case 'shooter': {
        e.x += e.dir * T.speed * dt;
        if (e.x < TS * 2 || e.x + e.w > W - TS * 2) e.dir *= -1;
        e.y = e.baseY + Math.sin(e.t * 2) * 12;
        if (e.t > 2.2) { e.t = 0; shoot(e, pcx, pcy, 170); }
        break;
      }
      case 'dropper': {
        if (e.state === 'idle' && Math.abs(pcx - cx) < 30 && pcy > cy) { e.state = 'fall'; e.vy = 0; }
        if (e.state === 'fall') {
          e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
          if (moveBox(e, 0, e.vy * dt).hitY) { e.state = 'wait'; e.t = 0; }
        } else if (e.state === 'wait' && e.t > 1) e.state = 'rise';
        else if (e.state === 'rise') { e.y -= 60 * dt; if (e.y <= e.baseY) { e.y = e.baseY; e.state = 'idle'; } }
        break;
      }
    }
  }
  // 방 밖으로 떨어진 적은 사라짐
  enemies = enemies.filter(e => e.y < RH);

  for (const b of bullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
  bullets = bullets.filter(b => !solidAt(b.x + 4, b.y + 4) && b.x > -10 && b.x < W + 10 && b.y > -10 && b.y < RH + 10);
}

// 검에 맞았는지
function swordHit(box) {
  for (const e of enemies) {
    if (e.hurt > 0 || !overlap(box, e)) continue;
    e.hp--; e.hurt = 0.3;
    e.x += player.facing * 12;
    if (e.hp <= 0) e.info.dead = true; // 한 번 쓰러뜨린 적은 다시 나오지 않음
  }
  enemies = enemies.filter(e => e.hp > 0);
  bullets = bullets.filter(b => !overlap(box, b)); // 총알도 벨 수 있음
}

// 주인공이 닿았는지 (적 몸 또는 총알)
function touchingDanger() {
  for (const e of enemies) if (overlap(player, e)) return e.x + e.w / 2;
  const b = bullets.find(b => overlap(player, b));
  if (b) { bullets = bullets.filter(o => o !== b); return b.x; }
  return null;
}

function drawEnemies() {
  for (const e of enemies) {
    if (e.hurt > 0 && Math.floor(e.hurt * 20) % 2) continue;
    const { x, y, w, h } = e, T = e.T;
    ctx.fillStyle = T.color;
    switch (e.info.kind) {
      case 'slime':
        ctx.beginPath(); ctx.ellipse(x + w / 2, y + h, w / 2, h, 0, Math.PI, 0); ctx.fill(); break;
      case 'beetle':
        ctx.beginPath(); ctx.ellipse(x + w / 2, y + h, w / 2, h, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fff'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + 4 + k * 7, y + 6); ctx.lineTo(x + 7 + k * 7, y - 3); ctx.lineTo(x + 10 + k * 7, y + 6); ctx.fill(); }
        break;
      case 'bat':
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w / 2, y + h); ctx.lineTo(x + w, y); ctx.lineTo(x + w / 2, y + h / 2); ctx.fill(); break;
      case 'ghost':
        ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.fill(); ctx.globalAlpha = 1; break;
      case 'turret':
        ctx.fillRect(x, y + 8, w, h - 8); ctx.fillRect(e.dir > 0 ? x + w - 4 : x - 8, y + 12, 12, 6); break;
      case 'drone':
        ctx.fillRect(x, y + 4, w, h - 4); ctx.fillRect(x - 4, y, 10, 3); ctx.fillRect(x + w - 6, y, 10, 3); break;
      case 'rock':
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w / 2, y + h); ctx.fill(); break;
      default:
        ctx.fillRect(x, y, w, h);
    }
    // 눈
    if (!['rock', 'turret'].includes(e.info.kind)) {
      ctx.fillStyle = '#111';
      ctx.fillRect(x + w / 2 + e.dir * w / 5 - 2, y + Math.min(8, h / 2 - 2), 4, 4);
    }
  }
  ctx.fillStyle = '#ff9f1c';
  for (const b of bullets) { ctx.beginPath(); ctx.arc(b.x + 4, b.y + 4, 4, 0, Math.PI * 2); ctx.fill(); }
}
