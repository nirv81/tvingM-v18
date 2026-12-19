// 적 30종: FJ 디자인 시트의 무서운 로봇 30가지. 움직임 계열(ai) 10가지를 3종씩 나눠 쓰고,
// v1.1.0부터는 같은 계열 안에서도 v(변형)로 30종 모두 움직임이 다름 (FJ 요청). 아래 VARIANTS 참고.
// 크기는 30종 전부 다르고, 체력은 1~20 (크고 무서울수록 높음). 처치 점수 = 체력 × 50.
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
  e13: { name: '고철워커', v: 'lunge', ai: 'crawl', speed: 95, hp: 2, w: 24, h: 25, color: '#4f5260' },
  e18: { name: '메카거미', v: 'ceiling', ai: 'crawl', speed: 140, hp: 3, w: 36, h: 26, color: '#616064' },
  e04: { name: '버즈봇', ai: 'swoop', speed: 150, hp: 2, w: 24, h: 22, color: '#838574' },
  e01: { name: '추적드론', v: 'chase', ai: 'swoop', speed: 170, hp: 3, w: 21, h: 21, color: '#66798e' },
  e11: { name: '번개드론', v: 'dash', ai: 'swoop', speed: 125, hp: 5, w: 34, h: 24, color: '#4d7495' },
  e22: { name: '톱날바퀴', ai: 'roll', speed: 90, hp: 4, w: 34, h: 20, color: '#6b6a6d', spiky: true },
  e03: { name: '구르는공봇', v: 'bounce', ai: 'roll', speed: 110, hp: 4, w: 26, h: 23, color: '#6a7787', spiky: true, spin: true },
  e16: { name: '번개구슬', v: 'trail', ai: 'roll', speed: 75, hp: 6, w: 30, h: 20, color: '#4d94b7', spiky: true, spin: true },
  e05: { name: '스프링봇', ai: 'hop', speed: 140, hp: 3, w: 27, h: 23, color: '#6b6763' },
  e10: { name: '미사일호퍼', v: 'missile', ai: 'hop', speed: 120, hp: 6, w: 29, h: 30, color: '#6b6863' },
  e23: { name: '칼날로보', v: 'leap', ai: 'hop', speed: 160, hp: 7, w: 40, h: 25, color: '#526c8a' },
  e07: { name: '플라즈마눈', ai: 'sniper', speed: 80, hp: 5, w: 23, h: 25, color: '#7088b2' },
  e17: { name: '떠다니는눈', v: 'spread', ai: 'sniper', speed: 70, hp: 6, w: 30, h: 30, color: '#8a7cb0', flip: true },
  e27: { name: '궤도광선기', v: 'sweep', ai: 'sniper', speed: 60, hp: 10, w: 40, h: 34, color: '#7aa2b2' },
  e26: { name: '박격포봇', ai: 'bomber', speed: 35, hp: 7, w: 31, h: 31, color: '#585a55' },
  e12: { name: '화염전차', v: 'flame', ai: 'bomber', speed: 40, hp: 9, w: 33, h: 30, color: '#696367' },
  e19: { name: '독액탱크', v: 'poison', ai: 'bomber', speed: 30, hp: 10, w: 44, h: 26, color: '#4d6c44' },
  e08: { name: '드릴딱정벌레', v: 'burrow', ai: 'charge', speed: 55, hp: 9, w: 44, h: 25, color: '#635c56' },
  e09: { name: '방패병봇', v: 'shield', ai: 'charge', speed: 50, hp: 11, w: 35, h: 31, color: '#6594a5' },
  e28: { name: '중전차', v: 'ram', ai: 'charge', speed: 45, hp: 15, w: 58, h: 36, color: '#525f6e' },
  e21: { name: '음파봇', v: 'ring', ai: 'phase', speed: 55, hp: 8, w: 30, h: 35, color: '#4b5a6e' },
  e20: { name: '로켓폭격기', v: 'rocket', ai: 'phase', speed: 60, hp: 12, w: 44, h: 35, color: '#616a71' },
  e30: { name: '파멸의핵', v: 'orbit', ai: 'phase', speed: 50, hp: 14, w: 48, h: 26, color: '#7a6a7a' },
  e06: { name: '레이저포탑', ai: 'turret', speed: 0, hp: 8, w: 40, h: 23, color: '#617a8c', flip: true },
  e15: { name: '저격봇', v: 'snipe', ai: 'turret', speed: 0, hp: 11, w: 42, h: 36, color: '#585663' },
  e25: { name: '플라즈마메카', v: 'plasma', ai: 'turret', speed: 0, hp: 13, w: 36, h: 33, color: '#6e76a7' },
  e14: { name: '채굴분쇄기', ai: 'golem', speed: 30, hp: 14, w: 56, h: 39, color: '#79624c', heavy: true },
  e24: { name: '증기거인', v: 'steam', ai: 'golem', speed: 26, hp: 17, w: 50, h: 41, color: '#726045', heavy: true },
  e29: { name: '타이탄워커', v: 'titan', ai: 'golem', speed: 24, hp: 20, w: 62, h: 45, color: '#545a69', heavy: true },
};
// v1.3.0 (FJ): 적 체력 30% 줄임 (최소 1). 처치 점수는 예전 체력 기준 그대로 (체력 1당 50점) – 랭킹 기록과 비교가 맞게
for (const T of Object.values(ENEMY_TYPES)) { T.pts = T.hp * 50; T.hp = Math.max(1, Math.round(T.hp * 0.7)); }
// v1.4.0 (FJ): 무게 = 크기(가로×세로÷10). 무게 등급마다 경직 시간·밀려나는 정도·연속 경직 횟수·경직 무효 시간
//   연속 경직: 앞 경직이 끝나고 1초 안에 또 경직되면 이어서 셈. 정해진 횟수만큼 경직되면 그 경직이 끝난 뒤 '버팀' 시간 동안은
//   맞아도 체력만 깎이고 경직·밀림·공격 끊김이 없음 (무거울수록 빨리·오래 버팀: 무한 경직으로 큰 적을 쉽게 잡지 못하게)
const WEIGHT_CLASSES = [
  { name: '가벼움', max: 70,  stun: 0.40, kb: 1.0,  chain: 3, armor: 0.5 },
  { name: '보통',   max: 110, stun: 0.32, kb: 0.8,  chain: 3, armor: 0.6 },
  { name: '무거움', max: 160, stun: 0.25, kb: 0.55, chain: 2, armor: 0.8 },
  { name: '초중량', max: 1e9, stun: 0.18, kb: 0,    chain: 2, armor: 1.0 },
];
const CHAIN_GAP = 1.0;
for (const T of Object.values(ENEMY_TYPES)) { T.weight = Math.round(T.w * T.h / 10); T.wc = WEIGHT_CLASSES.find(c => T.weight <= c.max); }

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
  (level.enemies[id] || []).forEach((info, i) => { if (!info.dead) enemies.push(makeEnemy(info, i)); });
}
function makeEnemy(info, i) {
  const T = ENEMY_TYPES[info.kind];
  const e = { info, T, w: T.w, h: T.h, hp: info.hp ?? T.hp, vx: 0, vy: 0, kbx: 0, dir: i % 2 ? 1 : -1,
              t: Math.random() * 1.5, hurt: 0, flash: 0, state: 'idle', alpha: 1 };
  e.x = Math.max(TS, Math.min(W - TS - e.w, info.col * TS + (TS - e.w) / 2));
  if (T.v === 'chase') { e.y = 2 * TS; e.state = 'fly'; }
  else if (T.ai === 'swoop') { e.y = TS + 2; e.state = 'sleep'; }
  else if (T.v === 'ceiling') { e.y = TS; e.state = 'ceil'; }
  else if (T.ai === 'sniper') e.y = 5 * TS;   // 점프 한 번으로 칼이 닿는 높이
  else if (T.ai === 'phase') e.y = 3 * TS;
  else e.y = (ROWS - 1) * TS - e.h;
  e.baseY = e.y;
  return e;
}
// 처치 점수: 체력 1당 50점 (FJ 요청: 체력이 높은 적일수록 높게)
const enemyPoints = kind => ENEMY_TYPES[kind].pts;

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
    if (e.armor > 0) e.armor -= dt;
    e.sinceStun = (e.sinceStun ?? 99) + dt;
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
    if (T.v && VARIANTS[T.v]) { VARIANTS[T.v](e, dt, { T, cx, cy, dx, dy, pcx, pcy, sameLevel }); continue; }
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
          if (Math.hypot(dx, dy) < 190 || (Math.abs(dx) < 110 && dy > 0) || e.t > 3.5) { e.state = 'wake'; e.t = 0; enemySfx(e, 'act', 'wake'); }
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
    if (b.life !== undefined && (b.life -= dt) <= 0) { b.dead = true; continue; }
    if (b.delay > 0) { b.delay -= dt; continue; }               // 경고만 보여 주는 중 (아직 안 아픔)
    if (b.owner) {                                              // 파멸의핵 주위를 도는 파편
      const o = b.owner;
      if (o.hp <= 0 || o.gone || !enemies.includes(o)) { b.dead = true; continue; }
      b.ang += dt * 2.6; b.hidden = o.ghost;
      b.x = o.x + o.w / 2 + Math.cos(b.ang) * 40 - b.w / 2; b.y = o.y + o.h / 2 + Math.sin(b.ang) * 40 - b.h / 2;
      continue;
    }
    if (b.home) {                                               // 유도탄: 주인공 쪽으로 조금씩 꺾임
      const sp = Math.hypot(b.vx, b.vy) || 1, a = Math.atan2(b.vy, b.vx);
      const ta = Math.atan2(player.y + player.h / 2 - b.y - b.h / 2, player.x + player.w / 2 - b.x - b.w / 2);
      let da = ta - a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      const na = a + Math.max(-b.home * dt, Math.min(b.home * dt, da));
      b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
    }
    if (b.grav) b.vy += b.grav * dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.kind === 'bomb' && b.poison && solidAt(b.x + 7, b.y + 7)) {   // 독액: 떨어진 자리에 웅덩이
      b.dead = true; sfx('bomb');
      const gy = Math.floor((b.y + 7) / TS) * TS;
      bullets.push({ x: b.x + 7 - 26, y: gy - 6, w: 52, h: 6, vx: 0, vy: 0, kind: 'puddle', life: 3.5, noCut: true, noWall: true });
      burst(b.x + 7, gy, '#8bd450', 12, 140);
    }
    else if (b.kind === 'bomb' && solidAt(b.x + 7, b.y + 7)) { b.dead = true; explode(b); }
    else if (b.kind === 'shot' && solidAt(b.x + b.w / 2, b.y + b.h / 2)) fxBounce(b, dt);   // 반사 수정
  }
  bullets = bullets.filter(b => !b.dead && !(b.kind !== 'bomb' && !b.noWall && !b.owner && solidAt(b.x + b.w / 2, b.y + b.h / 2)) &&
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
    if (shieldBlocks(e, player.x + player.w / 2, down)) { clank = true; sfx('clank'); e.hurt = 0.2; e.flash = 0.06; continue; } // 방패병: 앞은 막힘
    damageEnemy(e, player.facing, down ? 0 : 320, swordDmg());
    hit++;
    if (down) bounce = true;
  }
  enemies = enemies.filter(e => e.hp > 0);
  const before = bullets.length;
  bullets = bullets.filter(b => b.kind === 'wave' || b.noCut || b.delay > 0 || b.hidden || !overlap(box, b));   // 탄·폭탄은 벨 수 있음 (충격파는 점프로 피하기)
  if (bullets.length < before) { hit++; if (down) bounce = true; }
  if (clank) { burst(box.x + box.w / 2, box.y + 8, '#cfd8dc', 6, 150); bounce = true; }
  return { hit, bounce };
}

