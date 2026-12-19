// 적 10종: 모두 무섭게 생긴 로봇. 크기와 체력이 전부 다르고, 일부는 투사체를 쏘거나 던짐.
// ai 종류
//   crawl  : 바닥을 빠르게 왕복
//   swoop  : 천장에 매달려 있다가 가까이 오면 깨어나 덮침
//   roll   : 굴러다니는 톱날. 등이 가시라 위에서 내려찍기(포고)가 안 통함
//   hop    : 웅크렸다가 주인공 쪽으로 점프
//   sniper : 떠다니며 거리를 두고, 조준선을 보여준 뒤 빠른 탄 발사      (투사체)
//   bomber : 바닥에서 포물선으로 폭탄을 던짐                           (투사체)
//   charge : 같은 높이에서 마주치면 "!" 후 돌진, 벽에 부딪히면 잠시 기절
//   phase  : 벽을 통과해 따라옴. 보였다 안 보였다 하며 보일 때만 맞음
//   turret : 제자리에서 번쩍인 뒤 3연발                                (투사체)
//   golem  : 크고 느림. 가까이 가면 땅을 내리쳐 바닥을 타고 가는 충격파  (투사체)
const ENEMY_TYPES = {
  crawler: { name: '크롤봇',     ai: 'crawl',  speed: 120, hp: 1,  w: 18, h: 14, color: '#8d99a6' },
  buzzer:  { name: '버즈봇',     ai: 'swoop',  speed: 150, hp: 2,  w: 22, h: 16, color: '#6c7a89' },
  saw:     { name: '톱날바퀴',   ai: 'roll',   speed: 90,  hp: 3,  w: 26, h: 26, color: '#b0b8c1', spiky: true },
  hopper:  { name: '스프링봇',   ai: 'hop',    speed: 140, hp: 4,  w: 26, h: 30, color: '#7a8f6a' },
  sniper:  { name: '저격드론',   ai: 'sniper', speed: 70,  hp: 5,  w: 32, h: 20, color: '#4a6378' },
  bomber:  { name: '폭탄봇',     ai: 'bomber', speed: 35,  hp: 6,  w: 30, h: 36, color: '#7b5f4a' },
  ram:     { name: '돌격봇',     ai: 'charge', speed: 55,  hp: 7,  w: 42, h: 30, color: '#8a4b3a' },
  phantom: { name: '망령봇',     ai: 'phase',  speed: 55,  hp: 8,  w: 34, h: 42, color: '#9b8fb5' },
  turret:  { name: '포탑봇',     ai: 'turret', speed: 0,   hp: 9,  w: 38, h: 46, color: '#5e6670' },
  golem:   { name: '거대골렘봇', ai: 'golem',  speed: 28,  hp: 10, w: 52, h: 62, color: '#57534e', heavy: true },
};

let enemies = [], bullets = [];

