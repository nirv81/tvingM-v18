// 적 30종: FJ 디자인 시트의 무서운 로봇 30가지. 움직임(ai)은 아래 10가지를 3종씩 나눠 씀.
// 크기는 30종 전부 다르고, 체력은 1~10. 일부는 투사체를 쏘거나 던짐.
// ai 종류
//   crawl  : 바닥을 빠르게 왕복
//   swoop  : 천장에 매달려 있다가 가까이 오면 깨어나 덮침
//   roll   : 굴러다니는 가시·톱날 로봇. 위에서 내려찍기(포고)가 안 통함
//   hop    : 웅크렸다가 주인공 쪽으로 점프
//   sniper : 떠다니며 거리를 두고, 조준선을 보여준 뒤 빠른 탄 발사      (투사체)
//   bomber : 바닥에서 포물선으로 폭탄을 던짐                           (투사체)
//   charge : 같은 높이에서 마주치면 "!" 후 돌진, 벽에 부딪히면 잠시 기절
//   phase  : 벽을 통과해 따라옴. 보였다 안 보였다 하며 보일 때만 맞음
//   turret : 제자리에서 번쩍인 뒤 3연발                                (투사체)
//   golem  : 크고 느림. 가까이 가면 땅을 내리쳐 바닥을 타고 가는 충격파  (투사체)
// 키 eNN = FJ 디자인 시트 번호 (assets/enemies/eNN.png). flip: 시트에서 왼쪽을 보고 있는 그림
const ENEMY_TYPES = {
  e02: { name: '크롤봇', ai: 'crawl', speed: 120, hp: 1, w: 26, h: 16, color: '#58585f' },
  e13: { name: '고철워커', ai: 'crawl', speed: 95, hp: 1, w: 24, h: 25, color: '#4f5260' },
  e18: { name: '메카거미', ai: 'crawl', speed: 140, hp: 2, w: 36, h: 26, color: '#616064' },
  e04: { name: '버즈봇', ai: 'swoop', speed: 150, hp: 2, w: 24, h: 22, color: '#838574' },
  e01: { name: '추적드론', ai: 'swoop', speed: 170, hp: 2, w: 21, h: 21, color: '#66798e' },
  e11: { name: '번개드론', ai: 'swoop', speed: 125, hp: 3, w: 34, h: 24, color: '#4d7495' },
  e22: { name: '톱날바퀴', ai: 'roll', speed: 90, hp: 3, w: 34, h: 20, color: '#6b6a6d', spiky: true },
  e03: { name: '구르는공봇', ai: 'roll', speed: 110, hp: 3, w: 26, h: 23, color: '#6a7787', spiky: true, spin: true },
  e16: { name: '번개구슬', ai: 'roll', speed: 75, hp: 4, w: 30, h: 20, color: '#4d94b7', spiky: true, spin: true },
  e05: { name: '스프링봇', ai: 'hop', speed: 140, hp: 4, w: 27, h: 23, color: '#6b6763' },
  e10: { name: '미사일호퍼', ai: 'hop', speed: 120, hp: 5, w: 29, h: 30, color: '#6b6863' },
  e23: { name: '칼날로보', ai: 'hop', speed: 160, hp: 4, w: 40, h: 25, color: '#526c8a' },
  e07: { name: '플라즈마눈', ai: 'sniper', speed: 80, hp: 5, w: 23, h: 25, color: '#7088b2' },
  e17: { name: '떠다니는눈', ai: 'sniper', speed: 70, hp: 5, w: 30, h: 30, color: '#8a7cb0', flip: true },
  e27: { name: '궤도광선기', ai: 'sniper', speed: 60, hp: 6, w: 40, h: 34, color: '#7aa2b2' },
  e26: { name: '박격포봇', ai: 'bomber', speed: 35, hp: 6, w: 31, h: 31, color: '#585a55' },
  e12: { name: '화염전차', ai: 'bomber', speed: 40, hp: 6, w: 33, h: 30, color: '#696367' },
  e19: { name: '독액탱크', ai: 'bomber', speed: 30, hp: 7, w: 44, h: 26, color: '#4d6c44' },
  e08: { name: '드릴딱정벌레', ai: 'charge', speed: 55, hp: 7, w: 44, h: 25, color: '#635c56' },
  e09: { name: '방패병봇', ai: 'charge', speed: 50, hp: 7, w: 35, h: 31, color: '#6594a5' },
  e28: { name: '중전차', ai: 'charge', speed: 45, hp: 8, w: 58, h: 36, color: '#525f6e' },
  e21: { name: '음파봇', ai: 'phase', speed: 55, hp: 8, w: 30, h: 35, color: '#4b5a6e' },
  e20: { name: '로켓폭격기', ai: 'phase', speed: 60, hp: 8, w: 44, h: 35, color: '#616a71' },
  e30: { name: '파멸의핵', ai: 'phase', speed: 50, hp: 9, w: 48, h: 26, color: '#7a6a7a' },
  e06: { name: '레이저포탑', ai: 'turret', speed: 0, hp: 8, w: 40, h: 23, color: '#617a8c', flip: true },
  e15: { name: '저격봇', ai: 'turret', speed: 0, hp: 9, w: 42, h: 36, color: '#585663' },
  e25: { name: '플라즈마메카', ai: 'turret', speed: 0, hp: 9, w: 36, h: 33, color: '#6e76a7' },
  e14: { name: '채굴분쇄기', ai: 'golem', speed: 30, hp: 9, w: 56, h: 39, color: '#79624c', heavy: true },
  e24: { name: '증기거인', ai: 'golem', speed: 26, hp: 10, w: 50, h: 41, color: '#726045', heavy: true },
  e29: { name: '타이탄워커', ai: 'golem', speed: 24, hp: 10, w: 62, h: 45, color: '#545a69', heavy: true },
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
    const e = { info, T, w: T.w, h: T.h, hp: info.hp ?? T.hp, vx: 0, vy: 0, kbx: 0, dir: i % 2 ? 1 : -1,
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

// 방에 들어온 직후 주인공 바로 옆에 적이 있으면 피할 수 없으니, 그런 적은 주인공에게서 멀리 옮겨 둠
const SAFE_DIST = 200;
function clearSpawnArea(px, ...ys) {   // ys: 주인공이 지나갈 높이들 (들어온 곳, 내려앉을 곳)
  for (const e of enemies) {
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    if (Math.abs(cx - px) >= SAFE_DIST || ys.every(py => Math.abs(cy - py) >= SAFE_DIST * 1.2)) continue;
    // 방 안에서 주인공과 가장 먼 쪽으로
    const away = px < W / 2 ? 1 : -1;
    let nx = px + away * (SAFE_DIST + 40 + Math.random() * 120) - e.w / 2;
    nx = Math.max(TS, Math.min(W - TS - e.w, nx));
    e.x = nx; e.dir = -away;
  }
}

// 맞고 밀려나던 적이 열린 문으로 방 밖까지 나가면, 옆 방으로 옮겨 둠 (그 방에 가면 그 자리에 있음)
function doorOpenAt(side, e) {
  const d = level.doors[roomId]?.[side];
  if (!d) return null;
  const c = side === 'W' ? 0 : COLS - 1;
  if (tiles[7][c] !== 0 || tiles[8][c] !== 0) return null;          // 잠긴 문
  if (e.y < 7 * TS - 6 || e.y + e.h > 9 * TS + 2) return null;        // 문 높이에 맞지 않음
  return d;
}
function pushEnemyToRoom(e, d, side) {
  const list = level.enemies[roomId], i = list.indexOf(e.info);
  if (i >= 0) list.splice(i, 1);
  e.info.hp = e.hp;
  e.info.col = side === 'W' ? COLS - 3 : 2;                            // 옆 방의 이쪽 문 근처
  (level.enemies[d.to] = level.enemies[d.to] || []).push(e.info);
  e.gone = true;
  burst(side === 'W' ? 8 : W - 8, e.y + e.h / 2, '#fff3b0', 8, 160);
}

// 맞고 밀려난 적이 바닥 구멍(열린 아래 문) 위로 가면 아래 방으로 떨어짐
// 떨어진 방이 가시 방이면 가시에 부서진 것으로 침 (처치 1마리)
function holeBelowOpen() {
  return !!level.doors[roomId]?.S && tiles[ROWS - 1][7] === 0 && tiles[ROWS - 1][8] === 0;
}
const overHole = e => e.x >= 7 * TS - 1 && e.x + e.w <= 9 * TS + 1;
function dropEnemyToRoom(e) {
  const d = level.doors[roomId].S, list = level.enemies[roomId], i = list.indexOf(e.info);
  if (i >= 0) list.splice(i, 1);
  e.info.hp = e.hp;
  e.info.col = (e.x - (TS - e.w) / 2) / TS;                            // 아래 방에서도 같은 가로 위치(천장 구멍 밑)
  if (isHard(d.to)) e.info.dead = true;
  (level.enemies[d.to] = level.enemies[d.to] || []).push(e.info);
  e.gone = true;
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
    if (e.exiting) { e.x += e.exiting * 380 * dt; continue; }   // 문 밖으로 날아가는 중
    if (e.falling) { e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL); e.y += e.vy * dt; continue; }   // 바닥 구멍으로 떨어지는 중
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
        if (!e.alerted && Math.hypot(dx, dy) < 220) { e.alerted = true; enemySfx(e, 'act'); }   // 주인공을 알아챔 (소리만)
        const r = walk(e, dt, e.kbx ? 0 : T.speed);
        if (r.hitX || (onFloor(e) && !groundAhead(e))) e.dir *= -1;
        e.spin = (e.spin || 0) + e.dir * T.speed * dt / 13;
        break;
      }
      case 'swoop': {
        if (e.state === 'sleep') {
          if (Math.hypot(dx, dy) < 190 || (Math.abs(dx) < 110 && dy > 0)) { e.state = 'wake'; e.t = 0; enemySfx(e, 'act', 'wake'); }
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
            e.vy = -(420 + Math.random() * 180); e.vx = e.dir * T.speed; enemySfx(e, 'act');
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
          if (e.t > 0.7) { shoot(e, e.aim.x, e.aim.y, 300); e.state = 'idle'; e.t = 0; enemySfx(e, 'act', 'laser'); }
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
            enemySfx(e, 'act', 'throw');
            e.state = 'idle'; e.t = 0;
          }
        }
        break;
      }
      case 'charge': {
        let sp = T.speed;
        if (e.state === 'idle' && sameLevel && Math.sign(dx) === e.dir && Math.abs(dx) < 380 && e.t > 0.8) { e.state = 'windup'; e.t = 0; enemySfx(e, 'act', 'charge'); }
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
        if (e.ghost && cyc <= 2.4) enemySfx(e, 'act');   // 다시 나타날 때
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
          bullets.push({ x: e.dir > 0 ? e.x + e.w : e.x - 10, y: by, w: 10, h: 8, vx: e.dir * 260, vy: 0, kind: 'shot' }); enemySfx(e, 'act', 'eshot');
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
            e.state = 'slam'; e.t = 0; addShake(9); enemySfx(e, 'act', 'slam');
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
  // 단, 맞고 밀려나는 중(kbx)에 열린 문 쪽이면 문을 지나 옆 방으로 날아감
  for (const e of enemies) {
    if (e.x < TS) {
      const d = (e.kbx < 0 || e.exiting) && doorOpenAt('W', e);
      if (d) { if (e.x < TS * 0.75) e.exiting = -1; if (e.x + e.w / 2 < 0) pushEnemyToRoom(e, d, 'W'); }
      else { e.x = TS; if (e.dir < 0) e.dir = 1; e.kbx = 0; }
    }
    if (e.x > W - TS - e.w) {
      const d = (e.kbx > 0 || e.exiting) && doorOpenAt('E', e);
      if (d) { if (e.x > W - TS * 0.75 - e.w) e.exiting = 1; if (e.x + e.w / 2 > W) pushEnemyToRoom(e, d, 'E'); }
      else { e.x = W - TS - e.w; if (e.dir > 0) e.dir = -1; e.kbx = 0; }
    }
    if (e.y < TS) { e.y = TS; if (e.vy < 0) e.vy = 0; }
    const floorTop = (ROWS - 1) * TS;
    const flying = ['swoop', 'sniper', 'phase'].includes(e.T.ai);
    if (!e.falling && !flying && (e.kbx || e.stun > 0) && e.y + e.h > floorTop - 2 && overHole(e) && holeBelowOpen()) e.falling = true;
    if (e.falling) { if (e.y > RH) dropEnemyToRoom(e); }
    else if (e.y + e.h > floorTop) { e.y = floorTop - e.h; if (e.vy > 0) e.vy = 0; }
  }
  if (enemies.some(e => e.gone)) enemies = enemies.filter(e => !e.gone);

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
  sfx('bomb');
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
    if (e.ghost || e.exiting) continue;                      // 사라진 망령봇·문 밖으로 날아가는 적은 안 맞음
    if (down && e.T.spiky) { clank = true; sfx('clank'); e.hurt = 0.2; continue; } // 톱날 위는 포고 불가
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
  e.hp--; e.hurt = 0.28; e.flash = 0.12; enemySfx(e, e.hp <= 0 ? 'die' : 'hit', e.hp <= 0 ? 'kill' : 'hit');
  e.stun = e.T.heavy ? 0.18 : 0.4;                 // 경직: 거대골렘봇은 짧게
  e.kbx = e.T.heavy ? 0 : dir * push;
  if (e.state === 'charge' || e.state === 'windup') e.state = 'stun', e.t = 0;
  else if (['aim', 'warn', 'fire', 'throw', 'raise', 'crouch'].includes(e.state)) { e.state = 'idle'; e.t = 0; } // 공격 준비가 끊김
  else if (e.state === 'sleep' || e.state === 'wake') { e.state = 'fly'; e.t = 0; }
  const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
  burst(ex, ey, '#fff3b0', 10, 220);
  if (e.hp <= 0) {
    e.info.dead = true;                                    // 한 번 쓰러뜨린 적은 다시 나오지 않음
    if (roomFx() === 'gold') e.info.gold = true;           // 황금 금고: 점수 2배
    burst(ex, ey, e.T.color, 22, 260); burst(ex, ey, '#ff4d4d', 8, 160);
    floatText(ex, e.y - 6, roomFx() === 'gold' ? '+200' : '+100', '#f5d90a');
    addShake(e.T.heavy ? 10 : 5);
    maybeDrop(ex, ey);
  }
}