// 적에게 피해(기본 1, 검·총 강화로 커짐) + 경직 + 밀려남 (검·총 공통)
function damageEnemy(e, dir, push, dmg = 1) {
  e.hp = Math.round((e.hp - dmg) * 1000) / 1000; e.hurt = 0.28; e.flash = 0.12; enemySfx(e, e.hp <= 0 ? 'die' : 'hit', e.hp <= 0 ? 'kill' : 'hit');
  const C = e.T.wc, ex = e.x + e.w / 2, ey = e.y + e.h / 2;
  if (e.armor > 0 && e.hp > 0) {                  // 버팀: 체력만 깎임
    burst(ex, ey, '#ffb347', 6, 160);
  } else {
    if ((e.sinceStun ?? 99) > CHAIN_GAP) e.chain = 0;
    e.chain = (e.chain || 0) + 1; e.sinceStun = -C.stun;   // 경직이 끝난 때부터 셈
    e.stun = C.stun;
    e.kbx = dir * push * C.kb;
    if (e.chain >= C.chain) { e.chain = 0; e.armor = C.stun + C.armor; if (e.hp > 0) floatText(ex, e.y - 4, '버팀!', '#ffb347'); }
    if (e.state === 'charge' || e.state === 'windup') e.state = 'stun', e.t = 0;
    else if (['aim', 'warn', 'fire', 'throw', 'raise', 'crouch'].includes(e.state)) { e.state = 'idle'; e.t = 0; } // 공격 준비가 끊김
    else if (e.state === 'sleep' || e.state === 'wake') { e.state = 'fly'; e.t = 0; }
  }
  burst(ex, ey, '#fff3b0', 10, 220);
  if (e.hp <= 0) {
    e.info.dead = true;                                    // 한 번 쓰러뜨린 적은 다시 나오지 않음
    burst(ex, ey, e.T.color, 22, 260); burst(ex, ey, '#ff4d4d', 8, 160);
    floatText(ex, e.y - 6, '+' + enemyPoints(e.info.kind), '#f5d90a');
    addShake(e.T.heavy ? 10 : 5);
    maybeDrop(ex, ey);
  }
}