function boxHits(x, y, w, h) {
  const xs = [x, x + w / 2, x + w - 1], ys = [y, y + h / 2, y + h - 1];
  if (w > 40) xs.push(x + w / 4, x + w * 3 / 4);
  if (h > 40) ys.push(y + h / 4, y + h * 3 / 4);
  for (const px of xs) for (const py of ys) if (solidAt(px, py)) return true;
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
    const e = { info, T, w: T.w, h: T.h, hp: T.hp, vx: 0, vy: 0, kbx: 0, dir: i % 2 ? 1 : -1,
                t: Math.random() * 1.5, hurt: 0, flash: 0, state: 'idle', alpha: 1 };
    e.x = Math.max(TS, Math.min(W - TS - e.w, info.col * TS + (TS - e.w) / 2));
    if (T.ai === 'swoop') { e.y = TS + 2; e.state = 'sleep'; }
    else if (T.ai === 'sniper') e.y = 5 * TS;   // 점프 한 번으로 칼이 닿는 높이
    else if (T.ai === 'phase') e.y = 3 * TS;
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

function shoot(e, tx, ty, speed, extra = {}) {
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2, d = Math.hypot(tx - cx, ty - cy) || 1;
  bullets.push({ x: cx - 5, y: cy - 5, w: 10, h: 10, vx: (tx - cx) / d * speed, vy: (ty - cy) / d * speed, kind: 'shot', ...extra });
}

// 땅을 걷는 적 공통: 중력 + 밀려남 + 이동
function walk(e, dt, speed) {
  e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
  const r = moveBox(e, e.dir * speed * dt + e.kbx * dt, e.vy * dt);
  if (r.hitY) e.vy = 0;
  return r;
}

function updateEnemies(dt) {
  const pcx = player.x + player.w / 2, pcy = player.y + player.h / 2;
  for (const e of enemies) {
    e.t += dt;
    if (e.hurt > 0) e.hurt -= dt;
    if (e.flash > 0) e.flash -= dt;
    e.kbx *= Math.pow(0.0005, dt);           // 맞고 밀려난 속도는 빠르게 줄어듦
    if (Math.abs(e.kbx) < 5) e.kbx = 0;
    // 경직: 맞은 직후 잠깐 아무 행동도 못 하고 뒤로 밀리기만 함
    if (e.stun > 0) {
      e.stun -= dt;
      const flying = ['swoop', 'sniper', 'phase'].includes(e.T.ai);
      if (!flying) e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
      const r = flying ? (e.x += e.kbx * dt, { hitY: false }) : moveBox(e, e.kbx * dt, e.vy * dt);
      if (r.hitY) e.vy = 0;
      continue;
    }
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    const T = e.T, dx = pcx - cx, dy = pcy - cy;
    const sameLevel = Math.abs(player.y + player.h - (e.y + e.h)) < 34;
    switch (T.ai) {
      case 'crawl':
      case 'roll': {
        const r = walk(e, dt, e.kbx ? 0 : T.speed);
        if (r.hitX || (onFloor(e) && !groundAhead(e))) e.dir *= -1;
        e.spin = (e.spin || 0) + e.dir * T.speed * dt / 13;
        break;
      }
      case 'swoop': {
        if (e.state === 'sleep') {
          if (Math.hypot(dx, dy) < 190 || (Math.abs(dx) < 110 && dy > 0)) { e.state = 'wake'; e.t = 0; }
        } else if (e.state === 'wake') {
          if (e.t > 0.35) { e.state = 'fly'; e.t = 0; }
        } else {
          e.dir = Math.sign(dx) || e.dir;
          const tx = Math.max(-T.speed, Math.min(T.speed, dx * 2));
          e.vx += (tx - e.vx) * Math.min(1, dt * 2.5);
          const ty = pcy - 10 + Math.sin(e.t * 4) * 45;
          e.vy += ((ty - cy) * 2.2 - e.vy) * Math.min(1, dt * 3);
          const r = moveBox(e, e.vx * dt + e.kbx * dt, e.vy * dt);
          if (r.hitX) e.vx = -e.vx * 0.5;
        }
        break;
      }
      case 'hop': {
        e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
        if (onFloor(e) && e.vy >= 0) {
          e.vx = 0;
          if (e.state === 'idle' && e.t > 0.9) { e.state = 'crouch'; e.t = 0; e.dir = Math.sign(dx) || 1; }
          else if (e.state === 'crouch' && e.t > 0.3) {
            e.state = 'idle'; e.t = 0;
            e.vy = -(420 + Math.random() * 180); e.vx = e.dir * T.speed;
          }
        }
        const r = moveBox(e, e.vx * dt + e.kbx * dt, e.vy * dt);
        if (r.hitY) e.vy = 0;
        if (r.hitX) { e.vx = 0; }
        break;
      }
      case 'sniper': {
        e.dir = Math.sign(dx) || e.dir;
        const want = Math.abs(dx) < 170 ? -Math.sign(dx) : Math.abs(dx) > 260 ? Math.sign(dx) : 0;  // 거리 유지
        const r = moveBox(e, want * T.speed * dt + e.kbx * dt, (e.baseY + Math.sin(e.t * 2) * 14 - e.y) * dt * 3);
        if (r.hitX) e.baseY = e.baseY === 5 * TS ? 4.5 * TS : 5 * TS;
        if (e.state === 'idle' && e.t > 1.6) { e.state = 'aim'; e.t = 0; e.aim = { x: pcx, y: pcy }; }
        else if (e.state === 'aim') {
          e.aim.x += (pcx - e.aim.x) * Math.min(1, dt * 2); e.aim.y += (pcy - e.aim.y) * Math.min(1, dt * 2);
          if (e.t > 0.7) { shoot(e, e.aim.x, e.aim.y, 300); e.state = 'idle'; e.t = 0; }
        }
        break;
      }
      case 'bomber': {
        if (e.state === 'idle') {
          walk(e, dt, 0);
          e.dir = Math.sign(dx) || e.dir;
          if (e.t > 1.8 && Math.abs(dx) < 420) { e.state = 'throw'; e.t = 0; }
        } else {
          walk(e, dt, 0);
          if (e.t > 0.4) {
            // 포물선: 주인공 위치에 떨어지도록 날아가는 시간 0.9초
            const ft = 0.9, sx = e.x + e.w / 2, sy = e.y + 4;
            bullets.push({ x: sx - 7, y: sy - 7, w: 14, h: 14, vx: (pcx - sx) / ft, vy: (pcy - sy) / ft - 0.5 * GRAVITY * 0.55 * ft,
                           grav: GRAVITY * 0.55, kind: 'bomb' });
            e.state = 'idle'; e.t = 0;
          }
        }
        break;
      }
      case 'charge': {
        let sp = T.speed;
        if (e.state === 'idle' && sameLevel && Math.sign(dx) === e.dir && Math.abs(dx) < 380 && e.t > 0.8) { e.state = 'windup'; e.t = 0; }
        if (e.state === 'windup') { sp = 0; if (e.t > 0.5) { e.state = 'charge'; e.t = 0; } }
        else if (e.state === 'charge') sp = 290;
        else if (e.state === 'stun') { sp = 0; if (e.t > 1.3) { e.state = 'idle'; e.t = 0; } }
        const r = walk(e, dt, sp);
        if (r.hitX || (onFloor(e) && !groundAhead(e))) {
          if (e.state === 'charge') { e.state = 'stun'; e.t = 0; if (r.hitX) addShake(5); }
          else if (e.state === 'idle') { e.dir *= -1; e.t = 0; }
          if (e.state === 'stun') e.dir *= -1;
        }
        break;
      }
      case 'phase': {
        // 2.4초 보이고 1.4초 사라짐. 사라졌을 때는 더 빠르고, 맞지도 않고 때리지도 않음
        const cyc = e.t % 3.8;
        e.ghost = cyc > 2.4;
        e.alpha = e.ghost ? 0.15 : cyc < 0.3 ? cyc / 0.3 : 0.9;
        const sp = T.speed * (e.ghost ? 2 : 1), d = Math.hypot(dx, dy) || 1;
        e.x += (dx / d * sp + e.kbx) * dt; e.y += dy / d * sp * dt;
        e.x = Math.max(0, Math.min(W - e.w, e.x)); e.y = Math.max(0, Math.min(RH - e.h, e.y));
        e.dir = Math.sign(dx) || e.dir;
        break;
      }
      case 'turret': {
        walk(e, dt, 0);
        e.dir = Math.sign(dx) || 1;
        if (e.state === 'idle' && e.t > 2.2) { e.state = 'warn'; e.t = 0; }
        else if (e.state === 'warn' && e.t > 0.45) { e.state = 'fire'; e.t = 0; e.shots = 0; }
        else if (e.state === 'fire' && e.t > e.shots * 0.16) {
          const by = e.y + 14;
          bullets.push({ x: e.dir > 0 ? e.x + e.w : e.x - 10, y: by, w: 10, h: 8, vx: e.dir * 260, vy: 0, kind: 'shot' });
          if (++e.shots >= 3) { e.state = 'idle'; e.t = 0; }
        }
        break;
      }
      case 'golem': {
        if (e.state === 'idle') {
          const r = walk(e, dt, e.kbx ? 0 : T.speed);
          if (r.hitX || (onFloor(e) && !groundAhead(e))) e.dir *= -1;
          if (Math.abs(dx) < 200 && e.t > 1.5 && onFloor(e)) { e.state = 'raise'; e.t = 0; e.dir = Math.sign(dx) || e.dir; }
        } else if (e.state === 'raise') {
          walk(e, dt, 0);
          if (e.t > 0.7) {
            e.state = 'slam'; e.t = 0; addShake(9);
            const fy = e.y + e.h - 16;
            for (const s of [-1, 1]) bullets.push({ x: s > 0 ? e.x + e.w : e.x - 18, y: fy, w: 18, h: 16, vx: s * 230, vy: 0, kind: 'wave' });
            burst(e.x + e.w / 2, e.y + e.h, '#a8a29e', 14, 180);
          }
        } else { walk(e, dt, 0); if (e.t > 0.9) { e.state = 'idle'; e.t = 0; } }
        break;
      }
    }
  }
  // 적은 방 밖으로 나가지 않음: 문·천장 구멍·바닥 구멍 쪽으로 가도 방 안쪽 벽 안에 붙잡아 둠
  for (const e of enemies) {
    if (e.x < TS) { e.x = TS; if (e.dir < 0) e.dir = 1; e.kbx = 0; }
    if (e.x > W - TS - e.w) { e.x = W - TS - e.w; if (e.dir > 0) e.dir = -1; e.kbx = 0; }
    if (e.y < TS) { e.y = TS; if (e.vy < 0) e.vy = 0; }
    const floorTop = (ROWS - 1) * TS;
    if (e.y + e.h > floorTop) { e.y = floorTop - e.h; if (e.vy > 0) e.vy = 0; }
  }

  for (const b of bullets) {
    if (b.grav) b.vy += b.grav * dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.kind === 'bomb' && solidAt(b.x + 7, b.y + 7)) { b.dead = true; explode(b); }
  }
  bullets = bullets.filter(b => !b.dead && !(b.kind !== 'bomb' && solidAt(b.x + b.w / 2, b.y + b.h / 2)) &&
                                b.x > -20 && b.x < W + 20 && b.y > -200 && b.y < RH + 20);
}