// 주인공 총알이 적에 맞았는지. 맞으면 true
function shotHit(s) {
  for (const e of enemies) {
    if (e.ghost || e.exiting || !overlap(s, e)) continue;
    damageEnemy(e, Math.sign(s.vx), 200);
    enemies = enemies.filter(o => o.hp > 0);
    return true;
  }
  return false;
}

// 주인공이 닿았는지 (적 몸 또는 탄). 닿은 쪽의 x 좌표를 돌려줌
function touchingDanger() {
  for (const e of enemies) {
    if (e.ghost || e.exiting || (e.T.ai === 'swoop' && e.state === 'sleep')) continue;
    if (overlap(player, shrink(e))) return e.x + e.w / 2;
  }
  const b = bullets.find(b => overlap(player, b));
  if (b) { if (b.kind === 'bomb') explode(b); bullets = bullets.filter(o => o !== b); return b.x; }
  return null;
}
const shrink = e => ({ x: e.x + 3, y: e.y + 3, w: e.w - 6, h: e.h - 3 });

// ---------- 그리기: FJ 디자인 로봇 그림 ----------
// 그림은 몸 판정(w×h)보다 조금 크게(1.2배) 그리고, 땅에 있는 적은 발을 바닥에 맞춤
const FLYERS = ['swoop', 'sniper', 'phase'];
function drawEnemySprite(e, x, y) {
  const k = e.info.kind, img = SPR.enemy[k], T = e.T;
  if (!img || !img.width) { ctx.fillStyle = T.color; ctx.fillRect(x, y, e.w, e.h); return; }
  let dw = e.w * 1.2, dh = dw * img.height / img.width;
  let sx = 1, sy = 1, rot = 0, lift = 0;
  // 상태에 따른 움직임: 웅크리기·팔 들기·돌기·흔들림
  if (e.state === 'crouch') { sx = 1.15; sy = 0.78; }
  if (T.ai === 'hop' && !onFloor(e)) { sx = 0.9; sy = 1.12; }
  if (e.state === 'raise') { const q = Math.min(1, e.t / 0.7); sy = 1 + q * 0.12; sx = 1 - q * 0.05; }
  if (e.state === 'slam') { const q = Math.max(0, 1 - e.t * 4); sy = 1 - q * 0.18; sx = 1 + q * 0.14; }
  if (e.state === 'throw') rot = -0.18 * Math.sin(Math.min(1, e.t / 0.4) * Math.PI);
  if (e.state === 'windup') { rot = Math.sin(e.t * 60) * 0.05; }
  if (e.state === 'charge') rot = 0.08;
  if (T.spin) rot = e.spin || 0;
  if (['crawl', 'roll', 'charge', 'golem'].includes(T.ai) && !T.spin && (e.state === 'idle' || e.state === 'charge' || !e.state)) lift = Math.abs(Math.sin(e.t * (T.ai === 'golem' ? 5 : 14))) * (T.ai === 'golem' ? 2 : 1.5);
  if (FLYERS.includes(T.ai) && e.state !== 'sleep') lift = Math.sin(e.t * 5) * 2;
  const face = (T.flip ? -1 : 1) * (e.dir || 1);
  const cx = x + e.w / 2;
  const by = FLYERS.includes(T.ai) || T.spin ? y + e.h / 2 + dh / 2 : y + e.h + 2;   // 그림 아래쪽 기준
  ctx.save();
  ctx.translate(cx, by - lift);
  if (rot) { ctx.translate(0, -dh / 2); ctx.rotate(rot * (T.spin ? 1 : e.dir || 1)); ctx.translate(0, dh / 2); }
  ctx.scale(sx * face, sy);
  if (e.state === 'sleep') ctx.globalAlpha *= 0.75;
  ctx.drawImage(img, -dw / 2, -dh, dw, dh);
  if (e.flash > 0 && SPR.enemyWhite[k]) { ctx.globalAlpha = Math.min(1, e.flash / 0.12) * 0.9; ctx.drawImage(SPR.enemyWhite[k], -dw / 2, -dh, dw, dh); }
  // 공격 준비 경고: 빨갛게 번쩍
  if ((e.state === 'warn' || e.state === 'windup' || e.state === 'aim' || e.state === 'raise') && SPR.enemyWhite[k] && Math.floor(e.t * 14) % 2) {
    ctx.globalAlpha = 0.35; ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'none'; ctx.drawImage(SPR.enemyWhite[k], -dw / 2, -dh, dw, dh);
  }
  ctx.restore();
}

