// 효과음: CellCog로 만든 소리 파일(assets/sfx, 적마다 다른 소리 assets/sfx/en). 파일을 못 불러오면 브라우저에서 직접 합성. 배경음악: FJ가 보내 준 파일(assets/music), 없으면 합성 칩튠.
// sfx('jump') 처럼 부르고, music('stage') 로 배경음악을 바꿈. N 키 = 소리 켜기/끄기.
const AUDIO_KEY = 'switchMaze.audio';
// music/sfx: 켜짐·꺼짐, musicVol/sfxVol: 볼륨 0~1 (기본 0.7 = 맞춰 둔 균형, 1이면 그보다 약 3dB 크게)
const audioSet = Object.assign({ music: true, sfx: true, musicVol: 0.7, sfxVol: 0.7 }, JSON.parse(localStorage.getItem(AUDIO_KEY) || '{}'));
const volK = k => audioSet[k] ? audioSet[k + 'Vol'] / 0.7 : 0;   // 볼륨 배율
let actx = null, master, sfxBus, sampBus, musicBus, noiseBuf, pulseWave;
// 효과음이 배경음악(mp3)에 묻히지 않도록 효과음은 크게, 음악은 조금 작게
// 소리 파일은 모두 같은 크기(-17dB)로 맞춰 두었고, SAMPLE_VOL로 배경음악보다 약 8dB 크게 들리게 함
const SFX_VOL = 2.4, SAMPLE_VOL = 1.6, MUSIC_VOL = 0.42, FILE_GAIN = 0.8;
let curTrack = null, wantTrack = null, seq = null;

function audioReady() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  actx = new AC();
  master = actx.createGain(); master.gain.value = 0.55;
  const comp = actx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  master.connect(comp); comp.connect(actx.destination);
  sfxBus = actx.createGain(); sfxBus.gain.value = SFX_VOL * volK('sfx'); sfxBus.connect(master);
  sampBus = actx.createGain(); sampBus.gain.value = SAMPLE_VOL * volK('sfx'); sampBus.connect(master);
  loadSamples();
  musicBus = actx.createGain(); musicBus.gain.value = MUSIC_VOL * volK('music'); musicBus.connect(master);
  noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // 25% 펄스파 (옛날 게임기 소리)
  const n = 32, re = new Float32Array(n), im = new Float32Array(n);
  for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
  pulseWave = actx.createPeriodicWave(re, im);
  if (wantTrack) { const t = wantTrack; wantTrack = null; music(t); }
  return true;
}
// 브라우저는 사용자가 키·클릭을 한 뒤에만 소리를 낼 수 있음
for (const ev of ['keydown', 'pointerdown', 'touchstart']) addEventListener(ev, () => audioReady(), { passive: true });

function saveAudio() {
  localStorage.setItem(AUDIO_KEY, JSON.stringify(audioSet));
  if (!actx) return;
  sfxBus.gain.setTargetAtTime(SFX_VOL * volK('sfx'), actx.currentTime, 0.02);
  sampBus.gain.setTargetAtTime(SAMPLE_VOL * volK('sfx'), actx.currentTime, 0.02);
  musicBus.gain.setTargetAtTime(MUSIC_VOL * volK('music'), actx.currentTime, 0.05);
}
function toggleSound() {
  const on = !(audioSet.music || audioSet.sfx);
  audioSet.music = audioSet.sfx = on;
  if (on) for (const k of ['music', 'sfx']) if (!audioSet[k + 'Vol']) audioSet[k + 'Vol'] = 0.7;
  saveAudio();
  return on;
}

