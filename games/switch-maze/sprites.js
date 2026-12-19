// 그림 불러오기: FJ 디자인 시트(designs/)에서 잘라낸 주인공·적 30종·바이옴 30종(배경·타일·발판)
// 모든 그림이 다 불러와져야 게임을 시작할 수 있음 (SPR.ready)
const SPR = { tileTop: [], tileFill: [], plat: [], hero: {}, heroWhite: {}, enemy: {}, enemyWhite: {}, biome: [], misc: {}, loaded: 0, total: 0, ready: false };
// 주인공 그림: 이름 → [파일, 머리 가운데 x(그림 안 px, 원본 크기 기준)]
const HERO_FRAMES = { idle: 39.2, run: 44.3, slash: 44.3, jump: 45.3, gun: 36.3, gunrun: 49.9, gunjump: 40.3 };
// 걷기: SpriteCook으로 만든 8프레임 걷기 (가로로 이어 붙인 그림). 총 들고 걷기는 총 자세 윗몸 + 같은 다리
const HERO_STRIPS = { walk: { n: 8, w: 78, ax: 33 }, gunwalk: { n: 8, w: 85, ax: 36.3 } };
for (const k in HERO_STRIPS) HERO_FRAMES[k] = HERO_STRIPS[k].ax;
const HERO_SCALE = 0.46;   // 원본 80px 높이 그림 → 게임 안 약 36px

function whiteCopy(img) {   // 맞았을 때 하얗게 번쩍이는 그림
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  return c;
}
function loadImg(src, done) {
  SPR.total++;
  const im = new Image();
  im.onload = () => { done?.(im); if (++SPR.loaded === SPR.total) SPR.ready = true; };
  im.onerror = () => { console.warn('그림을 못 불러옴', src); if (++SPR.loaded === SPR.total) SPR.ready = true; };
  im.src = src;
  return im;
}
for (const k in HERO_FRAMES) SPR.hero[k] = loadImg(`assets/hero/${k}.png`, im => { SPR.heroWhite[k] = whiteCopy(im); });
SPR.misc.big = loadImg('assets/hero/big.png');
SPR.misc.portrait = loadImg('assets/hero/portrait.png');
for (let i = 1; i <= 30; i++) {
  const k = 'e' + String(i).padStart(2, '0');
  SPR.enemy[k] = loadImg(`assets/enemies/${k}.png`, im => { SPR.enemyWhite[k] = whiteCopy(im); });
  const n = String(i).padStart(2, '0');
  SPR.biome.push(loadImg(`assets/biomes/b${n}.jpg`));
  // FJ 바이옴 타일 시트(designs/tiles1~3.png): 윗면 타일·속 타일·떠 있는 발판 (15·16·21번 발판은 시트를 참고해 SpriteCook으로 새로 만듦)
  SPR.tileTop.push(loadImg(`assets/tiles/t${n}_top.png`));
  SPR.tileFill.push(loadImg(`assets/tiles/t${n}_fill.png`));
  SPR.plat.push(loadImg(`assets/tiles/p${n}.png`));
}
// 디자인 시트에 없던 칸(가시·부서지는 발판·깜빡이는 블록·잠긴 문·더블 점프 문·움직이는 발판): FJ 타일 시트를 참고해 SpriteCook으로 만듦
// 아이템 그림: FJ 아이템 디자인 시트(designs/items.png)에서 잘라냄. 대시 모듈·더블 점프 부츠·50%/100% 회복·에너지 블래스터
SPR.item = {}; SPR.door = {}; SPR.sw = {};
// 색깔 문·스위치: FJ 시트(designs/doors_switches.png)에서 10색 (빨강01·파랑18·초록11·노랑07·주황04·보라21·분홍25·하양30·구리29·하늘14)
for (const c of SWITCH_COLORS) { SPR.door[c] = loadImg(`assets/doors/door_${c}.png`); SPR.sw[c] = loadImg(`assets/doors/switch_${c}.png`); }
for (const k of ['dash', 'djump', 'half', 'full', 'gun']) SPR.item[k] = loadImg(`assets/items/${k}.png`);
for (const k of ['spike', 'crumble', 'lock', 'gate', 'blink', 'blink2', 'mplat']) SPR.misc[k] = loadImg(`assets/misc/${k}.png`);