// 폭탄이 터지면 작은 파편 4개가 사방으로
function explode(b) {
  burst(b.x + 7, b.y + 7, '#ff9f1c', 16, 220);
  addShake(4);
  for (const [vx, vy] of [[-160, -260], [160, -260], [-90, -380], [90, -380]])
    bullets.push({ x: b.x + 3, y: b.y - 4, w: 7, h: 7, vx, vy, grav: GRAVITY * 0.7, kind: 'frag' });
}

// 검에 맞았는지. 맞힌 수와 위로 튕길지(포고)를 돌려줌
function swordHit(box, down) {
  let hit = 0, bounce = false, clank = false;
  for (const e of enemies) {
    if (e.hurt > 0 || !overlap(box, e)) continue;
    if (e.ghost) continue;                                   // 사라진 망령봇은 안 맞음
    if (down && e.T.spiky) { clank = true; e.hurt = 0.2; continue; } // 톱날 위는 포고 불가
    damageEnemy(e, player.facing, down ? 0 : 320);
    hit++;
    if (down) bounce = true;
  }
  enemies = enemies.filter(e => e.hp > 0);
  const before = bullets.length;
  bullets = bullets.filter(b => b.kind === 'wave' || !overlap(box, b));   // 탄·폭탄은 벨 수 있음 (충격파는 점프로 피하기)
  if (bullets.length < before) { hit++; if (down) bounce = true; }
  if (clank) { burst(box.x + box.w / 2, box.y + 8, '#cfd8dc', 6, 150); bounce = true; }
  return { hit, bounce };
}