function drawEnemies() {
  for (const e of enemies) {
    const { w, h } = e, T = e.T;
    const jig = e.stun > 0 ? (Math.random() - 0.5) * 4 : 0;   // 경직 중 부들부들
    const x = e.x + jig, y = e.y;
    ctx.save();
    ctx.globalAlpha = e.alpha;
    // 그림자 (땅에 있는 적)
    if (!FLYERS.includes(T.ai)) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x + w / 2, (ROWS - 1) * TS, w * 0.55, 4, 0, 0, Math.PI * 2); ctx.fill(); }
    if (T.ai === 'sniper' && e.state === 'aim') {          // 빨간 조준선
      ctx.strokeStyle = `rgba(255,40,40,${0.3 + e.t})`; ctx.lineWidth = 1 + e.t * 2;
      ctx.beginPath(); ctx.moveTo(x + w / 2, y + h / 2); ctx.lineTo(e.aim.x, e.aim.y); ctx.stroke();
    }
    if (T.ai === 'phase' && e.ghost) {                        // 사라졌을 때: 흐릿한 잔상
      ctx.globalAlpha = 0.18;
    }
    drawEnemySprite(e, x, y);
    ctx.globalAlpha = 1;
    if (e.state === 'sleep') { ctx.fillStyle = '#c9d1d9'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('z', x + w - 2, y + 4 - (e.t * 8) % 8); }
    if (e.state === 'windup') { ctx.fillStyle = '#ff3b3b'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', x + w / 2, y - 10); ctx.textAlign = 'left'; }
    if (e.state === 'stun' && T.ai === 'charge') { ctx.fillStyle = '#f5d90a'; for (let i = 0; i < 3; i++) { const a = e.t * 6 + i * 2.1; ctx.fillRect(x + w / 2 + Math.cos(a) * 12, y - 6 + Math.sin(a) * 3, 4, 4); } }
    if (T.ai === 'turret' && e.state === 'warn') {           // 포신 끝이 번쩍
      ctx.fillStyle = Math.floor(e.t * 16) % 2 ? '#ffec80' : '#ff8a3d';
      ctx.beginPath(); ctx.arc(e.dir > 0 ? x + w + 4 : x - 4, y + 18, 5 + Math.sin(e.t * 30) * 2, 0, Math.PI * 2); ctx.fill();
    }
    // 체력 막대 (체력 4 이상, 맞은 적만)
    if (T.hp >= 4 && e.hp < T.hp && !e.ghost) {
      ctx.fillStyle = '#000a'; ctx.fillRect(x - 1, y - 11, w + 2, 6);
      ctx.fillStyle = '#ff4d4d'; ctx.fillRect(x, y - 10, w * e.hp / T.hp, 4);
    }
    ctx.restore();
  }
  for (const b of bullets) {
    if (b.kind === 'wave') {
      const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h); g.addColorStop(0, '#ffd27a'); g.addColorStop(1, '#ff5a1f');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(b.x, b.y + b.h); ctx.lineTo(b.x + b.w / 2, b.y - 4 + Math.sin(performance.now() / 40) * 2); ctx.lineTo(b.x + b.w, b.y + b.h); ctx.fill();
    } else if (b.kind === 'bomb') {
      ctx.fillStyle = '#1d1d22'; ctx.beginPath(); ctx.arc(b.x + 7, b.y + 7, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(b.x + 3, b.y + 3, 3, 3);
      ctx.fillStyle = Math.floor(performance.now() / 80) % 2 ? '#ff3b3b' : '#ffec80'; ctx.fillRect(b.x + 6, b.y - 3, 3, 4);
    } else {
      ctx.fillStyle = 'rgba(255,60,90,.3)'; ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff6b81'; ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff0f3'; ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.y + b.h / 2, b.w / 4, 0, Math.PI * 2); ctx.fill();
    }
  }
}