// ---------- 소리 재료 ----------
function tone(type, f0, f1, dur, vol, at = 0, bus = sfxBus) {
  const t = actx.currentTime + at, o = actx.createOscillator(), g = actx.createGain();
  if (type === 'pulse') o.setPeriodicWave(pulseWave); else o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, fType, f0, f1 = f0, at = 0, bus = sfxBus, q = 1) {
  const t = actx.currentTime + at, s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf; f.type = fType; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
const NOTE = n => { // 'A4', 'C#5' → 주파수
  const m = /^([A-G])(#|b)?(\d)$/.exec(n); if (!m) return 0;
  const k = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * Math.pow(2, (k + (m[3] - 4) * 12) / 12);
};
const arp = (notes, step, dur, vol, type = 'pulse') => notes.forEach((n, i) => tone(type, NOTE(n), NOTE(n), dur, vol, i * step));

// ---------- 효과음 ----------
const SFX = {
  jump:    () => tone('pulse', 300, 620, 0.12, 0.16),
  djump:   () => { tone('pulse', 420, 900, 0.14, 0.15); tone('sine', 900, 1400, 0.1, 0.08, 0.04); },
  slash:   () => { noise(0.11, 0.35, 'bandpass', 5000, 1500, 0, sfxBus, 2); tone('triangle', 700, 200, 0.08, 0.08); },
  hit:     () => { tone('square', 220, 70, 0.1, 0.2); noise(0.08, 0.4, 'lowpass', 3000, 400); },
  kill:    () => { noise(0.35, 0.5, 'lowpass', 2500, 120); tone('square', 300, 40, 0.3, 0.16); tone('pulse', 880, 1320, 0.08, 0.08, 0.12); },
  clank:   () => { tone('square', 1600, 1500, 0.06, 0.1); tone('square', 2400, 2300, 0.05, 0.06, 0.01); },
  shoot:   () => { tone('pulse', 1400, 380, 0.11, 0.12); noise(0.05, 0.12, 'highpass', 4000); },
  dash:    () => { noise(0.2, 0.3, 'bandpass', 900, 3500, 0, sfxBus, 1.5); tone('sine', 200, 500, 0.15, 0.08); },
  hurt:    () => { tone('square', 520, 120, 0.25, 0.2); noise(0.15, 0.25, 'lowpass', 2000, 300); },
  land:    () => { noise(0.07, 0.35, 'lowpass', 900, 200); tone('sine', 140, 60, 0.07, 0.12); },
  switch:  () => { tone('square', 200, 200, 0.05, 0.15); arp(['C5', 'E5', 'G5', 'C6'], 0.06, 0.12, 0.1); },
  door:    () => { noise(0.4, 0.3, 'lowpass', 300, 1200); tone('triangle', 110, 220, 0.35, 0.12); },
  item:    () => arp(['G4', 'C5', 'E5', 'G5', 'C6', 'E6'], 0.055, 0.14, 0.12),
  potion:  () => arp(['E5', 'A5', 'C#6'], 0.05, 0.12, 0.1, 'triangle'),
  heal:    () => { arp(['C5', 'E5', 'G5', 'C6'], 0.07, 0.2, 0.09, 'triangle'); tone('sine', 520, 1040, 0.35, 0.06); },
  eshot:   () => tone('sawtooth', 900, 300, 0.12, 0.06),
  laser:   () => tone('sawtooth', 1800, 600, 0.18, 0.07),
  bomb:    () => { noise(0.5, 0.55, 'lowpass', 1500, 60); tone('sine', 120, 30, 0.4, 0.3); },
  throw:   () => tone('triangle', 300, 600, 0.15, 0.08),
  slam:    () => { noise(0.6, 0.6, 'lowpass', 800, 40); tone('sine', 80, 25, 0.5, 0.4); },
  charge:  () => tone('square', 160, 330, 0.3, 0.09),
  wake:    () => tone('sawtooth', 200, 800, 0.2, 0.06),
  spike:   () => { tone('square', 700, 100, 0.2, 0.15); noise(0.1, 0.3, 'highpass', 3000); },
  crumble: () => noise(0.3, 0.2, 'lowpass', 900, 150),
  locked:  () => { tone('square', 150, 140, 0.08, 0.12); tone('square', 150, 140, 0.08, 0.12, 0.12); },
  room:    () => noise(0.18, 0.06, 'bandpass', 400, 1600, 0, sfxBus, 0.7),
  move:    () => tone('pulse', 660, 660, 0.04, 0.08),
  select:  () => arp(['C5', 'G5'], 0.05, 0.08, 0.1),
  pause:   () => arp(['G5', 'C5'], 0.06, 0.08, 0.09),
  die:     () => { noise(0.9, 0.5, 'lowpass', 3000, 80); arp(['E4', 'C4', 'A3', 'F3'], 0.13, 0.22, 0.13, 'square'); },
  clear:   () => arp(['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6'], 0.09, 0.22, 0.12),
};
// ---------- 소리 파일 (CellCog) ----------
// 이름 → 크기 조절(1 = 그대로). 자주 나는 작은 소리는 줄이고, 중요한 소리는 조금 키움
const SAMPLE_GAIN = { move: 0.45, room: 0.4, land: 0.45, jump: 0.7, djump: 0.75, slash: 0.75, select: 0.9, pause: 0.6,
  crumble: 0.7, eshot: 0.6, laser: 0.65, throw: 0.6, charge: 0.7, wake: 0.6, clear: 0.9, item: 1.1, die: 1.1 };
const SAMPLE_NAMES = Object.keys(SFX);
const ENEMY_SFX = [];   // e01_act, e01_hit, e01_die ... (적 30종 × 행동·맞음·파괴)
for (let i = 1; i <= 30; i++) for (const k of ['act', 'hit', 'die']) ENEMY_SFX.push(`e${String(i).padStart(2, '0')}_${k}`);
const ENEMY_GAIN = { act: 0.6, hit: 0.7, die: 1 };
const samples = {}, sampleData = {}, lastPlay = {};
// 파일은 페이지를 열 때 미리 받아 두고(소리 켜기 전에도), 소리를 켜면 해독함
function fetchSample(name, src) {
  sampleData[name] = fetch(src).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
}
for (const n of SAMPLE_NAMES) fetchSample(n, `assets/sfx/${n}.mp3`);
for (const n of ENEMY_SFX) fetchSample(n, `assets/sfx/en/${n}.mp3`);
function loadSamples() {
  for (const n in sampleData) sampleData[n].then(buf => {
    if (!buf) return;
    // Safari 옛 버전은 콜백 방식만 지원
    actx.decodeAudioData(buf.slice(0), b => { samples[n] = b; }, () => {});
  });
}
function playSample(name, gain = 1) {
  const b = samples[name]; if (!b) return false;
  const t = actx.currentTime;
  if (lastPlay[name] && t - lastPlay[name] < 0.045) return true;   // 같은 소리가 한꺼번에 겹치면 하나만
  lastPlay[name] = t;
  const s = actx.createBufferSource(), g = actx.createGain();
  s.buffer = b; g.gain.value = gain; s.connect(g); g.connect(sampBus); s.start(t);
  return true;
}
function duckMusic() {
  if (audioSet.music && musicBus) { const t = actx.currentTime, gn = musicBus.gain; gn.cancelScheduledValues(t); const mv = MUSIC_VOL * volK('music'); gn.setTargetAtTime(mv * 0.6, t, 0.01); gn.setTargetAtTime(mv, t + 0.12, 0.12); }
}
// 적마다 다른 소리: enemySfx(e, 'act' | 'hit' | 'die', 파일이 없을 때 쓸 공용 소리)
function enemySfx(e, kind, fallback) {
  if (!audioSet.sfx || !actx || actx.state !== 'running') return;
  const key = `${e.info?.kind}_${kind}`;
  if (samples[key]) { playSample(key, ENEMY_GAIN[kind]); if (kind !== 'act') duckMusic(); }
  else if (fallback) sfx(fallback);
}

function sfx(name) {
  if (!audioSet.sfx || !actx || actx.state !== 'running') return;
  try { if (!playSample(name, SAMPLE_GAIN[name] ?? 1)) SFX[name]?.(); } catch (e) { /* 소리 오류는 게임을 멈추지 않음 */ }
  // 효과음이 날 때 배경음악을 아주 잠깐 줄여서 효과음이 또렷하게 들리게 함
  if (audioSet.music && musicBus) { const t = actx.currentTime, gn = musicBus.gain; gn.cancelScheduledValues(t); const mv = MUSIC_VOL * volK('music'); gn.setTargetAtTime(mv * 0.6, t, 0.01); gn.setTargetAtTime(mv, t + 0.12, 0.12); }
}

// ---------- 배경음악 (단순한 음표 악보를 실시간으로 연주) ----------
// 악보: 한 칸 = 8분음표. '.' = 쉼, '-' = 앞 음 이어서. 마디 사이 '|'는 보기용.
const TRACKS = {
  title: { bpm: 96, loop: true, lead: 'pulse', bass: 'triangle', drums: 'soft',
    lead_: 'E5 - - D5 C5 - G4 - | A4 - C5 - E5 - - - | F5 - - E5 D5 - C5 - | B4 - - - G4 - - - | ' +
           'E5 - - D5 C5 - G4 - | A4 - C5 - E5 - G5 - | F5 - E5 - D5 - B4 - | C5 - - - - - . . ',
    bass_: 'C3 . G3 . C3 . G3 . | A2 . E3 . A2 . E3 . | F2 . C3 . F2 . C3 . | G2 . D3 . G2 . B2 . | ' +
           'C3 . G3 . C3 . G3 . | A2 . E3 . A2 . E3 . | F2 . C3 . G2 . D3 . | C3 . G2 . C3 . . . ' },
  stage: { bpm: 132, loop: true, lead: 'pulse', bass: 'triangle', drums: 'beat',
    lead_: 'A4 . C5 E5 D5 C5 B4 C5 | A4 - E4 . A4 B4 C5 . | F4 . A4 C5 B4 A4 G4 A4 | F4 - C5 . A4 . G4 . | ' +
           'G4 . B4 D5 C5 B4 A4 B4 | G4 - D5 . B4 . G4 . | E4 . G4 B4 A4 G4 F#4 G4 | E5 - - . D5 - B4 . | ' +
           'A4 . C5 E5 A5 - G5 E5 | F5 - E5 . D5 . C5 . | D5 . F5 A5 G5 F5 E5 D5 | C5 - B4 . A4 . G4 . | ' +
           'F4 . A4 C5 F5 - E5 C5 | D5 - B4 . G4 . B4 . | E5 . D5 . C5 . B4 . | A4 - - - E4 - G#4 - ',
    bass_: 'A2 . A3 A2 A2 . A3 A2 | A2 . A3 A2 E2 . E3 E2 | F2 . F3 F2 F2 . F3 F2 | F2 . F3 F2 C3 . C3 C2 | ' +
           'G2 . G3 G2 G2 . G3 G2 | G2 . G3 G2 D3 . D3 D2 | E2 . E3 E2 E2 . E3 E2 | E2 . E3 E2 E2 . B2 E2 | ' +
           'A2 . A3 A2 A2 . A3 A2 | F2 . F3 F2 F2 . F3 F2 | D2 . D3 D2 D2 . D3 D2 | E2 . E3 E2 E2 . E3 E2 | ' +
           'F2 . F3 F2 F2 . F3 F2 | G2 . G3 G2 G2 . G3 G2 | E2 . E3 E2 E2 . E3 E2 | A2 . A3 A2 E2 . E2 G#2 ' },
  deep: { bpm: 146, loop: true, lead: 'square', bass: 'sawtooth', drums: 'hard',
    lead_: 'D5 . D5 F5 E5 . D5 C5 | D5 . A4 . . . C5 D5 | Bb4 . Bb4 D5 C5 . Bb4 A4 | G4 . A4 . . . . . | ' +
           'D5 . D5 F5 E5 . D5 C5 | D5 . A5 . G5 . F5 E5 | F5 . E5 . D5 . C#5 . | D5 - - - . . A4 . ',
    bass_: 'D2 D2 D3 D2 D2 D2 D3 D2 | D2 D2 D3 D2 C2 C2 C3 C2 | Bb1 Bb1 Bb2 Bb1 Bb1 Bb1 Bb2 Bb1 | A1 A1 A2 A1 A1 A1 C#2 E2 | ' +
           'D2 D2 D3 D2 D2 D2 D3 D2 | F2 F2 F3 F2 G2 G2 G3 G2 | Bb1 Bb1 Bb2 Bb1 A1 A1 A2 A1 | D2 D2 D3 D2 D2 . A1 . ' },
};
const parse = s => s.replace(/\|/g, ' ').trim().split(/\s+/);
for (const k in TRACKS) { const T = TRACKS[k]; T.L = parse(T.lead_); T.B = parse(T.bass_); T.len = Math.max(T.L.length, T.B.length); }

function holdLen(arr, i) { let n = 1; while (arr[(i + n) % arr.length] === '-' && n < arr.length) n++; return n; }
function playNote(type, freq, t, dur, vol) {
  const o = actx.createOscillator(), g = actx.createGain();
  if (type === 'pulse') o.setPeriodicWave(pulseWave); else o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.setValueAtTime(vol, t + Math.max(0.02, dur - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + 0.02);
}
function drum(kind, t, vol) {
  if (kind === 'kick') {
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.17);
  } else {
    const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    s.buffer = noiseBuf; f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 7000 : 1800;
    const d = kind === 'hat' ? 0.04 : 0.14;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(musicBus); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
}
function tick() {
  if (!seq || !actx) return;
  const T = TRACKS[seq.name], step = 60 / T.bpm / 2;
  while (seq.next < actx.currentTime + 0.15) {
    const i = seq.i % T.len, t = seq.next;
    const ln = T.L[i % T.L.length], bn = T.B[i % T.B.length];
    if (ln && ln !== '.' && ln !== '-') playNote(T.lead, NOTE(ln), t, holdLen(T.L, i % T.L.length) * step * 0.95, T.lead === 'square' ? 0.07 : 0.1);
    if (bn && bn !== '.' && bn !== '-') playNote(T.bass, NOTE(bn), t, holdLen(T.B, i % T.B.length) * step * 0.9, T.bass === 'sawtooth' ? 0.06 : 0.16);
    const b = i % 8;
    if (T.drums === 'soft') { if (b === 0) drum('kick', t, 0.25); if (b % 2) drum('hat', t, 0.05); }
    else {
      if (b === 0 || b === 4 || (T.drums === 'hard' && b === 5)) drum('kick', t, 0.4);
      if (b === 2 || b === 6) drum('snare', t, T.drums === 'hard' ? 0.22 : 0.16);
      drum('hat', t, b % 2 ? 0.05 : 0.08);
    }
    seq.next += step; seq.i++;
  }
}
setInterval(tick, 25);

// FJ가 보내 준 배경음악 파일. 파일이 있는 곡은 파일로, 못 불러오면 위의 합성 칩튠으로 대신 연주
const MUSIC_FILES = { title: 'assets/music/bgm.mp3', stage: 'assets/music/bgm.mp3', deep: 'assets/music/bgm.mp3' };
let bgmEl = null, bgmFailed = false;
function fileMusic(src) {
  if (!bgmEl) {
    bgmEl = new Audio(); bgmEl.loop = true; bgmEl.preload = 'auto';
    bgmEl.addEventListener('error', () => { bgmFailed = true; const t = curTrack; curTrack = null; music(t); });
    try { const g = actx.createGain(); g.gain.value = FILE_GAIN; actx.createMediaElementSource(bgmEl).connect(g); g.connect(musicBus); }
    catch (e) { bgmEl.volume = 0.35; }
  }
  if (!bgmEl.src.endsWith(src)) { bgmEl.src = src; bgmEl.currentTime = 0; }
  if (bgmEl.paused) bgmEl.play().catch(() => {});
}

// 배경음악 바꾸기: music('title' | 'stage' | 'deep' | null)
function music(name) {
  if (curTrack === name && (seq || bgmEl && !bgmEl.paused || !name)) return;
  if (!actx || actx.state !== 'running') { wantTrack = name; curTrack = null; if (actx && !music.resuming) { music.resuming = true; actx.resume().then(() => { music.resuming = false; if (wantTrack) { const t = wantTrack; wantTrack = null; music(t); } }); } return; }
  curTrack = name;
  const file = name && !bgmFailed ? MUSIC_FILES[name] : null;
  if (file) { seq = null; fileMusic(file); return; }
  if (bgmEl && !bgmEl.paused) bgmEl.pause();
  seq = name ? { name, i: 0, next: actx.currentTime + 0.1 } : null;
}