// 적에게 피해 1 + 경직 + 밀려남 (검·총 공통)
function damageEnemy(e, dir, push) {
  e.hp--; e.hurt = 0.28; e.flash = 0.12;
  e.stun = e.T.heavy ? 0.18 : 0.4;                 // 경직: 거대골렘봇은 짧게
  e.kbx = e.T.heavy ? 0 : dir * push;
  if (e.state === 'charge' || e.state === 'windup') e.state = 'stun', e.t = 0;
  else if (['aim', 'warn', 'fire', 'throw', 'raise', 'crouch'].includes(e.state)) { e.state = 'idle'; e.t = 0; } // 공격 준비가 끊김
  else if (e.state === 'sleep' || e.state === 'wake') { e.state = 'fly'; e.t = 0; }
  const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
  burst(ex, ey, '#fff3b0', 10, 220);
  if (e.hp <= 0) {
    e.info.dead = true;                                    // 한 번 쓰러뜨린 적은 다시 나오지 않음
    burst(ex, ey, e.T.color, 22, 260); burst(ex, ey, '#ff4d4d', 8, 160);
    floatText(ex, e.y - 6, '+100', '#f5d90a');
    addShake(e.T.heavy ? 10 : 5);
    maybeDrop(ex, ey);
  }
}

// 주인공 총알이 적에 맞았는지. 맞으면 true
function shotHit(s) {
  for (const e of enemies) {
    if (e.ghost || !overlap(s, e)) continue;
    damageEnemy(e, Math.sign(s.vx), 200);
    enemies = enemies.filter(o => o.hp > 0);
    return true;
  }
  return false;
}

