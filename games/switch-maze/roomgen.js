// 방 발판 배치 생성기 (v1.2.0, FJ 요청: 타일을 작게 해서 배치를 10배 이상 다양하게, 막히는 방은 없게)
// 방은 작은 타일(20px) 32×20칸. 벽·문·가시 같은 큰 구조는 game.js가 40px 단위로 만들고, 여기서는 떠 있는 발판을 만듦.
// 만든 배치는 주인공과 같은 물리(중력·점프·속도·몸 크기)로 직접 뛰어 보며 모든 출구·아이템에 갈 수 있는지 확인하고,
// 못 가면 다시 만듦. 더블 점프·대시 없이 한 번 점프만으로 갈 수 있어야 통과.
const RG = {
  FT: 20, FC: 32, FR: 20,                  // 작은 타일 크기, 가로·세로 칸 수
  G: 1800, JUMP: 735, SPEED: 200, FALL: 900, ACC_G: 9000, ACC_A: 3600,
  PW: 24, PH: 30,                          // 주인공 몸 크기
};

// 0 빈칸, 1 벽(발판), 7 아래에서 뚫고 올라가는 발판. 그 밖의 값(2 높은 벽, 8 덤불, 'lock…' 잠긴 문)은 벽으로 침
const rgSolid = v => v !== 0 && v !== 3 && v !== 4 && v !== 5 && v !== 6 && v !== 7;
const rgOneWay = v => v === 4 || v === 5 || v === 6 || v === 7;

// 떠 있는 발판 배치 만들기.
// grid: 큰 구조가 들어간 작은 타일 격자(복사해서 씀), spec: { N: 천장 구멍이 있는지 }
// 돌려주는 값: { plats: [{ r, c0, c1 }], tries } (r = 발판 줄, c0~c1 = 칸)
function rgMakeLayout(grid, spec, rnd, goals) {
  for (let tries = 1; tries <= 60; tries++) {
    const plats = [];
    const g = grid.map(row => row.slice());
    const free = (r, c0, c1, pad = 2) => {   // 위·아래 pad줄, 양옆 1칸까지 비어 있어야 함
      for (let rr = r - pad; rr <= r + pad; rr++) for (let cc = c0 - 1; cc <= c1 + 1; cc++) {
        if (rr < 0 || rr >= RG.FR || cc < 0 || cc >= RG.FC) return false;
        if (g[rr][cc] !== 0) return false;
      }
      return true;
    };
    const put = (r, c0, c1) => { for (let c = c0; c <= c1; c++) g[r][c] = 7; plats.push({ r, c0, c1 }); };
    // 천장 구멍(작은 칸 14~17열)으로 올라가는 계단: 바닥에서 시작해 한 번에 3~5줄씩 올라감
    if (spec.N) {
      let r = 18, x = rnd() < 0.5 ? 3 + Math.floor(rnd() * 6) : 20 + Math.floor(rnd() * 6);   // 시작 기준 칸
      let ok = true, guard = 0;
      while (r > 7 && guard++ < 12) {
        const up = 3 + Math.floor(rnd() * 3);                     // 60~100px 위로
        const nr = Math.max(6, r - up);
        const w = 3 + Math.floor(rnd() * 4);                      // 3~6칸
        const toward = (x + w / 2 < 16 ? 1 : -1) * (rnd() < 0.75 ? 1 : -1);
        let c0 = x + toward * (1 + Math.floor(rnd() * 4)) - (toward < 0 ? w : 0);
        c0 = Math.max(2, Math.min(RG.FC - 3 - w, c0));
        if (nr <= 9) c0 = Math.max(10, Math.min(18 - w + 3, c0));  // 맨 위 발판은 구멍 가까이
        if (!free(nr, c0, c0 + w - 1)) { ok = false; break; }
        put(nr, c0, c0 + w - 1); r = nr; x = c0 + Math.floor(w / 2);
      }
      if (!ok) continue;
    }
    // 장식 겸 길이 되는 발판 0~5개 (줄 5~14 사이 = 바닥보다 3줄 이상 위라서 바닥으로 걷는 길은 안 막음)
    const n = Math.floor(rnd() * 6);
    for (let k = 0, guard = 0; k < n && guard < 40; guard++) {
      const w = 2 + Math.floor(rnd() * 7), r = 5 + Math.floor(rnd() * 10), c0 = 2 + Math.floor(rnd() * (RG.FC - 4 - w));
      if (spec.N && c0 + w > 12 && c0 < 20 && r < 7) continue;      // 천장 구멍 바로 밑은 비움
      if (!free(r, c0, c0 + w - 1)) continue;
      put(r, c0, c0 + w - 1); k++;
    }
    if (!goals || rgCheck(g, goals)) return { plats, tries, grid: g };
  }
  return null;   // 계속 실패하면 game.js가 예전 고정 배치로 씀
}

