/* Choné — protótipo fase 0
 * Brincar e aprender para crianças de 3 anos, com cockpit para os pais.
 * Tudo corre no aparelho; os dados ficam em localStorage.
 */
(() => {
  'use strict';

  // ------------------------------------------------------------------
  // Configuração
  // ------------------------------------------------------------------
  const STORAGE_KEY = 'chone-v1';
  const SESSION_LENGTH = 5;          // atividades por sessão guiada
  const WARN_BEFORE_SEC = 120;       // aviso 2 minutos antes do limite

  const SKILLS = {
    num_contar:   { name: 'Contar objetos', room: 'cozinha', levels: ['1 a 3', '1 a 5', '1 a 7'] },
    num_ver:      { name: 'Reconhecer quantidades sem contar', room: 'cozinha', levels: ['1 a 2', '1 a 3', '1 a 5'] },
    num_comparar: { name: 'Mais e menos', room: 'cozinha', levels: ['diferença grande', 'diferença média', 'diferença de 1'] },
    formas:       { name: 'Nomear formas', room: 'atelier', levels: ['2 formas', '3 formas', '4 formas'] },
    cores:        { name: 'Nomear cores', room: 'atelier', levels: ['2 cores', '3 cores', '4 cores'] },
    encaixar:     { name: 'Encaixar formas', room: 'atelier', levels: ['2 buracos', '3 buracos', '4 buracos'] }
  };

  const ROOMS = {
    cozinha: { name: 'Cozinha', emoji: '🍓', skills: ['num_contar', 'num_ver', 'num_comparar'] },
    atelier: { name: 'Atelier', emoji: '🎨', skills: ['formas', 'cores', 'encaixar'] }
  };

  const OFFSCREEN = {
    num_contar: 'Ponham a mesa juntos: «quantos garfos precisamos?» e contem em voz alta.',
    num_ver: 'Mostrem 1, 2 ou 3 dedos depressa e ela diz quantos são sem contar.',
    num_comparar: 'Dividam bolachas ou legos em dois montes e perguntem «qual tem mais?».',
    formas: 'Caça às formas pela casa: o que é redondo? O que é quadrado?',
    cores: 'Procurem 3 coisas vermelhas na sala, depois 3 azuis.',
    encaixar: 'Brinquem com puzzles de encaixe ou com caixas e tampas de tamanhos diferentes.'
  };

  // ------------------------------------------------------------------
  // Estado e armazenamento
  // ------------------------------------------------------------------
  const defaultState = () => ({
    settings: { childName: 'Bárbara', limitMin: 20, latest: '19:30' },
    levels: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, 0])),
    levelLog: [],           // {t, skill, from, to}
    events: [],             // tentativas
    usage: {},              // { 'AAAA-MM-DD': segundos }
    sessions: [],           // { t, room|null, n }
    bonus: {},              // { 'AAAA-MM-DD': minutos extra }
    stickers: 0
  });

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const s = JSON.parse(raw);
      const d = defaultState();
      return { ...d, ...s, settings: { ...d.settings, ...s.settings }, levels: { ...d.levels, ...s.levels } };
    } catch (e) {
      return defaultState();
    }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* sem espaço */ }
  }
  // Pede ao iOS para não apagar os dados
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  const today = (d = new Date()) => {
    const z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  };
  const usedSec = () => state.usage[today()] || 0;
  const limitSec = () => (state.settings.limitMin + (state.bonus[today()] || 0)) * 60;
  function pastBedtime() {
    const [h, m] = state.settings.latest.split(':').map(Number);
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes() >= h * 60 + m && !(state.bonus[today()] > 0);
  }
  const canPlay = () => usedSec() < limitSec() && !pastBedtime();

  // ------------------------------------------------------------------
  // Voz (síntese do próprio aparelho, português de Portugal)
  // ------------------------------------------------------------------
  // No iOS a lista de vozes pode chegar vazia ao início e, numa app no ecrã
  // inicial, sem voz escolhida explicitamente o iPhone usa a voz do sistema
  // (inglês). Por isso escolhemos sempre uma voz portuguesa de forma explícita.
  let voice = null;
  const isPtPT = (v) => /^pt[-_]PT$/i.test(v.lang);
  const isPt = (v) => /^pt/i.test(v.lang);
  function ptVoices() {
    if (!('speechSynthesis' in window)) return [];
    const vs = speechSynthesis.getVoices();
    // pt-PT primeiro, depois outras variantes de português
    return vs.filter(isPtPT).concat(vs.filter((v) => isPt(v) && !isPtPT(v)));
  }
  function pickVoice() {
    const vs = ptVoices();
    const wanted = state.settings.voiceURI;
    voice = vs.find((v) => v.voiceURI === wanted)
      || vs.find((v) => isPtPT(v) && /joana|catarina/i.test(v.name) && /enhanced|premium|melhorad/i.test(v.name))
      || vs.find((v) => isPtPT(v) && /joana|catarina/i.test(v.name))
      || vs.find(isPtPT)
      || vs[0]
      || null;
  }
  if ('speechSynthesis' in window) {
    pickVoice();
    speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', pickVoice);
    speechSynthesis.onvoiceschanged = pickVoice;
    // Algumas versões do iOS não disparam o evento: tentar mais umas vezes
    [250, 1000, 3000].forEach((ms) => setTimeout(() => { if (!voice) pickVoice(); }, ms));
  }
  function say(text, { onend } = {}) {
    const ch = document.querySelector('.chone');
    if (ch) { ch.classList.remove('talk'); void ch.offsetWidth; ch.classList.add('talk'); }
    if (!('speechSynthesis' in window)) { onend && setTimeout(onend, 600); return; }
    if (!voice) pickVoice();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice ? voice.lang : 'pt-PT';
    if (voice) u.voice = voice;
    u.rate = 0.9;
    u.pitch = 1.25;
    if (onend) u.onend = onend;
    speechSynthesis.speak(u);
  }

  // Sons curtos com Web Audio (sem ficheiros)
  let actx = null;
  function tone(freqs, dur = 0.12) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      let t = actx.currentTime;
      freqs.forEach((f) => {
        const o = actx.createOscillator();
        const g = actx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(actx.destination);
        o.start(t);
        o.stop(t + dur + 0.02);
        t += dur * 0.9;
      });
    } catch (e) { /* sem áudio */ }
  }
  const soundGood = () => tone([523, 659, 784, 1047], 0.13);
  const soundTry = () => tone([392, 330], 0.15);
  const soundPop = () => tone([880], 0.06);

  // ------------------------------------------------------------------
  // Utilitários
  // ------------------------------------------------------------------
  const $app = document.getElementById('app');
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (a) => a[rnd(a.length)];
  const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    kids.flat().forEach((c) => c != null && e.append(c.nodeType ? c : document.createTextNode(c)));
    return e;
  };
  const NUM = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];
  const NUMF = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez'];

  // ------------------------------------------------------------------
  // O Choné (desenho provisório)
  // ------------------------------------------------------------------
  function chone(cls = '') {
    const wrap = el('div', { html: `
<svg class="chone ${cls}" viewBox="0 0 200 200" role="img" aria-label="Choné">
  <ellipse cx="100" cy="188" rx="58" ry="8" fill="#000" opacity=".08"/>
  <path d="M52 62 L40 20 L80 46 Z" fill="#ff9f5a"/>
  <path d="M148 62 L160 20 L120 46 Z" fill="#ff9f5a"/>
  <path d="M55 52 L48 30 L70 44 Z" fill="#ffd2b0"/>
  <path d="M145 52 L152 30 L130 44 Z" fill="#ffd2b0"/>
  <ellipse cx="100" cy="110" rx="76" ry="72" fill="#ff9f5a"/>
  <ellipse cx="100" cy="128" rx="50" ry="44" fill="#fff1e3"/>
  <g class="eye-open">
    <ellipse cx="74" cy="96" rx="13" ry="15" fill="#3b2f2a"/>
    <ellipse cx="126" cy="96" rx="13" ry="15" fill="#3b2f2a"/>
    <circle cx="78" cy="91" r="4.5" fill="#fff"/>
    <circle cx="130" cy="91" r="4.5" fill="#fff"/>
  </g>
  <g class="eye-closed" stroke="#3b2f2a" stroke-width="5" stroke-linecap="round" fill="none">
    <path d="M62 98 Q74 108 86 98"/><path d="M114 98 Q126 108 138 98"/>
  </g>
  <ellipse cx="100" cy="114" rx="8" ry="6" fill="#3b2f2a"/>
  <path class="mouth" d="M84 126 Q100 142 116 126" stroke="#3b2f2a" stroke-width="5" fill="none" stroke-linecap="round"/>
  <circle cx="56" cy="122" r="9" fill="#ff7a7a" opacity=".45"/>
  <circle cx="144" cy="122" r="9" fill="#ff7a7a" opacity=".45"/>
</svg>` });
    return wrap.firstElementChild;
  }
  function choneMood(mood) {
    const c = document.querySelector('.chone');
    if (!c) return;
    c.classList.remove('happy', 'sad');
    void c.getBoundingClientRect();
    c.classList.add(mood);
  }

  // ------------------------------------------------------------------
  // Formas e cores
  // ------------------------------------------------------------------
  const SHAPES = {
    circulo:   { name: 'círculo',   art: 'o', svg: '<circle cx="50" cy="50" r="42"/>' },
    quadrado:  { name: 'quadrado',  art: 'o', svg: '<rect x="10" y="10" width="80" height="80" rx="6"/>' },
    triangulo: { name: 'triângulo', art: 'o', svg: '<path d="M50 8 L94 88 L6 88 Z"/>' },
    estrela:   { name: 'estrela',   art: 'a', svg: '<path d="M50 6 L62 38 L96 38 L68 58 L79 92 L50 71 L21 92 L32 58 L4 38 L38 38 Z"/>' },
    coracao:   { name: 'coração',   art: 'o', svg: '<path d="M50 88 C10 60 4 34 22 20 C36 10 48 18 50 30 C52 18 64 10 78 20 C96 34 90 60 50 88 Z"/>' }
  };
  const shapeSvg = (key, fill, cls = '') =>
    `<svg class="shape ${cls}" viewBox="0 0 100 100" aria-label="${SHAPES[key].name}"${fill ? ` fill="${fill}"` : ''}>${SHAPES[key].svg}</svg>`;

  const COLORS = {
    vermelho: { name: 'vermelho', hex: '#e63946' },
    azul:     { name: 'azul',     hex: '#2f7fe0' },
    amarelo:  { name: 'amarelo',  hex: '#ffcc00' },
    verde:    { name: 'verde',    hex: '#3fb34f' },
    laranja:  { name: 'cor de laranja', hex: '#ff8c1a' },
    cor_rosa: { name: 'cor-de-rosa', hex: '#ff6fb5' },
    roxo:     { name: 'roxo',     hex: '#8e5bd9' }
  };
  const balloonSvg = (hex) => `
<svg viewBox="0 0 100 140" width="84" height="118" aria-hidden="true">
  <ellipse cx="50" cy="52" rx="38" ry="46" fill="${hex}"/>
  <ellipse cx="36" cy="34" rx="8" ry="12" fill="#fff" opacity=".35"/>
  <path d="M46 97 L54 97 L50 104 Z" fill="${hex}"/>
  <path d="M50 104 Q42 118 52 138" stroke="#9a8a80" stroke-width="2" fill="none"/>
</svg>`;

  // ------------------------------------------------------------------
  // Atividades
  // Cada atividade recebe (nível, api) e desenha-se no palco.
  // api.correct(), api.wrong(), api.hint(fn) e api.demo(fn) gerem a ajuda.
  // ------------------------------------------------------------------
  const ACTIVITIES = {
    // Cozinha ---------------------------------------------------------
    num_contar(level, api) {
      const max = [3, 5, 7][level];
      const n = 1 + rnd(max);
      const prompt = `Põe ${NUM[n]} ${n === 1 ? 'morango' : 'morangos'} no prato.`;
      const basket = el('div', { class: 'basket' });
      const plate = el('div', { class: 'plate' });
      const total = Math.min(n + 2 + rnd(2), 9);
      const move = (b) => {
        soundPop();
        (b.parentElement === basket ? plate : basket).append(b);
        const k = plate.children.length;
        if (b.parentElement === plate && k <= 10) say(NUM[k]);
      };
      for (let i = 0; i < total; i++) {
        const b = el('button', { class: 'berry', 'aria-label': 'morango' }, '🍓');
        b.addEventListener('click', () => move(b));
        basket.append(b);
      }
      const done = el('button', { class: 'done-btn', 'aria-label': 'Já está' }, '👍');
      done.addEventListener('click', () => {
        if (plate.children.length === n) api.correct();
        else api.wrong();
      });
      api.stage.append(basket, plate, done);
      api.hint(() => {
        const k = plate.children.length;
        if (k < n) [...basket.children].slice(0, n - k).forEach((b) => b.classList.add('hint'));
        else if (k > n) [...plate.children].slice(0, k - n).forEach((b) => b.classList.add('hint'));
        else done.classList.add('hint');
      });
      api.demo(() => {
        while (plate.children.length > n) basket.append(plate.lastElementChild);
        while (plate.children.length < n) plate.append(basket.firstElementChild);
        say(`Olha: ${range(1, n).map((i) => NUM[i]).join(', ')}. ${NUM[n]} morangos!`);
      });
      return prompt;
    },

    num_ver(level, api) {
      const max = [2, 3, 5][level];
      const n = 1 + rnd(max);
      const optsN = level === 0 ? 2 : 3;
      const pool = shuffle(range(1, Math.max(max, optsN)).filter((x) => x !== n)).slice(0, optsN - 1);
      const opts = shuffle([n, ...pool]);
      const animal = pick(['🦆', '🐟', '🐞', '🐥']);
      const names = { '🦆': ['pato', 'patos'], '🐟': ['peixe', 'peixes'], '🐞': ['joaninha', 'joaninhas'], '🐥': ['pintainho', 'pintainhos'] };
      const fem = animal === '🐞';
      const word = names[animal][n === 1 ? 0 : 1];
      const prompt = `Onde ${n === 1 ? 'está' : 'estão'} ${(fem ? NUMF : NUM)[n]} ${word}?`;
      const wrap = el('div', { class: 'choices' });
      opts.forEach((k) => {
        const c = el('button', { class: 'choice', 'aria-label': `${k}` }, el('div', { class: 'group' }, ...Array(k).fill(animal)));
        c.addEventListener('click', () => (k === n ? api.correct(c) : api.wrong(c)));
        c.dataset.ok = k === n ? '1' : '';
        wrap.append(c);
      });
      api.stage.append(wrap);
      api.hint(() => wrap.querySelector('[data-ok="1"]').classList.add('hint'));
      api.demo(() => { wrap.querySelector('[data-ok="1"]').classList.add('right'); say(`Aqui! ${(fem ? NUMF : NUM)[n]} ${word}.`); });
      return prompt;
    },

    num_comparar(level, api) {
      const pairs = [[[1, 4], [1, 5], [2, 6]], [[2, 4], [3, 5], [1, 3]], [[3, 4], [4, 5], [2, 3]]][level];
      const [a, b] = shuffle(pick(pairs));
      const food = pick(['🍪', '🍎', '🧁']);
      const word = { '🍪': 'bolachas', '🍎': 'maçãs', '🧁': 'bolinhos' }[food];
      const prompt = `Qual prato tem mais ${word}?`;
      const wrap = el('div', { class: 'choices' });
      [a, b].forEach((k) => {
        const ok = k === Math.max(a, b);
        const c = el('button', { class: 'choice', 'aria-label': `${k}` }, el('div', { class: 'group' }, ...Array(k).fill(food)));
        c.dataset.ok = ok ? '1' : '';
        c.addEventListener('click', () => (ok ? api.correct(c) : api.wrong(c)));
        wrap.append(c);
      });
      api.stage.append(wrap);
      api.hint(() => wrap.querySelector('[data-ok="1"]').classList.add('hint'));
      api.demo(() => { wrap.querySelector('[data-ok="1"]').classList.add('right'); say(`Este tem mais: ${NUMF[Math.max(a, b)]}!`); });
      return prompt;
    },

    // Atelier ---------------------------------------------------------
    formas(level, api) {
      const keys = shuffle(['circulo', 'quadrado', 'triangulo', 'estrela', 'coracao']).slice(0, level + 2);
      const target = pick(keys);
      const fill = pick(Object.values(COLORS)).hex;
      const prompt = `Toca ${SHAPES[target].art === 'a' ? 'na' : 'no'} ${SHAPES[target].name}.`;
      const wrap = el('div', { class: 'choices' });
      keys.forEach((k) => {
        const c = el('button', { class: 'choice', html: shapeSvg(k, fill) });
        c.dataset.ok = k === target ? '1' : '';
        c.addEventListener('click', () => (k === target ? api.correct(c) : api.wrong(c)));
        wrap.append(c);
      });
      api.stage.append(wrap);
      api.hint(() => wrap.querySelector('[data-ok="1"]').classList.add('hint'));
      api.demo(() => { wrap.querySelector('[data-ok="1"]').classList.add('right'); say(`Este é o ${SHAPES[target].name}.`); });
      return prompt;
    },

    cores(level, api) {
      const base = ['vermelho', 'azul', 'amarelo', 'verde'];
      const extra = ['laranja', 'cor_rosa', 'roxo'];
      const pool = level < 2 ? base.slice(0, 3 + level) : base.concat(extra);
      const keys = shuffle(pool).slice(0, level + 2);
      const target = pick(keys);
      const prompt = `Toca no balão ${COLORS[target].name}.`;
      const wrap = el('div', { class: 'choices' });
      keys.forEach((k) => {
        const c = el('button', { class: 'choice', 'aria-label': `balão ${COLORS[k].name}`, html: balloonSvg(COLORS[k].hex) });
        c.dataset.ok = k === target ? '1' : '';
        c.addEventListener('click', () => (k === target ? api.correct(c) : api.wrong(c)));
        wrap.append(c);
      });
      api.stage.append(wrap);
      api.hint(() => wrap.querySelector('[data-ok="1"]').classList.add('hint'));
      api.demo(() => { wrap.querySelector('[data-ok="1"]').classList.add('right'); say(`Este é o balão ${COLORS[target].name}.`); });
      return prompt;
    },

    encaixar(level, api) {
      const keys = shuffle(['circulo', 'quadrado', 'triangulo', 'estrela', 'coracao']).slice(0, level + 2);
      const target = pick(keys);
      const fill = pick(Object.values(COLORS)).hex;
      const prompt = 'Onde é que esta forma encaixa?';
      const holes = el('div', { class: 'choices' });
      keys.forEach((k) => {
        const c = el('button', { class: 'choice hole', 'aria-label': `buraco ${SHAPES[k].name}`, html: shapeSvg(k, null) });
        c.dataset.ok = k === target ? '1' : '';
        c.addEventListener('click', () => {
          if (k === target) { c.innerHTML = shapeSvg(k, fill); c.classList.remove('hole'); piece.style.visibility = 'hidden'; api.correct(c); }
          else api.wrong(c);
        });
        holes.append(c);
      });
      const piece = el('div', { class: 'piece', html: shapeSvg(target, fill) });
      api.stage.append(holes, piece);
      api.hint(() => holes.querySelector('[data-ok="1"]').classList.add('hint'));
      api.demo(() => {
        const h = holes.querySelector('[data-ok="1"]');
        h.innerHTML = shapeSvg(target, fill); h.classList.remove('hole'); h.classList.add('right');
        piece.style.visibility = 'hidden';
        say(`Encaixa aqui, no ${SHAPES[target].name}.`);
      });
      return prompt;
    }
  };

  // ------------------------------------------------------------------
  // Progresso: níveis adaptativos e estado das competências
  // ------------------------------------------------------------------
  function skillEvents(skill) { return state.events.filter((e) => e.skill === skill); }

  function adaptLevel(skill) {
    const evs = skillEvents(skill).filter((e) => e.level === state.levels[skill]);
    const last5 = evs.slice(-5);
    const okCount = last5.filter((e) => e.ok).length;
    const days = new Set(last5.filter((e) => e.ok).map((e) => e.t.slice(0, 10)));
    const cur = state.levels[skill];
    if (last5.length === 5 && okCount >= 4 && days.size >= 2 && cur < 2) {
      setLevel(skill, cur + 1);
    } else if (evs.length >= 3 && evs.slice(-3).every((e) => !e.ok) && cur > 0) {
      setLevel(skill, cur - 1);
    }
  }
  function setLevel(skill, to) {
    state.levelLog.push({ t: new Date().toISOString(), skill, from: state.levels[skill], to });
    state.levels[skill] = to;
  }

  function skillStatus(skill) {
    const last = skillEvents(skill).slice(-10);
    if (last.length < 3) return { key: 'novo', label: 'Ainda não vista', pct: null, n: last.length };
    const ok = last.filter((e) => e.ok);
    const pct = Math.round((ok.length / last.length) * 100);
    const days = new Set(ok.map((e) => e.t.slice(0, 10))).size;
    if (pct >= 80 && days >= 2) return { key: 'dominada', label: 'Dominada', pct, n: last.length };
    if (pct >= 50) return { key: 'quase', label: 'Quase lá', pct, n: last.length };
    return { key: 'explorar', label: 'A explorar', pct, n: last.length };
  }

  // ------------------------------------------------------------------
  // Contagem de tempo de uso
  // ------------------------------------------------------------------
  let ticking = false;
  let warned = false;
  setInterval(() => {
    if (!ticking || document.hidden) return;
    const d = today();
    state.usage[d] = (state.usage[d] || 0) + 1;
    if (state.usage[d] % 10 === 0) save();
    const left = limitSec() - state.usage[d];
    if (!warned && left <= WARN_BEFORE_SEC && left > 0) {
      warned = true;
      say('Só mais um bocadinho, e depois o Choné vai descansar.');
    }
    if (left <= 0) { ticking = false; save(); showSleep('limit'); }
  }, 1000);

  // ------------------------------------------------------------------
  // Ecrãs da criança
  // ------------------------------------------------------------------
  let session = null;   // { room, queue: [skill], i, startedAt }
  let firstTouch = true;

  function clear() { $app.innerHTML = ''; document.body.classList.remove('in-cockpit'); }

  function showHome() {
    ticking = false;
    clear();
    if (!canPlay()) return showSleep(pastBedtime() ? 'bedtime' : 'limit');
    const name = state.settings.childName;
    const play = el('button', { class: 'big-play', 'aria-label': 'Brincar com o Choné' }, '▶');
    play.addEventListener('click', () => startSession(null));
    const rooms = el('div', { class: 'rooms' },
      ...Object.entries(ROOMS).map(([k, r]) => {
        const b = el('button', { class: 'room' }, el('span', { class: 'emoji' }, r.emoji), r.name);
        b.addEventListener('click', () => startSession(k));
        return b;
      })
    );
    const ch = chone();
    ch.addEventListener('click', () => { choneMood('happy'); say(`Olá, ${name}! Eu sou o Choné. Vamos brincar?`); });
    $app.append(el('section', { class: 'home' },
      ch,
      el('h1', {}, 'Choné'),
      play,
      rooms,
      el('div', { class: 'stickers' }, `⭐ ${state.stickers}`)
    ));
    if (!firstTouch) say(`Vamos brincar, ${name}?`);
  }

  // Primeiro toque: o iOS só deixa falar depois de um toque
  function showWelcome() {
    clear();
    const b = el('button', { class: 'big-play', 'aria-label': 'Começar' }, '👋');
    b.addEventListener('click', () => {
      firstTouch = false;
      tone([660], 0.05);
      say(`Olá, ${state.settings.childName}! Eu sou o Choné.`);
      showHome();
    });
    $app.append(el('section', { class: 'home' }, chone(), el('h1', {}, 'Choné'), b));
  }

  function buildQueue(room) {
    const skills = room ? ROOMS[room].skills : Object.keys(SKILLS);
    // Dá prioridade a competências com menos acertos, sem repetir seguido
    const weight = (s) => { const st = skillStatus(s); return st.key === 'dominada' ? 1 : st.key === 'novo' ? 3 : 2; };
    const q = [];
    let prev = null;
    while (q.length < SESSION_LENGTH) {
      const pool = skills.filter((s) => s !== prev).flatMap((s) => Array(weight(s)).fill(s));
      prev = pick(pool);
      q.push(prev);
    }
    return q;
  }

  function startSession(room) {
    if (!canPlay()) return showSleep('limit');
    session = { room, queue: buildQueue(room), i: 0, startedAt: Date.now() };
    state.sessions.push({ t: new Date().toISOString(), room, n: 0 });
    save();
    runActivity();
  }

  function runActivity() {
    if (!canPlay()) return showSleep('limit');
    if (session.i >= session.queue.length) return showSessionEnd();
    ticking = true;
    clear();
    const skill = session.queue[session.i];
    const level = state.levels[skill];

    const homeBtn = el('button', { class: 'home-btn', 'aria-label': 'Início' }, '🏠');
    homeBtn.addEventListener('click', () => { speechSynthesis && speechSynthesis.cancel(); showHome(); });
    const repeatBtn = el('button', { class: 'repeat-btn', 'aria-label': 'Repetir' }, '🔊');
    const dots = el('div', { class: 'progress-dots' },
      ...session.queue.map((_, i) => el('span', { class: i < session.i ? 'done' : '' })));
    const stage = el('div', { class: 'stage' });
    const ch = chone('small');
    $app.append(el('section', { class: 'activity' }, el('div', { class: 'topbar' }, homeBtn, dots, repeatBtn), ch, stage));

    let tries = 0, helpUsed = 0, finished = false, hintFn = null, demoFn = null;
    const t0 = Date.now();
    const api = {
      stage,
      hint: (fn) => (hintFn = fn),
      demo: (fn) => (demoFn = fn),
      correct(elm) {
        if (finished) return;
        finished = true;
        tries++;
        elm && elm.classList.add('right');
        record(true);
        soundGood();
        choneMood('happy');
        const name = state.settings.childName;
        say(pick(['Boa!', 'Muito bem!', `Isso mesmo, ${name}!`, 'Fantástico!', 'Conseguiste!']));
        setTimeout(next, 1600);
      },
      wrong(elm) {
        if (finished) return;
        tries++;
        soundTry();
        choneMood('sad');
        if (elm) { elm.classList.remove('wrong'); void elm.offsetWidth; elm.classList.add('wrong'); }
        if (tries === 1) {
          say(`Quase! Vamos tentar outra vez. ${prompt}`);
        } else if (tries === 2) {
          helpUsed = 1;
          say('Olha aqui, eu ajudo.');
          hintFn && hintFn();
        } else {
          helpUsed = 2;
          finished = true;
          demoFn && demoFn();
          record(false);
          setTimeout(next, 3200);
        }
      }
    };
    const prompt = ACTIVITIES[skill](level, api);
    repeatBtn.addEventListener('click', () => say(prompt));
    setTimeout(() => say(prompt), 250);

    function record(firstOk) {
      state.events.push({
        t: new Date().toISOString(),
        skill,
        level,
        ok: firstOk && tries === 1,          // acertou à primeira, sem ajuda
        solved: firstOk,                     // resolveu (mesmo com ajuda)
        tries,
        help: helpUsed,
        ms: Date.now() - t0,
        room: session.room
      });
      const s = state.sessions[state.sessions.length - 1];
      if (s) s.n++;
      adaptLevel(skill);
      save();
    }
    function next() { session.i++; runActivity(); }
  }

  function showSessionEnd() {
    ticking = false;
    state.stickers++;
    save();
    clear();
    const sticker = pick(['⭐', '🌈', '🦋', '🌻', '🎈', '🐳', '🍓']);
    const name = state.settings.childName;
    const skill = pick(session.queue);
    const again = el('button', { class: 'pill-btn' }, 'Voltar');
    again.addEventListener('click', showHome);
    $app.append(el('section', { class: 'center-screen' },
      el('div', { class: 'sticker-big' }, sticker),
      el('h2', {}, `Muito bem, ${name}!`),
      el('p', {}, 'Ganhaste um autocolante. Agora vamos brincar lá fora do telemóvel?'),
      chone('small'),
      again
    ));
    const offscreen = {
      cores: 'Agora procura três coisas vermelhas aí em casa!',
      formas: 'Agora procura uma coisa redonda aí em casa!',
      encaixar: 'Agora procura uma caixa com tampa e experimenta fechar!',
      num_contar: 'Agora conta os teus dedos com o pai!',
      num_ver: 'Agora mostra ao pai três dedos!',
      num_comparar: 'Agora pergunta ao pai: quem tem mais brinquedos na mão?'
    }[skill];
    say(`Muito bem, ${name}! Ganhaste um autocolante. ${offscreen}`);
  }

  function showSleep(reason) {
    ticking = false;
    clear();
    const name = state.settings.childName;
    const msg = reason === 'bedtime'
      ? 'Já é tarde. O Choné foi dormir. Até amanhã!'
      : 'O Choné está cansado e foi dormir. Até amanhã!';
    $app.append(el('section', { class: 'center-screen' },
      el('div', { class: 'zzz' }, 'z z z'),
      chone('sleep'),
      el('h2', {}, reason === 'bedtime' ? 'Boa noite!' : 'Até amanhã!'),
      el('p', {}, msg),
      el('p', { class: 'note' }, reason === 'bedtime'
        ? `Pais: a hora limite é ${state.settings.latest}. Para dar mais tempo, mantenham premida a roda dentada no canto durante 3 segundos.`
        : 'Pais: para dar mais tempo, mantenham premida a roda dentada no canto durante 3 segundos.')
    ));
    say(`${msg.replace('Até amanhã!', '')} Até amanhã, ${name}!`);
  }

  // ------------------------------------------------------------------
  // Portão dos pais: manter premido 3 segundos + uma conta
  // ------------------------------------------------------------------
  const parentBtn = document.getElementById('parent-btn');
  let holdTimer = null;
  const startHold = (e) => {
    e.preventDefault();
    parentBtn.classList.add('holding');
    holdTimer = setTimeout(() => { parentBtn.classList.remove('holding'); showGate(); }, 3000);
  };
  const endHold = () => { clearTimeout(holdTimer); parentBtn.classList.remove('holding'); };
  parentBtn.addEventListener('pointerdown', startHold);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => parentBtn.addEventListener(ev, endHold));

  function showGate() {
    ticking = false;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    clear();
    const a = 6 + rnd(4), b = 5 + rnd(4), sum = a + b;
    const opts = shuffle([sum, sum + 2, sum - 3, sum + 5]);
    const g = el('section', { class: 'gate' },
      el('div', {}, 'Área dos pais'),
      el('div', { class: 'q' }, `${a} + ${b} = ?`),
      el('div', { class: 'opts' }, ...opts.map((o) => {
        const btn = el('button', {}, String(o));
        btn.addEventListener('click', () => (o === sum ? showCockpit() : showHome()));
        return btn;
      })),
      (() => { const c = el('button', { class: 'btn' }, 'Cancelar'); c.addEventListener('click', showHome); return c; })()
    );
    document.body.classList.add('in-cockpit');
    $app.append(g);
  }

  // ------------------------------------------------------------------
  // Cockpit dos pais
  // ------------------------------------------------------------------
  function lastDays(n) {
    const out = [];
    for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); out.push(d); }
    return out;
  }
  const DOW = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const fmtMin = (s) => `${Math.round(s / 60)} min`;

  function insights() {
    const out = [];
    const name = state.settings.childName;
    const weekAgo = Date.now() - 7 * 864e5;
    const recentEv = state.events.filter((e) => Date.parse(e.t) >= weekAgo);
    if (recentEv.length < 10) {
      out.push(`Ainda há poucos dados (${recentEv.length} tentativas esta semana). Os insights ficam úteis a partir de umas 3 sessões.`);
    }
    // Subidas de nível
    state.levelLog.filter((l) => Date.parse(l.t) >= weekAgo).forEach((l) => {
      const s = SKILLS[l.skill];
      if (l.to > l.from) out.push(`Subiu de nível em «${s.name}»: agora joga ${s.levels[l.to]}.`);
      else out.push(`Em «${s.name}» a app baixou para ${s.levels[l.to]}, porque estava a custar. É normal, brinquem disto juntos.`);
    });
    // Competências dominadas
    Object.keys(SKILLS).forEach((k) => {
      if (skillStatus(k).key === 'dominada') out.push(`${name} domina «${SKILLS[k].name}» no nível ${SKILLS[k].levels[state.levels[k]]}.`);
    });
    // Preferências por divisão (sessões escolhidas livremente)
    const chosen = state.sessions.filter((s) => s.room && Date.parse(s.t) >= weekAgo);
    if (chosen.length >= 3) {
      const c = chosen.filter((s) => s.room === 'cozinha').length;
      const a = chosen.length - c;
      if (Math.abs(c - a) >= 2) {
        const fav = c > a ? 'Cozinha (números)' : 'Atelier (cores e formas)';
        const other = c > a ? 'formas e cores' : 'contagens';
        out.push(`Quando escolhe sozinha, prefere a ${fav}. Experimentem ${other} fora do ecrã.`);
      }
    }
    // Hora do dia
    const late = recentEv.filter((e) => new Date(e.t).getHours() >= 19);
    const early = recentEv.filter((e) => new Date(e.t).getHours() < 19);
    if (late.length >= 5 && early.length >= 5) {
      const r = (a) => a.filter((e) => e.ok).length / a.length;
      if (r(early) - r(late) >= 0.2) out.push(`Depois das 19h acerta menos (${Math.round(r(late) * 100)}% contra ${Math.round(r(early) * 100)}%). Pode ser cansaço.`);
    }
    // Autonomia
    if (recentEv.length >= 10) {
      const auto = Math.round((recentEv.filter((e) => e.ok).length / recentEv.length) * 100);
      out.push(`Esta semana resolveu ${auto}% das tarefas à primeira, sem ajuda.`);
    }
    return out.slice(0, 5);
  }

  function weakestSkill() {
    const order = { explorar: 0, quase: 1, novo: 2, dominada: 3 };
    return Object.keys(SKILLS).sort((a, b) => order[skillStatus(a).key] - order[skillStatus(b).key])[0];
  }

  function showCockpit() {
    ticking = false;
    clear();
    document.body.classList.add('in-cockpit');
    const days = lastDays(7);
    const vals = days.map((d) => state.usage[today(d)] || 0);
    const limit = state.settings.limitMin * 60;
    const maxV = Math.max(limit * 1.2, ...vals, 60);
    const weekSec = vals.reduce((a, b) => a + b, 0);
    const todaySessions = state.sessions.filter((s) => s.t.slice(0, 10) === today()).length;

    const exit = el('button', { class: 'btn primary' }, 'Sair');
    exit.addEventListener('click', () => { warned = false; showHome(); });

    const bars = el('div', { class: 'bars' },
      el('div', { class: 'limit-line', style: `bottom:${(limit / maxV) * 100}%` }),
      ...days.map((d, i) => el('div', { class: 'bar' },
        el('div', { class: 'val' }, vals[i] ? String(Math.round(vals[i] / 60)) : ''),
        el('div', { class: 'fill' + (vals[i] > limit ? ' over' : ''), style: `height:${(vals[i] / maxV) * 100}%` }),
        el('div', { class: 'day' }, DOW[d.getDay()])
      ))
    );

    const skillsCard = el('div', { class: 'card' }, el('h2', {}, 'Competências'),
      ...Object.entries(ROOMS).flatMap(([, r]) => r.skills.map((k) => {
        const st = skillStatus(k);
        const meta = st.pct == null
          ? `${r.name} · nível ${SKILLS[k].levels[state.levels[k]]} · ${st.n} tentativas`
          : `${r.name} · nível ${SKILLS[k].levels[state.levels[k]]} · ${st.pct}% à primeira nas últimas ${st.n}`;
        return el('div', { class: 'skill' },
          el('div', { class: 'name' }, SKILLS[k].name),
          el('span', { class: `badge ${st.key}` }, st.label),
          el('div', { class: 'meta' }, meta));
      }))
    );

    const ins = insights();
    const weak = weakestSkill();

    // Definições
    const limitSel = el('select', {}, ...[10, 15, 20, 30, 45].map((m) => {
      const o = el('option', { value: m }, `${m} min`); if (m === state.settings.limitMin) o.selected = true; return o;
    }));
    limitSel.addEventListener('change', () => { state.settings.limitMin = Number(limitSel.value); save(); showCockpit(); });
    const latestIn = el('input', { type: 'time', value: state.settings.latest });
    latestIn.addEventListener('change', () => { if (latestIn.value) { state.settings.latest = latestIn.value; save(); } });
    const nameIn = el('input', { type: 'text', value: state.settings.childName, maxlength: 20, style: 'width:9em' });
    nameIn.addEventListener('change', () => { state.settings.childName = nameIn.value.trim() || 'Bárbara'; save(); });

    // Voz
    const vs = ptVoices();
    const voiceCard = el('div', { class: 'card settings' }, el('h2', {}, 'Voz do Choné'));
    if (vs.length) {
      const sel = el('select', { style: 'max-width:60%' }, ...vs.map((v) => {
        const o = el('option', { value: v.voiceURI }, `${v.name} (${v.lang})`);
        if (voice && v.voiceURI === voice.voiceURI) o.selected = true;
        return o;
      }));
      sel.addEventListener('change', () => { state.settings.voiceURI = sel.value; save(); pickVoice(); say('Olá! Eu sou o Choné.'); });
      const test = el('button', { class: 'btn' }, 'Ouvir');
      test.addEventListener('click', () => say(`Olá, ${state.settings.childName}! Eu sou o Choné. Vamos brincar?`));
      voiceCard.append(el('label', {}, 'Voz', sel), el('div', { class: 'row-btns' }, test));
      if (!vs.some(isPtPT)) voiceCard.append(el('p', { class: 'note' }, 'Não encontrei nenhuma voz de Portugal, por isso está a usar português do Brasil. Para instalar: Definições do iPhone > Acessibilidade > Conteúdo falado > Vozes > Português (Portugal) > Joana ou Catarina (de preferência a versão Melhorada). Depois fecha e volta a abrir a app.'));
      else voiceCard.append(el('p', { class: 'note' }, 'Para uma voz mais natural, descarrega a versão Melhorada em Definições do iPhone > Acessibilidade > Conteúdo falado > Vozes > Português (Portugal).'));
    } else {
      voiceCard.append(el('p', {}, 'Este iPhone não tem vozes em português instaladas, por isso o Choné fala em inglês.'),
        el('p', { class: 'note' }, 'Para instalar: Definições do iPhone > Acessibilidade > Conteúdo falado > Vozes > Português (Portugal) > Joana ou Catarina. Depois fecha e volta a abrir a app.'));
    }

    const bonus = el('button', { class: 'btn' }, '+10 min hoje');
    bonus.addEventListener('click', () => { state.bonus[today()] = (state.bonus[today()] || 0) + 10; save(); showCockpit(); });
    const exp = el('button', { class: 'btn' }, 'Exportar dados');
    exp.addEventListener('click', exportData);
    const wipe = el('button', { class: 'btn danger' }, 'Apagar tudo');
    wipe.addEventListener('click', () => confirmModal('Apagar todo o histórico da Bárbara neste aparelho? Não dá para desfazer.', () => {
      const settings = state.settings; state = defaultState(); state.settings = settings; save(); showCockpit();
    }));

    $app.append(el('section', { class: 'cockpit' },
      el('header', {}, el('h1', {}, 'Cockpit'), exit),
      el('div', { class: 'card' },
        el('div', { class: 'kpis' },
          el('div', { class: 'kpi' }, el('div', { class: 'v' }, fmtMin(usedSec())), el('div', { class: 'l' }, `hoje, de ${state.settings.limitMin + (state.bonus[today()] || 0)} min`)),
          el('div', { class: 'kpi' }, el('div', { class: 'v' }, String(todaySessions)), el('div', { class: 'l' }, 'sessões hoje')),
          el('div', { class: 'kpi' }, el('div', { class: 'v' }, fmtMin(weekSec)), el('div', { class: 'l' }, 'últimos 7 dias'))
        )
      ),
      el('div', { class: 'card' }, el('h2', {}, 'Minutos por dia'), bars,
        el('p', { class: 'note' }, `Linha tracejada: limite de ${state.settings.limitMin} min. A OMS recomenda no máximo 1 hora de ecrã por dia aos 3-4 anos, contando tudo.`)),
      el('div', { class: 'card' }, el('h2', {}, 'Insights da semana'), el('ul', { class: 'insights' }, ...ins.map((t) => el('li', {}, t)))),
      el('div', { class: 'card' }, el('h2', {}, 'Para brincar fora do ecrã'), el('p', {}, OFFSCREEN[weak])),
      skillsCard,
      el('div', { class: 'card settings' }, el('h2', {}, 'Definições'),
        el('label', {}, 'Limite diário', limitSel),
        el('label', {}, 'Não jogar depois das', latestIn),
        el('label', {}, 'Nome', nameIn)),
      voiceCard,
      el('div', { class: 'card' }, el('div', { class: 'row-btns' }, bonus, exp, wipe),
        el('p', { class: 'note' }, '«+10 min hoje» também deixa jogar depois da hora limite, só por hoje.'),
        el('p', { class: 'note' }, 'Os dados ficam só neste iPhone. Exporta de vez em quando para não perderes o histórico.')),
      el('p', { class: 'note' }, 'Dica: liga o Acesso Guiado (Definições > Acessibilidade) para ela não sair da app.')
    ));
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const file = new File([blob], `chone-${today()}.json`, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: 'Dados do Choné' }).catch(() => {});
      return;
    }
    const a = el('a', { href: URL.createObjectURL(blob), download: file.name });
    document.body.append(a); a.click(); a.remove();
  }

  function confirmModal(text, onYes) {
    const bg = el('div', { class: 'modal-bg' });
    const no = el('button', { class: 'btn' }, 'Cancelar');
    const yes = el('button', { class: 'btn danger' }, 'Apagar');
    no.addEventListener('click', () => bg.remove());
    yes.addEventListener('click', () => { bg.remove(); onYes(); });
    bg.append(el('div', { class: 'modal' }, el('div', {}, text), el('div', { class: 'row-btns' }, no, yes)));
    document.body.append(bg);
  }

  // ------------------------------------------------------------------
  // Arranque
  // ------------------------------------------------------------------
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  // Para testes automáticos
  window.__chone = { get state() { return state; }, showCockpit, showHome, skillStatus };

  if (canPlay()) showWelcome(); else showSleep(pastBedtime() ? 'bedtime' : 'limit');
})();