// 주인공이 닿았는지 (적 몸 또는 탄). 닿은 쪽의 x 좌표를 돌려줌
function touchingDanger() {
  for (const e of enemies) {
    if (e.ghost || (e.T.ai === 'swoop' && e.state === 'sleep')) continue;
    if (overlap(player, shrink(e))) return e.x + e.w / 2;
  }
  const b = bullets.find(b => overlap(player, b));
  if (b) { if (b.kind === 'bomb') explode(b); bullets = bullets.filter(o => o !== b); return b.x; }
  return null;
}
const shrink = e => ({ x: e.x + 3, y: e.y + 3, w: e.w - 6, h: e.h - 3 });

// ---------- 그리기: 무서운 로봇들 ----------
function redEye(x, y, r = 3) {
  ctx.fillStyle = 'rgba(255,40,40,.35)'; ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff2b2b'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd0d0'; ctx.fillRect(x - 1, y - 1, 1.5, 1.5);
}
function teeth(x, y, w, n, h = 5) {
  ctx.fillStyle = '#111'; ctx.fillRect(x, y, w, h + 2);
  ctx.fillStyle = '#e8e8e8';
  for (let i = 0; i < n; i++) { const tx = x + i * w / n; ctx.beginPath(); ctx.moveTo(tx, y); ctx.lineTo(tx + w / n / 2, y + h); ctx.lineTo(tx + w / n, y); ctx.fill(); }
}
function rivets(x, y, w) { ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 3; i < w - 2; i += 8) ctx.fillRect(x + i, y, 2, 2); }

