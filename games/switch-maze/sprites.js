// 그림 불러오기: FJ 디자인 시트(designs/)에서 잘라낸 주인공·적 30종·바이옴 30종(배경·타일·발판)
// 모든 그림이 다 불러와져야 게임을 시작할 수 있음 (SPR.ready)
const SPR = { tileTop: [], tileFill: [], plat: [], hero: {}, heroWhite: {}, enemy: {}, enemyWhite: {}, biome: [], misc: {}, loaded: 0, total: 0, ready: false };
// 주인공 그림: 이름 → [파일, 머리 가운데 x(그림 안 px, 원본 크기 기준)]
const HERO_FRAMES = { idle: 39.2, run: 44.3, slash: 44.3, jump: 45.3, gun: 36.3, gunrun: 49.9, gunjump: 40.3 };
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
  // FJ 바이옴 타일 시트(designs/tiles1~3.png): 윗면 타일·속 타일·떠 있는 발판 (15·16·21번은 발판 그림이 없어 타일로 그림)
  SPR.tileTop.push(loadImg(`assets/tiles/t${n}_top.png`));
  SPR.tileFill.push(loadImg(`assets/tiles/t${n}_fill.png`));
  SPR.plat.push([15, 16, 21].includes(i) ? null : loadImg(`assets/tiles/p${n}.png`));
}