// 주인공 총알이 적에 맞았는지. 맞으면 true
function shotHit(s) {
  for (const e of enemies) {
    if (e.ghost || e.exiting || !overlap(s, e)) continue;
    if (shieldBlocks(e, s.x + s.w / 2, false)) { sfx('clank'); burst(s.x + 6, s.y, '#cfd8dc', 5, 120); return true; }
    damageEnemy(e, Math.sign(s.vx), 200, gunDmg());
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
  for (const e of enemies) if (e.beamOn && beamHits(e)) return e.x + e.w / 2;   // 궤도광선기 레이저
  const b = bullets.find(b => !(b.delay > 0) && !b.hidden && overlap(player, b));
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
  const ceil = e.state === 'ceil';
  const by = ceil ? y - 2 : FLYERS.includes(T.ai) || T.spin ? y + e.h / 2 + dh / 2 : y + e.h + 2;   // 그림 아래쪽 기준 (천장은 거꾸로)
  ctx.save();
  ctx.translate(cx, by - lift);
  if (rot) { ctx.translate(0, -dh / 2); ctx.rotate(rot * (T.spin ? 1 : e.dir || 1)); ctx.translate(0, dh / 2); }
  ctx.scale(sx * face, ceil ? -sy : sy);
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
    if (!FLYERS.includes(T.ai) && e.state !== 'ceil' && e.state !== 'under') { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x + w / 2, (ROWS - 1) * TS, w * 0.55, 4, 0, 0, Math.PI * 2); ctx.fill(); }
    if (T.ai === 'sniper' && e.state === 'aim' && e.aim && T.v !== 'sweep') {          // 빨간 조준선
      ctx.strokeStyle = `rgba(255,40,40,${0.3 + e.t})`; ctx.lineWidth = 1 + e.t * 2;
      ctx.beginPath(); ctx.moveTo(x + w / 2, y + h / 2); ctx.lineTo(e.aim.x, e.aim.y); ctx.stroke();
    }
    if (T.ai === 'phase' && e.ghost) {                        // 사라졌을 때: 흐릿한 잔상
      ctx.globalAlpha = 0.18;
    }
    if (e.state === 'under') ctx.globalAlpha = 0;   // 땅속: 몸은 안 보이고 흙더미만
    drawEnemySprite(e, x, y);
    ctx.globalAlpha = 1;
    drawEnemyExtras(e, x, y);
    if (e.armor > 0 && !(e.stun > 0)) {             // 버팀(경직 무효): 주황 테두리가 깜빡임
      ctx.strokeStyle = `rgba(255,179,71,${0.45 + 0.35 * Math.sin(e.t * 20)})`; ctx.lineWidth = 2;
      ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
    }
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
    if (drawBulletNew(b)) continue;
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

// ---------- v1.1.0: 적 30종 모두 다른 움직임 (같은 계열 안의 변형) ----------
// 방패병봇: 서 있는 동안(기절 아니면) 바라보는 쪽에서 온 공격은 막힘. 위에서 내려찍기·뒤·총알 뒤쪽은 통함
function shieldBlocks(e, fromX, down) {
  if (e.T.v !== 'shield' || down || e.state === 'stun' || e.state === 'windup') return false;   // 돌진 준비(0.5초) 중엔 방패를 내림
  return Math.sign(fromX - (e.x + e.w / 2)) === e.dir;
}
// 궤도광선기 레이저가 주인공에 닿는지
function beamEnd(e) {   // 벽·바닥에서 멈춤
  const cx = e.x + e.w / 2, cy = e.y + e.h / 2, ux = Math.cos(e.beamA), uy = Math.sin(e.beamA);
  let d = 20; while (d < 700 && !solidAt(cx + ux * d, cy + uy * d)) d += 8;
  return [cx, cy, cx + ux * d, cy + uy * d];
}
function beamHits(e) {
  const [x1, y1, x2, y2] = beamEnd(e), px = player.x + player.w / 2, py = player.y + player.h / 2;
  const vx = x2 - x1, vy = y2 - y1, t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(x1 + vx * t - px, y1 + vy * t - py) < 14;
}
const FLOOR_Y = () => (ROWS - 1) * TS;
const idleIfOdd = (e, ...ok) => { if (!ok.includes(e.state)) { e.state = ok[0]; e.t = 0; } };
// 방 가장자리(열린 문 앞 포함)에 닿았는지: 적은 방 밖으로 못 나가니 벽처럼 침
const atEdge = e => (e.dir < 0 && e.x <= TS + 1) || (e.dir > 0 && e.x >= W - TS - e.w - 1);
function patrol(e, dt, speed) {   // 바닥 왕복 (벽·낭떠러지에서 돌아섬)
  const r = walk(e, dt, e.kbx ? 0 : speed);
  if (r.hitX || atEdge(e) || (onFloor(e) && !groundAhead(e))) e.dir *= -1;
  return r;
}
function hover(e, dt, tx, ty, k = 2.5) {   // 날아다니는 적: 목표 지점으로 부드럽게
  e.vx = (e.vx || 0) + ((tx - e.x - e.w / 2) * 1.6 - (e.vx || 0)) * Math.min(1, dt * k);
  e.vy = (e.vy || 0) + ((ty - e.y - e.h / 2) * 1.6 - (e.vy || 0)) * Math.min(1, dt * k);
  const lim = e.T.speed;
  e.vx = Math.max(-lim, Math.min(lim, e.vx)); e.vy = Math.max(-lim, Math.min(lim, e.vy));
  return moveBox(e, e.vx * dt + e.kbx * dt, e.vy * dt);
}
function phaseCycle(e, k) {   // 음파봇 (v1.3.1부터 사라지는 적은 음파봇 하나): 보였다 사라졌다 하며 따라옴. 다시 나타나는 순간 true
  const cyc = e.t % 3.8, was = e.ghost;
  e.ghost = cyc > 2.4;
  e.alpha = e.ghost ? 0.15 : cyc < 0.3 ? cyc / 0.3 : 0.9;
  const sp = k.T.speed * (e.ghost ? 2 : 1), d = Math.hypot(k.dx, k.dy) || 1;   // 움직임은 phaseMove에서
  e.dir = Math.sign(k.dx) || e.dir;
  return { appear: was && !e.ghost, sp, d };
}
function phaseMove(e, dt, k, sp, d) {
  e.x += (k.dx / d * sp + e.kbx) * dt; e.y += k.dy / d * sp * dt;
  e.x = Math.max(0, Math.min(W - e.w, e.x)); e.y = Math.max(0, Math.min(RH - e.h, e.y));
}
const VARIANTS = {
  // 고철워커: 걷다가 같은 높이에서 가까우면 멈칫한 뒤 짧게 덤벼듦
  lunge(e, dt, k) {
    idleIfOdd(e, 'idle', 'windup', 'charge');
    if (e.state === 'idle') {
      patrol(e, dt, k.T.speed);
      if (k.sameLevel && Math.abs(k.dx) < 170 && Math.sign(k.dx) === e.dir && e.t > 1) { e.state = 'windup'; e.t = 0; enemySfx(e, 'act'); }
    } else if (e.state === 'windup') { walk(e, dt, 0); if (e.t > 0.35) { e.state = 'charge'; e.t = 0; } }
    else { const r = walk(e, dt, 330); if (r.hitX || !groundAhead(e) || e.t > 0.32) { e.state = 'idle'; e.t = 0; } }
  },
  // 메카거미: 천장을 기어다니다 주인공이 밑에 오면 떨어져서 바닥을 달림
  ceiling(e, dt, k) {
    if (e.state === 'ceil') {
      if (e.y > TS + 2) { e.state = 'drop'; e.t = 0; return; }   // 맞고 떨어짐
      const nx = e.x + e.dir * k.T.speed * 0.7 * dt;
      if (nx < TS || nx > W - TS - e.w || boxHits(nx, e.y, e.w, e.h)) e.dir *= -1; else e.x = nx;
      e.y = TS;
      if (Math.abs(k.dx) < 26 && k.dy > 0 && e.t > 0.8) { e.state = 'drop'; e.t = 0; enemySfx(e, 'act'); }
    } else if (e.state === 'drop') { walk(e, dt, 0); if (onFloor(e)) { e.state = 'idle'; e.t = 0; addShake(2); } }
    else { idleIfOdd(e, 'idle'); patrol(e, dt, k.T.speed); }
  },
  // 추적드론: 잠들지 않고 계속 천천히 쫓아옴
  chase(e, dt, k) {
    e.dir = Math.sign(k.dx) || e.dir;
    hover(e, dt, k.pcx, k.pcy - 6 + Math.sin(e.t * 3) * 10, 1.2);
    e.vx *= 0.995;
  },
  // 번개드론: 깨어나면 주인공 옆 높이에 떠 있다가, 번쩍인 뒤 가로로 빠르게 돌진
  dash(e, dt, k) {
    if (e.state === 'sleep') { if (Math.hypot(k.dx, k.dy) < 200 || e.t > 3.5) { e.state = 'wake'; e.t = 0; enemySfx(e, 'act', 'wake'); } return; }
    if (e.state === 'wake') { if (e.t > 0.35) { e.state = 'hover'; e.t = 0; } return; }
    idleIfOdd(e, 'hover', 'warn', 'dash');
    if (e.state === 'hover') {
      const side = k.dx > 0 ? -1 : 1;
      hover(e, dt, k.pcx + side * 160, k.pcy - 4, 2);
      e.dir = Math.sign(k.dx) || e.dir;
      if (e.t > 2.2) { e.state = 'warn'; e.t = 0; enemySfx(e, 'act', 'charge'); }
    } else if (e.state === 'warn') { e.vx = 0; e.vy = 0; if (e.t > 0.5) { e.state = 'dash'; e.t = 0; } }
    else { const r = moveBox(e, e.dir * 420 * dt, 0); if (r.hitX || e.t > 0.65) { e.state = 'hover'; e.t = 0; } }
  },
  // 구르는공봇: 통통 튀면서 굴러다님
  bounce(e, dt, k) {
    e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
    const r = moveBox(e, e.dir * k.T.speed * dt + e.kbx * dt, e.vy * dt);
    if (onFloor(e) && e.vy >= 0) e.vy = -430; else if (r.hitY) e.vy = 0;
    if (r.hitX) e.dir *= -1;
    e.spin = (e.spin || 0) + e.dir * k.T.speed * dt / 13;
  },
  // 번개구슬: 굴러가며 지나간 자리에 전기 불꽃을 남김
  trail(e, dt, k) {
    patrol(e, dt, k.T.speed);
    e.spin = (e.spin || 0) + e.dir * k.T.speed * dt / 13;
    if ((e.sparkT = (e.sparkT || 0) - dt) <= 0) {
      e.sparkT = 0.38;
      bullets.push({ x: e.x + e.w / 2 - 6, y: e.y + e.h - 12, w: 12, h: 12, vx: 0, vy: 0, kind: 'spark', life: 1.3, noWall: true });
    }
  },
  // 미사일호퍼: 높이 뛰어올라 꼭대기에서 주인공에게 미사일
  missile(e, dt, k) {
    e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
    if (onFloor(e) && e.vy >= 0) {
      e.vx = 0; e.fired = false;
      if (e.state !== 'crouch' && e.t > 1.3) { e.state = 'crouch'; e.t = 0; e.dir = Math.sign(k.dx) || 1; }
      else if (e.state === 'crouch' && e.t > 0.35) { e.state = 'idle'; e.t = 0; e.vy = -640; e.vx = e.dir * k.T.speed * 0.4; enemySfx(e, 'act'); }
    } else if (!e.fired && e.vy > -40) { e.fired = true; shoot(e, k.pcx, k.pcy, 280); enemySfx(e, 'act', 'eshot'); }
    const r = moveBox(e, e.vx * dt + e.kbx * dt, e.vy * dt);
    if (r.hitY) e.vy = 0; if (r.hitX) e.vx = 0;
  },
  // 칼날로보: 낮고 길게, 쉴 새 없이 주인공 쪽으로 도약
  leap(e, dt, k) {
    e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
    if (onFloor(e) && e.vy >= 0) {
      e.vx = 0;
      if (e.state !== 'crouch' && e.t > 0.45) { e.state = 'crouch'; e.t = 0; e.dir = Math.sign(k.dx) || 1; }
      else if (e.state === 'crouch' && e.t > 0.18) { e.state = 'idle'; e.t = 0; e.vy = -340; e.vx = e.dir * k.T.speed * 1.8; enemySfx(e, 'act'); }
    }
    const r = moveBox(e, e.vx * dt + e.kbx * dt, e.vy * dt);
    if (r.hitY) e.vy = 0; if (r.hitX) { e.vx = 0; e.dir *= -1; }
  },
  // 떠다니는눈: 조준 뒤 3갈래로 발사
  spread(e, dt, k) {
    sniperMove(e, dt, k);
    idleIfOdd(e, 'idle', 'aim');
    if (e.state === 'idle' && e.t > 1.9) { e.state = 'aim'; e.t = 0; e.aim = { x: k.pcx, y: k.pcy }; }
    else if (e.state === 'aim') {
      e.aim.x += (k.pcx - e.aim.x) * Math.min(1, dt * 2); e.aim.y += (k.pcy - e.aim.y) * Math.min(1, dt * 2);
      if (e.t > 0.7) {
        const a = Math.atan2(e.aim.y - k.cy, e.aim.x - k.cx);
        for (const da of [-0.28, 0, 0.28]) shoot(e, k.cx + Math.cos(a + da) * 100, k.cy + Math.sin(a + da) * 100, 230);
        e.state = 'idle'; e.t = 0; enemySfx(e, 'act', 'laser');
      }
    }
  },
  // 궤도광선기: 조준선을 보여 준 뒤 레이저로 쓸고 지나감
  sweep(e, dt, k) {
    sniperMove(e, dt, k);
    idleIfOdd(e, 'idle', 'aim', 'fire');
    const toP = Math.atan2(k.pcy - k.cy, k.pcx - k.cx);
    if (e.state === 'idle' && e.t > 2.4) { e.state = 'aim'; e.t = 0; e.sweepDir = Math.random() < 0.5 ? -1 : 1; e.beamA = toP - e.sweepDir * 0.55; }
    else if (e.state === 'aim') { e.beamA = toP - e.sweepDir * 0.55; if (e.t > 0.8) { e.state = 'fire'; e.t = 0; e.beamOn = true; enemySfx(e, 'act', 'laser'); } }
    else if (e.state === 'fire') { e.beamA += e.sweepDir * 1.25 * dt; if (e.t > 0.9) { e.state = 'idle'; e.t = 0; e.beamOn = false; } }
    if (e.state !== 'fire') e.beamOn = false;
  },
  // 화염전차: 다가와서 가까우면 화염 방사
  flame(e, dt, k) {
    idleIfOdd(e, 'idle', 'warn', 'fire');
    if (e.state === 'idle') {
      e.dir = Math.sign(k.dx) || e.dir;
      walk(e, dt, Math.abs(k.dx) > 130 && groundAhead(e) ? k.T.speed : 0);
      if (k.sameLevel && Math.abs(k.dx) < 160 && e.t > 1.2) { e.state = 'warn'; e.t = 0; enemySfx(e, 'act'); }
    } else if (e.state === 'warn') { walk(e, dt, 0); if (e.t > 0.45) { e.state = 'fire'; e.t = 0; e.fT = 0; } }
    else {
      walk(e, dt, 0);
      if ((e.fT -= dt) <= 0) {
        e.fT = 0.05;
        bullets.push({ x: e.dir > 0 ? e.x + e.w - 4 : e.x - 8, y: e.y + 8 + Math.random() * 8, w: 12, h: 12, vx: e.dir * (230 + Math.random() * 60), vy: (Math.random() - 0.5) * 50, kind: 'flame', life: 0.45 });
      }
      if (e.t > 0.9) { e.state = 'idle'; e.t = 0; }
    }
  },
  // 독액탱크: 독액 덩어리를 던지면 떨어진 자리에 잠깐 독 웅덩이
  poison(e, dt, k) {
    idleIfOdd(e, 'idle', 'throw');
    patrolSlow(e, dt, k.T.speed);
    if (e.state === 'idle' && e.t > 2.1 && Math.abs(k.dx) < 420) { e.state = 'throw'; e.t = 0; e.dir = Math.sign(k.dx) || e.dir; }
    else if (e.state === 'throw' && e.t > 0.4) {
      const ft = 0.9, sx = k.cx, sy = e.y + 4;
      bullets.push({ x: sx - 7, y: sy - 7, w: 14, h: 14, vx: (k.pcx - sx) / ft, vy: (k.pcy - sy) / ft - 0.5 * GRAVITY * 0.55 * ft, grav: GRAVITY * 0.55, kind: 'bomb', poison: true });
      enemySfx(e, 'act', 'throw'); e.state = 'idle'; e.t = 0;
    }
  },
  // 드릴딱정벌레: 땅속으로 파고들어 주인공 발밑에서 튀어나옴
  burrow(e, dt, k) {
    idleIfOdd(e, 'idle', 'dig', 'under', 'air');
    if (e.state === 'idle') {
      patrol(e, dt, k.T.speed);
      if (e.t > 2 && Math.abs(k.dx) < 320 && onFloor(e) && Math.abs(e.y + e.h - FLOOR_Y()) < 2) { e.state = 'dig'; e.t = 0; enemySfx(e, 'act'); }
    } else if (e.state === 'dig') {
      walk(e, dt, 0); if (Math.random() < 0.5) burst(k.cx, e.y + e.h, '#8a7f72', 2, 90);
      if (e.t > 0.45) { e.state = 'under'; e.t = 0; e.ghost = true; e.alpha = 0.12; }
    } else if (e.state === 'under') {
      const dir = Math.sign(k.pcx - k.cx), nx = e.x + dir * 170 * dt;
      if (solidAt(nx + e.w / 2, FLOOR_Y() + 2) && nx > TS && nx < W - TS - e.w) e.x = nx;   // 바닥 구멍은 못 지나감
      if (Math.random() < 0.6) burst(e.x + e.w / 2, FLOOR_Y(), '#8a7f72', 1, 70);
      if (e.t > 1.4 || Math.abs(k.pcx - k.cx) < 8) { e.state = 'air'; e.t = 0; e.ghost = false; e.alpha = 1; e.vy = -520; addShake(4); enemySfx(e, 'act', 'slam'); burst(k.cx, FLOOR_Y(), '#a8a29e', 14, 200); }
    } else { walk(e, dt, 0); if (onFloor(e) && e.vy >= 0 && e.t > 0.2) { e.state = 'idle'; e.t = 0; } }
  },
  // 방패병봇: 주인공 쪽으로 돌아서서 방패로 막다가 돌진. 벽에 부딪혀 기절하면 무방비
  shield(e, dt, k) {
    if (e.state === 'idle' && e.t > 0.5 && Math.abs(k.dx) < 280 && Math.sign(k.dx) !== e.dir) { e.dir = Math.sign(k.dx) || e.dir; e.t = 0; }
    chargeLike(e, dt, k, 1);
  },
  // 중전차: 돌진하면 벽에 세 번 튕기며 왕복한 뒤에야 멈춤
  ram(e, dt, k) { chargeLike(e, dt, k, 3); },
  // 음파봇: 보였다 사라졌다 하며 따라오고, 보일 때 8방향 음파
  ring(e, dt, k) {
    const { sp, d } = phaseCycle(e, k); phaseMove(e, dt, k, sp, d);
    const cyc = e.t % 3.8;
    if (!e.ghost && cyc > 1.2 && !e.rang) { e.rang = true; enemySfx(e, 'act'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; shoot(e, k.cx + Math.cos(a) * 50, k.cy + Math.sin(a) * 50, 150, { kind: 'shot', noWall: false }); } }
    if (cyc < 1) e.rang = false;
  },
  // 로켓폭격기 (v1.3.1: 사라지지 않음): 주인공 머리 위 비스듬한 곳을 좌우로 오가다, 깜빡인 뒤 유도 로켓
  rocket(e, dt, k) {
    idleIfOdd(e, 'idle', 'warn', 'dip');
    if (!e.side) e.side = k.dx > 0 ? -1 : 1;
    // 쏜 뒤에는 주인공 쪽으로 낮게 내려와 1.3초 머묾 (이때 검으로 벨 수 있음)
    const low = e.state === 'dip';
    hover(e, dt, Math.max(TS + 40, Math.min(W - TS - 40, k.pcx + e.side * (low ? 55 : 130))), Math.max(TS + 40, k.pcy - (low ? 20 : 110)), low ? 2.4 : 1.6);
    e.dir = Math.sign(k.dx) || e.dir;
    if (e.state === 'idle' && e.t > 2.4) { e.state = 'warn'; e.t = 0; enemySfx(e, 'act', 'charge'); }
    else if (e.state === 'warn' && e.t > 0.5) { shoot(e, k.pcx, k.pcy, 170, { kind: 'homing', home: 1.6, life: 2.6, w: 12, h: 12 }); enemySfx(e, 'act', 'eshot'); e.state = 'dip'; e.t = 0; }
    else if (e.state === 'dip' && e.t > 1.3) { e.state = 'idle'; e.t = 0; e.side = -e.side; }   // 반대쪽으로 자리를 바꿈
  },
  // 파멸의핵 (v1.3.1: 사라지지 않음): 둘레에 파편 3개가 돌며 천천히 다가옴. 4초마다 잠깐 멈췄다 빠르게 밀고 들어옴. 벤 파편은 2초 뒤 다시 생김
  orbit(e, dt, k) {
    idleIfOdd(e, 'idle', 'warn', 'rush');
    const d = Math.hypot(k.dx, k.dy) || 1;
    e.dir = Math.sign(k.dx) || e.dir;
    const sp = e.state === 'warn' ? 0 : e.state === 'rush' ? k.T.speed * 2.2 : k.T.speed * 0.7;
    if (e.state === 'idle' && e.t > 4) { e.state = 'warn'; e.t = 0; enemySfx(e, 'act'); }
    else if (e.state === 'warn' && e.t > 0.6) { e.state = 'rush'; e.t = 0; }
    else if (e.state === 'rush' && e.t > 0.7) { e.state = 'idle'; e.t = 0; }
    e.x += (k.dx / d * sp + e.kbx) * dt; e.y += k.dy / d * sp * dt;
    e.x = Math.max(0, Math.min(W - e.w, e.x)); e.y = Math.max(TS, Math.min(RH - TS - e.h, e.y));
    const mine = bullets.filter(b => b.owner === e).length;
    if (mine < 3 && (e.orbT = (e.orbT || 0) - dt) <= 0) {
      e.orbT = mine === 0 && !e.orbInit ? 0 : 2; e.orbInit = true;
      bullets.push({ x: k.cx, y: k.cy, w: 12, h: 12, vx: 0, vy: 0, kind: 'orb', owner: e, ang: Math.random() * 6.28 });
    }
  },
  // 저격봇: 조준선으로 오래 노린 뒤 아주 빠른 한 발
  snipe(e, dt, k) {
    walk(e, dt, 0); e.dir = Math.sign(k.dx) || 1;
    idleIfOdd(e, 'idle', 'aim');
    if (e.state === 'idle' && e.t > 2) { e.state = 'aim'; e.t = 0; e.aim = { x: k.pcx, y: k.pcy }; enemySfx(e, 'act', 'charge'); }
    else if (e.state === 'aim') {
      if (e.t < 0.85) { e.aim.x += (k.pcx - e.aim.x) * Math.min(1, dt * 4); e.aim.y += (k.pcy - e.aim.y) * Math.min(1, dt * 4); }   // 마지막 0.25초는 고정 (피할 틈)
      if (e.t > 1.1) { shoot(e, e.aim.x, e.aim.y, 640, { w: 12, h: 6 }); enemySfx(e, 'act', 'laser'); e.state = 'idle'; e.t = 0; }
    }
  },
  // 플라즈마메카: 느리게 따라오는 커다란 플라즈마 구슬
  plasma(e, dt, k) {
    walk(e, dt, 0); e.dir = Math.sign(k.dx) || 1;
    idleIfOdd(e, 'idle', 'warn');
    if (e.state === 'idle' && e.t > 3) { e.state = 'warn'; e.t = 0; }
    else if (e.state === 'warn' && e.t > 0.5) { shoot(e, k.pcx, k.pcy, 115, { kind: 'plasma', home: 1.4, life: 4.5, w: 18, h: 18 }); enemySfx(e, 'act', 'eshot'); e.state = 'idle'; e.t = 0; }
  },
  // 증기거인: 내려치면 주인공 발밑에서 증기 기둥이 뿜어져 나옴 (바닥에 김이 먼저 새어 나옴)
  steam(e, dt, k) {
    golemLike(e, dt, k, () => {
      for (const ox of [0, -95, 95]) {
        const x = Math.max(TS, Math.min(W - TS - 22, k.pcx + ox - 11));
        bullets.push({ x, y: FLOOR_Y() - 84, w: 22, h: 84, vx: 0, vy: 0, kind: 'steam', delay: 0.7, life: 1.45, noCut: true, noWall: true });
      }
    });
  },
  // 타이탄워커: 주인공 쪽으로 크게 뛰어 내려찍으면 충격파 + 천장 파편
  titan(e, dt, k) {
    idleIfOdd(e, 'idle', 'raise', 'air', 'slam');
    if (e.state === 'idle') {
      patrol(e, dt, k.T.speed);
      if (Math.abs(k.dx) < 280 && e.t > 2 && onFloor(e)) { e.state = 'raise'; e.t = 0; e.dir = Math.sign(k.dx) || e.dir; enemySfx(e, 'act', 'charge'); }
    } else if (e.state === 'raise') { walk(e, dt, 0); if (e.t > 0.55) { e.state = 'air'; e.t = 0; e.vy = -560; e.vx = Math.sign(k.dx) * Math.min(Math.abs(k.dx) * 1.1, 190); } }
    else if (e.state === 'air') {
      e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
      const r = moveBox(e, e.vx * dt, e.vy * dt);
      if (onFloor(e) && e.vy >= 0 && e.t > 0.15) {
        e.vy = 0; e.state = 'slam'; e.t = 0; addShake(11); enemySfx(e, 'act', 'slam');
        const fy = e.y + e.h - 16;
        for (const s of [-1, 1]) bullets.push({ x: s > 0 ? e.x + e.w : e.x - 18, y: fy, w: 18, h: 16, vx: s * 230, vy: 0, kind: 'wave' });
        for (let i = 0; i < 4; i++) bullets.push({ x: TS + 20 + Math.random() * (W - 2 * TS - 54), y: TS + 2, w: 14, h: 14, vx: 0, vy: 0, grav: GRAVITY * 0.6, kind: 'debris', delay: 0.35 + i * 0.22 });
        burst(e.x + e.w / 2, e.y + e.h, '#a8a29e', 18, 220);
      } else if (r.hitY) e.vy = 0;
      if (r.hitX) e.vx = 0;
    } else { walk(e, dt, 0); if (e.t > 1) { e.state = 'idle'; e.t = 0; } }
  },
};
function sniperMove(e, dt, k) {
  e.dir = Math.sign(k.dx) || e.dir;
  const want = Math.abs(k.dx) < 170 ? -Math.sign(k.dx) : Math.abs(k.dx) > 260 ? Math.sign(k.dx) : 0;
  const r = moveBox(e, want * k.T.speed * dt + e.kbx * dt, (e.baseY + Math.sin(e.t * 2) * 14 - e.y) * dt * 3);
  if (r.hitX) e.baseY = e.baseY === 5 * TS ? 4.5 * TS : 5 * TS;
}
function patrolSlow(e, dt, speed) { patrol(e, dt, e.state === 'idle' ? speed : 0); }
// 돌진 계열 공통 (bounces: 벽에 몇 번 튕긴 뒤 기절할지)
function chargeLike(e, dt, k, bounces) {
  idleIfOdd(e, 'idle', 'windup', 'charge', 'stun');
  let sp = k.T.speed;
  if (e.state === 'idle' && k.sameLevel && Math.sign(k.dx) === e.dir && Math.abs(k.dx) < 380 && e.t > 0.8) { e.state = 'windup'; e.t = 0; e.bnc = 0; enemySfx(e, 'act', 'charge'); }
  if (e.state === 'windup') { sp = 0; if (e.t > 0.5) { e.state = 'charge'; e.t = 0; } }
  else if (e.state === 'charge') sp = bounces > 1 ? 260 : 290;
  else if (e.state === 'stun') { sp = 0; if (e.t > 1.3) { e.state = 'idle'; e.t = 0; } }
  const r = walk(e, dt, sp);
  if (atEdge(e)) r.hitX = true;
  if (r.hitX || (onFloor(e) && !groundAhead(e))) {
    if (e.state === 'charge') {
      if (r.hitX) addShake(5);
      if (++e.bnc < bounces) { e.dir *= -1; enemySfx(e, 'act', 'slam'); }
      else { e.state = 'stun'; e.t = 0; e.dir *= -1; }
    } else if (e.state === 'idle') { e.dir *= -1; e.t = 0; }
  }
}
// 골렘 계열 공통: 걷다가 가까우면 팔을 들어 내려침 (slamFx: 내려칠 때 일어나는 일)
function golemLike(e, dt, k, slamFx) {
  idleIfOdd(e, 'idle', 'raise', 'slam');
  if (e.state === 'idle') {
    patrol(e, dt, k.T.speed);
    if (Math.abs(k.dx) < 240 && e.t > 1.8 && onFloor(e)) { e.state = 'raise'; e.t = 0; e.dir = Math.sign(k.dx) || e.dir; }
  } else if (e.state === 'raise') {
    walk(e, dt, 0);
    if (e.t > 0.7) { e.state = 'slam'; e.t = 0; addShake(8); enemySfx(e, 'act', 'slam'); slamFx(); burst(e.x + e.w / 2, e.y + e.h, '#d8dde3', 14, 180); }
  } else { walk(e, dt, 0); if (e.t > 1.1) { e.state = 'idle'; e.t = 0; } }
}

// 새 탄·레이저 그리기 (drawEnemies에서 부름)
function drawBulletNew(b) {
  const t = performance.now() / 1000, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  if (b.hidden) return true;
  switch (b.kind) {
    case 'spark':
      ctx.fillStyle = `rgba(120,200,255,${0.4 + Math.random() * 0.4})`; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#eaffff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - 6, cy + 4); ctx.lineTo(cx - 1, cy - 4); ctx.lineTo(cx + 1, cy + 2); ctx.lineTo(cx + 6, cy - 5); ctx.stroke();
      return true;
    case 'flame': {
      const k = Math.max(0, b.life / 0.45);
      ctx.fillStyle = `rgba(255,${120 + k * 120},40,${0.25 + k * 0.6})`; ctx.beginPath(); ctx.arc(cx, cy, 5 + (1 - k) * 8, 0, Math.PI * 2); ctx.fill();
      return true;
    }
    case 'puddle':
      ctx.fillStyle = `rgba(139,212,80,${Math.min(1, b.life) * 0.75})`; ctx.beginPath(); ctx.ellipse(cx, b.y + 4, b.w / 2, 5, 0, 0, Math.PI * 2); ctx.fill();
      if (Math.random() < 0.1) parts.push({ x: b.x + Math.random() * b.w, y: b.y, vx: 0, vy: -40, life: 0.5, color: '#b6e36d', size: 2 });
      return true;
    case 'homing': case 'plasma': {
      const r = b.w / 2, col = b.kind === 'plasma' ? '200,120,255' : '255,150,60';
      ctx.fillStyle = `rgba(${col},.3)`; ctx.beginPath(); ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgb(${col})`; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.4, 0, Math.PI * 2); ctx.fill();
      if (Math.random() < 0.5) parts.push({ x: cx, y: cy, vx: 0, vy: 0, life: 0.3, color: `rgb(${col})`, size: 3 });
      return true;
    }
    case 'orb':
      ctx.fillStyle = '#ff5a6e'; ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 6);
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 0); ctx.lineTo(0, 8); ctx.lineTo(-6, 0); ctx.fill(); ctx.restore();
      return true;
    case 'steam':
      if (b.delay > 0) {   // 경고: 바닥에서 김이 새어 나옴
        ctx.fillStyle = `rgba(230,240,255,${0.25 + Math.sin(t * 30) * 0.15})`; ctx.fillRect(b.x, FLOOR_Y() - 6, b.w, 6);
        if (Math.random() < 0.3) parts.push({ x: b.x + Math.random() * b.w, y: FLOOR_Y() - 4, vx: 0, vy: -60, life: 0.4, color: '#e6f0ff', size: 2 });
      } else {
        const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h); g.addColorStop(0, 'rgba(240,245,255,0)'); g.addColorStop(0.3, 'rgba(240,245,255,.75)'); g.addColorStop(1, 'rgba(200,215,235,.9)');
        ctx.fillStyle = g; ctx.fillRect(b.x + Math.sin(t * 20) * 2, b.y, b.w, b.h);
      }
      return true;
    case 'debris':
      if (b.delay > 0) { ctx.fillStyle = `rgba(0,0,0,${0.3 + Math.sin(t * 20) * 0.1})`; ctx.beginPath(); ctx.ellipse(cx, FLOOR_Y() - 1, 10, 3, 0, 0, Math.PI * 2); ctx.fill(); return true; }
      ctx.fillStyle = '#8a7f72'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.fillStyle = '#b8ada0'; ctx.fillRect(b.x + 2, b.y + 2, 5, 4);
      return true;
  }
  return false;
}
function drawEnemyExtras(e, x, y) {
  const T = e.T;
  if (T.v === 'sweep' && (e.state === 'aim' || e.state === 'fire')) {
    const [x1, y1, x2, y2] = beamEnd(e);
    if (e.state === 'aim') { ctx.strokeStyle = `rgba(255,60,60,${0.25 + e.t * 0.5})`; ctx.lineWidth = 1; ctx.setLineDash([6, 6]); }
    else { ctx.strokeStyle = 'rgba(122,220,255,.35)'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.strokeStyle = '#e6fbff'; ctx.lineWidth = 5; }
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
  }
  if (T.v === 'snipe' && e.state === 'aim') {
    ctx.strokeStyle = `rgba(255,30,30,${e.t > 0.85 ? (Math.floor(e.t * 20) % 2 ? 0.9 : 0.3) : 0.35})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + e.w / 2, y + e.h / 2); ctx.lineTo(e.aim.x, e.aim.y); ctx.stroke();
  }
  if (T.v === 'shield' && e.state !== 'stun') {   // 앞쪽 방패
    const fx = e.dir > 0 ? x + e.w + 2 : x - 6;
    ctx.fillStyle = 'rgba(150,220,255,.55)'; ctx.fillRect(fx, y + 2, 4, e.h - 4);
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(fx + (e.dir > 0 ? 3 : 0), y + 4, 1, e.h - 8);
  }
  if (['lunge', 'flame', 'dash', 'rocket', 'orbit'].includes(T.v) && (e.state === 'windup' || e.state === 'warn')) {
    ctx.fillStyle = '#ff3b3b'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', x + e.w / 2, y - 8); ctx.textAlign = 'left';
  }
  if (T.v === 'burrow' && e.state === 'under') {   // 땅속에서 움직이는 흙더미
    ctx.fillStyle = '#6b5a48'; ctx.beginPath(); ctx.ellipse(x + e.w / 2, FLOOR_Y(), e.w / 2, 6, 0, Math.PI, 0); ctx.fill();
  }
}