function drawEnemies() {
  for (const e of enemies) {
    const { w, h, dir: f } = e, T = e.T;
    const jig = e.stun > 0 ? (Math.random() - 0.5) * 4 : 0;   // 경직 중 부들부들
    const x = e.x + jig, y = e.y;
    ctx.save();
    ctx.globalAlpha = e.alpha;
    const base = e.flash > 0 ? '#ffffff' : T.color;
    const dark = e.flash > 0 ? '#ffffff' : '#2b2f36';
    const ex = f > 0 ? x + w * 0.68 : x + w * 0.32;   // 앞쪽 눈 위치
    switch (e.info.kind) {
      case 'crawler': {           // 거미 다리 작은 로봇
        ctx.strokeStyle = dark; ctx.lineWidth = 2;
        const s = Math.sin(e.t * 20) * 3;
        for (const k of [-1, 1]) for (const j of [0, 1]) { ctx.beginPath(); ctx.moveTo(x + w / 2 + k * 4, y + 7); ctx.lineTo(x + w / 2 + k * (9 + j * 4), y + 2 + (j ? s : -s)); ctx.lineTo(x + w / 2 + k * (10 + j * 5), y + h); ctx.stroke(); }
        ctx.fillStyle = base; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 7, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
        redEye(ex, y + 6, 2);
        break;
      }
      case 'buzzer': {            // 톱날 날개 드론
        ctx.fillStyle = base; ctx.fillRect(x + 5, y + 4, w - 10, h - 6);
        ctx.fillStyle = dark;
        const wing = e.state === 'sleep' ? 2 : Math.abs(Math.sin(e.t * 30)) * 8 + 2;
        ctx.fillRect(x - 3, y + 2, 9, wing); ctx.fillRect(x + w - 6, y + 2, 9, wing);
        if (e.state === 'sleep') { ctx.fillStyle = '#552222'; ctx.fillRect(x + 8, y + 8, 6, 2); }
        else redEye(x + w / 2, y + 9, 3);
        teeth(x + 6, y + h - 4, w - 12, 3, 4);
        break;
      }
      case 'saw': {               // 회전 톱날 바퀴
        ctx.translate(x + w / 2, y + h / 2); ctx.rotate(e.spin || 0);
        ctx.fillStyle = e.flash > 0 ? '#fff' : '#d6dde3';
        ctx.beginPath();
        for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 10 : 14; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.fill();
        ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(-(e.spin || 0)); redEye(f * 2, 0, 3);
        break;
      }
      case 'hopper': {            // 용수철 다리 로봇
        const crouch = e.state === 'crouch' ? 6 : 0;
        ctx.strokeStyle = '#c0c6cc'; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i <= 4; i++) ctx.lineTo(x + w / 2 + (i % 2 ? 5 : -5), y + 18 + crouch / 2 + i * (12 - crouch) / 4);
        ctx.stroke();
        ctx.fillStyle = base; ctx.fillRect(x + 2, y + crouch, w - 4, 18);
        ctx.fillStyle = dark; ctx.fillRect(x + 4, y + crouch + 4, w - 8, 7);
        redEye(ex, y + crouch + 7, 3);
        teeth(x + 5, y + crouch + 12, w - 10, 4, 4);
        break;
      }
      case 'sniper': {            // 외눈 저격 드론
        if (e.state === 'aim') {
          ctx.strokeStyle = `rgba(255,40,40,${0.3 + e.t})`; ctx.lineWidth = 1 + e.t * 2;
          ctx.beginPath(); ctx.moveTo(x + w / 2, y + h / 2); ctx.lineTo(e.aim.x, e.aim.y); ctx.stroke();
        }
        ctx.fillStyle = dark; ctx.fillRect(x - 4, y, w + 8, 3); ctx.fillRect(x + w / 2 - 1, y, 2, 5);
        ctx.fillStyle = base; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 12, w / 2, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x + w / 2, y + 12, 6, 0, Math.PI * 2); ctx.fill();
        redEye(x + w / 2 + f * 2, y + 12, e.state === 'aim' ? 4 : 3);
        break;
      }
      case 'bomber': {            // 등에 폭탄을 멘 뚱뚱한 로봇
        ctx.fillStyle = dark; ctx.fillRect(x + 6, y + h - 8, 7, 8); ctx.fillRect(x + w - 13, y + h - 8, 7, 8);
        ctx.fillStyle = base; ctx.fillRect(x + 2, y + 8, w - 4, h - 16);
        ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(f > 0 ? x + 4 : x + w - 4, y + 8, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff9f1c'; ctx.fillRect(f > 0 ? x + 3 : x + w - 5, y - 2, 2, 4);
        const arm = e.state === 'throw' ? -10 : 4;
        ctx.fillStyle = dark; ctx.fillRect(f > 0 ? x + w - 4 : x - 4, y + 12 + arm, 8, 12);
        redEye(ex - f * 3, y + 15, 2.5); redEye(ex + f * 4, y + 15, 2.5);
        teeth(x + 7, y + 22, w - 14, 5, 5);
        rivets(x + 2, y + 9, w - 4);
        break;
      }
      case 'ram': {               // 뿔 달린 돌격 로봇
        ctx.fillStyle = dark; ctx.fillRect(x + 6, y + h - 7, 8, 7); ctx.fillRect(x + w - 14, y + h - 7, 8, 7);
        ctx.fillStyle = base; ctx.fillRect(x + 2, y + 4, w - 4, h - 11);
        ctx.fillStyle = '#e8e8e8';
        const hx = f > 0 ? x + w - 2 : x + 2;
        ctx.beginPath(); ctx.moveTo(hx, y + 6); ctx.lineTo(hx + f * 14, y + 1); ctx.lineTo(hx, y + 14); ctx.fill();
        ctx.beginPath(); ctx.moveTo(hx, y + 14); ctx.lineTo(hx + f * 12, y + 18); ctx.lineTo(hx, y + 20); ctx.fill();
        redEye(f > 0 ? x + w - 10 : x + 10, y + 10, 3);
        teeth(f > 0 ? x + w - 18 : x + 4, y + 16, 14, 3, 4);
        rivets(x + 2, y + 5, w - 4);
        if (e.state === 'windup') { ctx.fillStyle = '#ff3b3b'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('!', x + w / 2 - 3, y - 8); }
        if (e.state === 'stun') { ctx.fillStyle = '#f5d90a'; for (let i = 0; i < 3; i++) { const a = e.t * 6 + i * 2.1; ctx.fillRect(x + w / 2 + Math.cos(a) * 12, y - 6 + Math.sin(a) * 3, 4, 4); } }
        break;
      }
      case 'phantom': {           // 해골 얼굴 유령 로봇
        ctx.fillStyle = base;
        ctx.beginPath(); ctx.arc(x + w / 2, y + 14, w / 2, Math.PI, 0);
        for (let i = 0; i <= 4; i++) ctx.lineTo(x + w - i * w / 4, y + h - (i % 2 ? 8 : 0) + Math.sin(e.t * 6 + i) * 2);
        ctx.fill();
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x + w / 2 - 7, y + 14, 5, 0, Math.PI * 2); ctx.arc(x + w / 2 + 7, y + 14, 5, 0, Math.PI * 2); ctx.fill();
        if (!e.ghost) { redEye(x + w / 2 - 7, y + 14, 2); redEye(x + w / 2 + 7, y + 14, 2); }
        teeth(x + 9, y + 24, w - 18, 5, 5);
        break;
      }
      case 'turret': {            // 포신 달린 요새 로봇
        ctx.fillStyle = dark; ctx.fillRect(x, y + h - 8, w, 8);
        ctx.fillStyle = base; ctx.fillRect(x + 3, y + 10, w - 6, h - 18);
        ctx.fillRect(x + 7, y + 2, w - 14, 10);
        ctx.fillStyle = e.state === 'warn' && Math.floor(e.t * 16) % 2 ? '#ffec80' : '#3a3f45';
        ctx.fillRect(f > 0 ? x + w - 4 : x - 14, y + 13, 18, 8);
        redEye(x + w / 2, y + 7, e.state === 'warn' ? 4 : 3);
        teeth(x + 7, y + 26, w - 14, 5, 5);
        rivets(x + 3, y + 36, w - 6);
        break;
      }
      case 'golem': {             // 거대한 강철 골렘
        const raise = e.state === 'raise' ? -Math.min(1, e.t / 0.7) * 18 : 0;
        ctx.fillStyle = dark; ctx.fillRect(x + 8, y + h - 14, 13, 14); ctx.fillRect(x + w - 21, y + h - 14, 13, 14);
        ctx.fillStyle = base; ctx.fillRect(x + 4, y + 16, w - 8, h - 30);
        ctx.fillStyle = e.flash > 0 ? '#fff' : '#6b6560'; ctx.fillRect(x + 12, y, w - 24, 20);
        ctx.fillStyle = dark; ctx.fillRect(x - 6, y + 20 + raise, 12, 26); ctx.fillRect(x + w - 6, y + 20 + raise, 12, 26);
        redEye(x + w / 2 - 8, y + 9, 3.5); redEye(x + w / 2 + 8, y + 9, 3.5);
        teeth(x + 14, y + 30, w - 28, 6, 7);
        ctx.fillStyle = '#ff5a1f'; ctx.fillRect(x + w / 2 - 4, y + 44, 8, 6);   // 가슴 용광로
        rivets(x + 4, y + 18, w - 8); rivets(x + 4, y + h - 16, w - 8);
        break;
      }
    }
    // 큰 적은 남은 체력 막대
    if (T.hp >= 4 && e.hp < T.hp) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#000a'; ctx.fillRect(x, y - 8, w, 4);
      ctx.fillStyle = '#ff4d4d'; ctx.fillRect(x, y - 8, w * e.hp / T.hp, 4);
    }
    ctx.restore();
  }
  for (const b of bullets) {
    if (b.kind === 'wave') {
      ctx.fillStyle = '#ff8a3d';
      ctx.beginPath(); ctx.moveTo(b.x, b.y + b.h); ctx.lineTo(b.x + b.w / 2, b.y); ctx.lineTo(b.x + b.w, b.y + b.h); ctx.fill();
    } else if (b.kind === 'bomb') {
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(b.x + 7, b.y + 7, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = Math.floor(performance.now() / 80) % 2 ? '#ff3b3b' : '#ffec80'; ctx.fillRect(b.x + 6, b.y - 3, 3, 4);
    } else {
      ctx.fillStyle = 'rgba(255,90,40,.35)'; ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, 0, Math.PI * 2); ctx.fill();
    }
  }
}