// ---------- 주인공 물리로 직접 뛰어 보는 검사 ----------
function rgSim(g, s, input, frames, onFrame) {
  // s: { x, y, vx, vy }  input(f) → { dir, jump }  (jump는 첫 프레임에만 의미)
  const dt = 1 / 60, P = RG;
  const at = (px, py) => { const c = Math.floor(px / P.FT), r = Math.floor(py / P.FT); if (r < 0 || r >= P.FR || c < 0 || c >= P.FC) return 0; return g[r][c]; };
  const hits = (x, y) => { for (const px of [x, x + P.PW / 2, x + P.PW - 1]) for (const py of [y, y + P.PH / 2, y + P.PH - 1]) if (rgSolid(at(px, py))) return true; return false; };
  let onGround = true;
  for (let f = 0; f < frames; f++) {
    const { dir, jump } = input(f);
    if (jump && onGround) { s.vy = -P.JUMP; onGround = false; }
    const target = dir * rgSpeed, acc = onGround ? P.ACC_G : P.ACC_A;
    if (s.vx < target) s.vx = Math.min(target, s.vx + acc * dt); else if (s.vx > target) s.vx = Math.max(target, s.vx - acc * dt);
    s.vy = Math.min(s.vy + P.G * dt, P.FALL);
    // x
    let amt = s.vx * dt, steps = Math.ceil(Math.abs(amt) / 4);
    for (let i = 0; i < steps; i++) { const nx = s.x + amt / steps; if (hits(nx, s.y)) { s.vx = 0; break; } s.x = nx; }
    // y
    const prevBottom = s.y + P.PH;
    amt = s.vy * dt; steps = Math.ceil(Math.abs(amt) / 4); let blocked = false;
    for (let i = 0; i < steps; i++) { const ny = s.y + amt / steps; if (hits(s.x, ny)) { blocked = true; break; } s.y = ny; }
    let landed = blocked && s.vy > 0;
    if (!blocked && s.vy >= 0) {   // 위에서 내려올 때만 밟히는 발판
      const bottom = s.y + P.PH, r = Math.floor(bottom / P.FT), top = r * P.FT;
      if (top >= prevBottom - 0.5 && top <= bottom) for (const px of [s.x + 2, s.x + P.PW - 3]) {
        if (rgOneWay(at(px, top + 1))) { s.y = top - P.PH; landed = true; break; }
      }
    }
    if (blocked || landed) s.vy = 0;
    onGround = landed;
    if (onFrame(s, f, onGround)) return true;
    if (s.y > P.FR * P.FT + 40) return false;
  }
  return false;
}

// goals: { starts: [{x,y,vx,vy}], targets: [{ name, test(s) }] }  → 모든 시작점에서 모든 목표에 갈 수 있으면 true
// 느린 바이옴(끈적이 등)에서도 갈 수 있게 0.6배 속도로 확인 (보통 속도는 실제 게임 물리 테스트로 따로 확인)
function rgCheck(g, goals) {
  for (const mul of [0.6]) { rgSpeed = RG.SPEED * mul; if (!rgCheckOnce(g, goals)) { rgSpeed = RG.SPEED; return false; } }
  rgSpeed = RG.SPEED;
  return true;
}
let rgSpeed = RG.SPEED;
function rgCheckOnce(g, goals) {
  for (const st of goals.starts) {
    const found = new Set(), seen = new Set(), queue = [];
    const addStand = s => { const k = Math.round(s.x / 10) + ',' + Math.round(s.y); if (!seen.has(k)) { seen.add(k); queue.push({ x: s.x, y: s.y }); } };
    // 시작: 들어오는 움직임을 흉내 냄 (떨어지거나 솟아오르며 들어오는 경우 포함)
    for (const dir of [-1, 0, 1]) rgSim(g, { ...st }, () => ({ dir, jump: false }), 150, (s, f, ground) => {
      for (const t of goals.targets) if (t.test(s)) found.add(t.name);
      if (ground) { addStand(s); return true; }
      return false;
    });
    const profiles = [];
    for (const v0 of [-rgSpeed, 0, rgSpeed]) for (const d of [-1, 0, 1]) for (const jump of [true, false]) {
      if (!jump && d === 0) continue;
      if (jump) for (const sw of [999, 14]) profiles.push({ v0, d, jump, sw, len: 1 });
      else for (const len of [4, 12]) profiles.push({ v0, d, jump, sw: 999, len });   // 걷기: 조금·많이 (떨어지면 내려앉을 때까지)
    }
    let n = 0;
    while (queue.length && found.size < goals.targets.length && n++ < 600) {
      // 가장 높이 올라선 곳부터 (천장 구멍을 빨리 찾음)
      let bi = 0; for (let i = 1; i < queue.length; i++) if (queue[i].y < queue[bi].y) bi = i;
      const p = queue.splice(bi, 1)[0];
      for (const pr of profiles) {
        let air = false;
        rgSim(g, { x: p.x, y: p.y, vx: pr.v0, vy: 0 }, f => ({ dir: f < pr.sw ? pr.d : -pr.d, jump: pr.jump && f === 0 }), 120, (s, f, ground) => {
          for (const t of goals.targets) if (t.test(s)) found.add(t.name);
          if (s.x + RG.PW / 2 < 0 || s.x + RG.PW / 2 > RG.FC * RG.FT || s.y + RG.PH < 0) return true;   // 방을 나감 (위로는 몸 전체가 나갈 때까지 봄: 여유 확인용)
          if (!ground) air = true;
          if (ground && (air || f + 1 >= pr.len)) { addStand(s); return true; }
          return false;
        });
      }
    }
    if (found.size < goals.targets.length) return false;
  }
  return true;
}

if (typeof module !== 'undefined') module.exports = { RG, rgMakeLayout, rgCheck, rgSim };
