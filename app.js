/* Choné — versão 2
 * Brincar e aprender (3-5 anos), com cockpit para os pais.
 * Tudo corre no aparelho; os dados ficam em localStorage.
 */
(() => {
  'use strict';

  // ------------------------------------------------------------------
  // Configuração
  // ------------------------------------------------------------------
  const STORAGE_KEY = 'chone-v1';
  const DATA_VERSION = 2;
  const SESSION_LENGTH = 6;          // atividades por sessão
  const WARN_BEFORE_SEC = 120;       // aviso 2 minutos antes do limite (se houver)
  const MAX_LEVEL = 4;               // níveis 0..4 (mostrados como 1..5)

  // Competências: 5 níveis cada
  const SKILLS = {
    // Cozinha: números
    num_contar:     { name: 'Contar objetos', room: 'cozinha', levels: ['até 3', 'até 5', 'até 7', 'até 10', '5 a 10'] },
    num_ver:        { name: 'Ver quantidades sem contar', room: 'cozinha', levels: ['até 2', 'até 3', 'até 4', 'até 5', 'até 6 (dados)'] },
    num_comparar:   { name: 'Mais e menos', room: 'cozinha', levels: ['diferença grande', 'diferença média', 'diferença de 1', '«mais» e «menos»', 'até 9, diferença de 1'] },
    num_algarismos: { name: 'Reconhecer algarismos', room: 'cozinha', levels: ['1 a 3', '1 a 5', '1 a 5, 4 opções', '1 a 9', '0 a 10'] },
    num_associar:   { name: 'Quantidade e algarismo', room: 'cozinha', levels: ['1 a 3', '1 a 5', '1 a 6', '1 a 8', '1 a 10'] },
    // Atelier: cores e formas
    formas:         { name: 'Nomear formas', room: 'atelier', levels: ['2 formas', '3 formas', '4 formas', '5 formas', '6 formas, rodadas'] },
    cores:          { name: 'Nomear cores', room: 'atelier', levels: ['2 cores', '3 cores', '4 cores', '5 cores', '6 cores'] },
    cor_forma:      { name: 'Cor e forma juntas', room: 'atelier', levels: ['2 opções', '3 opções', '4 parecidas', '4 muito parecidas', '6 opções'] },
    encaixar:       { name: 'Encaixar formas', room: 'atelier', levels: ['2 buracos', '3 buracos', '4 buracos', '5 buracos', '5 rodados'] },
    sombras:        { name: 'Descobrir a sombra', room: 'atelier', levels: ['2 sombras', '3 sombras', '4 sombras', '4 do mesmo tipo', '5 do mesmo tipo'] },
    // Jardim: lógica
    padroes:        { name: 'Continuar padrões', room: 'jardim', levels: ['AB, 2 opções', 'AB, 3 opções', 'AAB', 'ABC', 'ABB e AABB'] },
    intruso:        { name: 'Qual é diferente', room: 'jardim', levels: ['3 objetos', '4 objetos', '5 objetos', 'grupos parecidos', 'parecidos, 5 objetos'] },
    tamanhos:       { name: 'Grande e pequeno', room: 'jardim', levels: ['o maior', 'maior ou mais pequeno', '3 tamanhos', 'ordenar 3', 'ordenar 4'] },
    memoria:        { name: 'Jogo da memória', room: 'jardim', levels: ['2 pares', '3 pares', '4 pares', '5 pares', '6 pares'] },
    // Biblioteca: linguagem
    vocabulario:    { name: 'Vocabulário', room: 'biblioteca', levels: ['palavras do dia a dia', 'mais palavras', 'animais e coisas', 'palavras difíceis', 'palavras raras'] },
    letras:         { name: 'Letras', room: 'biblioteca', levels: ['vogais, 2 opções', 'vogais, 3 opções', 'letras do nome', 'mais letras', 'primeira letra da palavra'] },
    rimas:          { name: 'Rimas', room: 'biblioteca', levels: ['2 opções', '3 opções', '3 opções, mais rimas', '4 opções', '4 opções difíceis'] },
    historias:      { name: 'Compreender histórias', room: 'biblioteca', levels: ['o fim, 2 opções', 'o fim, 3 opções', 'o meio', 'um pormenor', 'pormenor, 4 opções'] },
    // Quarto: emoções e rotinas
    emocoes:        { name: 'Emoções', room: 'quarto', levels: ['2 caras', '3 caras', '4 caras', 'situações', 'situações, 4 caras'] },
    rotinas:        { name: 'Ordenar acontecimentos', room: 'quarto', levels: ['2 passos', '3 passos', '3 passos variados', '4 passos', '4 passos variados'] },
    // Música: sons e memória auditiva
    sons_animais:   { name: 'Sons dos animais', room: 'musica', levels: ['2 animais', '3 animais', '4 animais', '4 mais difíceis', '5 animais'] },
    melodia:        { name: 'Repetir melodias', room: 'musica', levels: ['2 notas', '3 notas', '3 notas, mais rápido', '4 notas', '5 notas'] }
  };

  const ROOMS = {
    cozinha:    { name: 'Cozinha',    emoji: '🍓', skills: ['num_contar', 'num_ver', 'num_comparar', 'num_algarismos', 'num_associar'] },
    atelier:    { name: 'Atelier',    emoji: '🎨', skills: ['formas', 'cores', 'cor_forma', 'encaixar', 'sombras'] },
    jardim:     { name: 'Jardim',     emoji: '🌳', skills: ['padroes', 'intruso', 'tamanhos', 'memoria'] },
    biblioteca: { name: 'Biblioteca', emoji: '📚', skills: ['vocabulario', 'letras', 'rimas', 'historias'] },
    quarto:     { name: 'Quarto',     emoji: '🧸', skills: ['emocoes', 'rotinas'] },
    musica:     { name: 'Música',     emoji: '🎵', skills: ['sons_animais', 'melodia'] }
  };

  const OFFSCREEN = {
    num_contar: 'Ponham a mesa juntos: «quantos garfos precisamos?» e contem em voz alta.',
    num_ver: 'Mostrem 1 a 5 dedos depressa e ela diz quantos são sem contar.',
    num_comparar: 'Dividam bolachas ou legos em dois montes e perguntem «qual tem mais? e menos?».',
    num_algarismos: 'Procurem números na rua: portas, matrículas, o elevador.',
    num_associar: 'Escrevam um número num papel e ela junta essa quantidade de brinquedos.',
    formas: 'Caça às formas pela casa: o que é redondo? E quadrado? E retangular?',
    cores: 'Procurem 3 coisas vermelhas na sala, depois 3 azuis.',
    cor_forma: 'Com legos ou blocos: «dá-me um bloco quadrado e amarelo».',
    encaixar: 'Puzzles de encaixe, ou caixas e tampas de tamanhos diferentes.',
    sombras: 'À noite, com uma lanterna, façam sombras de mãos e brinquedos na parede.',
    padroes: 'Façam colares ou filas de legos com padrões: vermelho, azul, vermelho, azul…',
    intruso: 'Ponham 3 frutas e 1 brinquedo na mesa e perguntem qual não pertence.',
    tamanhos: 'Ordenem os sapatos da família do mais pequeno para o maior.',
    memoria: 'Joguem ao «o que desapareceu?»: 4 objetos na mesa, tirem 1 às escondidas.',
    vocabulario: 'Ao ler um livro, apontem para coisas novas e digam o nome.',
    letras: 'Procurem a letra B de Bárbara nas embalagens e nos livros.',
    rimas: 'Inventem rimas no carro: gato, pato, rato… e o que mais?',
    historias: 'Ao fim de uma história, perguntem «e o que aconteceu primeiro?».',
    emocoes: 'Ao ver um livro, perguntem «como achas que ele se sente? porquê?».',
    rotinas: 'Façam um cartaz com desenhos da rotina da noite e ela diz o que vem a seguir.',
    sons_animais: 'Imitem animais à vez e o outro adivinha.',
    melodia: 'Batam palmas num ritmo e ela repete; depois troquem.'
  };

  // ------------------------------------------------------------------
  // Estado e armazenamento
  // ------------------------------------------------------------------
  // limitMin 0 = sem limite; latest '' = sem hora limite (por defeito, desligados)
  const defaultSettings = () => ({ childName: 'Bárbara', limitMin: 0, latest: '', voiceURI: '', startLevel: 1 });
  const defaultState = () => ({
    version: DATA_VERSION,
    settings: defaultSettings(),
    levels: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, 1])),
    levelLog: [],
    events: [],
    usage: {},
    sessions: [],
    bonus: {},
    stickers: 0,
    album: []
  });

  let state = load();

  function load() {
    const d = defaultState();
    let s;
    try { s = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { s = null; }
    if (!s) return d;
    const merged = { ...d, ...s, settings: { ...d.settings, ...s.settings }, levels: { ...d.levels, ...s.levels } };
    if (!Array.isArray(merged.album)) merged.album = [];
    if ((s.version || 1) < 2) {
      // Migração da versão 1: estava fácil demais e o pai pediu sem limites por defeito
      for (const k of Object.keys(SKILLS)) {
        merged.levels[k] = k in (s.levels || {}) ? Math.min(MAX_LEVEL, (s.levels[k] || 0) + 1) : 1;
      }
      merged.settings.limitMin = 0;
      merged.settings.latest = '';
      merged.version = DATA_VERSION;
    }
    return merged;
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* sem espaço */ }
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  const today = (d = new Date()) => {
    const z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  };
  const usedSec = () => state.usage[today()] || 0;
  const hasLimit = () => state.settings.limitMin > 0;
  const limitSec = () => (state.settings.limitMin + (state.bonus[today()] || 0)) * 60;
  function pastBedtime() {
    if (!state.settings.latest) return false;
    const [h, m] = state.settings.latest.split(':').map(Number);
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes() >= h * 60 + m && !(state.bonus[today()] > 0);
  }
  const canPlay = () => (!hasLimit() || usedSec() < limitSec()) && !pastBedtime();

  // ------------------------------------------------------------------
  // Voz (síntese do próprio aparelho, português de Portugal)
  // ------------------------------------------------------------------
  let voice = null;
  const isPtPT = (v) => /^pt[-_]PT$/i.test(v.lang);
  const isPt = (v) => /^pt/i.test(v.lang);
  function ptVoices() {
    if (!('speechSynthesis' in window)) return [];
    const vs = speechSynthesis.getVoices();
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
    speechSynthesis.onvoiceschanged = pickVoice;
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
    if (onend) {
      // O evento de fim nem sempre chega no iOS: garantir com um temporizador
      let done = false;
      const fire = () => { if (!done) { done = true; onend(); } };
      u.onend = fire;
      setTimeout(fire, 1200 + text.length * 75);
    }
    speechSynthesis.speak(u);
  }
  const hush = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); };

  // Sons curtos com Web Audio (sem ficheiros)
  let actx = null;
  function tone(freqs, dur = 0.12, type = 'sine') {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      let t = actx.currentTime;
      freqs.forEach((f) => {
        const o = actx.createOscillator();
        const g = actx.createGain();
        o.type = type;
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
  const soundLevel = () => tone([523, 659, 784, 1047, 1319, 1568], 0.11, 'triangle');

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
  const name = () => state.settings.childName;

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
  // Conteúdos
  // ------------------------------------------------------------------
  const SHAPES = {
    circulo:   { name: 'círculo',   g: 'o', svg: '<circle cx="50" cy="50" r="42"/>' },
    quadrado:  { name: 'quadrado',  g: 'o', svg: '<rect x="10" y="10" width="80" height="80" rx="6"/>' },
    triangulo: { name: 'triângulo', g: 'o', svg: '<path d="M50 8 L94 88 L6 88 Z"/>' },
    estrela:   { name: 'estrela',   g: 'a', svg: '<path d="M50 6 L62 38 L96 38 L68 58 L79 92 L50 71 L21 92 L32 58 L4 38 L38 38 Z"/>' },
    coracao:   { name: 'coração',   g: 'o', svg: '<path d="M50 88 C10 60 4 34 22 20 C36 10 48 18 50 30 C52 18 64 10 78 20 C96 34 90 60 50 88 Z"/>' },
    retangulo: { name: 'retângulo', g: 'o', svg: '<rect x="4" y="26" width="92" height="48" rx="5"/>' },
    losango:   { name: 'losango',   g: 'o', svg: '<path d="M50 4 L92 50 L50 96 L8 50 Z"/>' },
    oval:      { name: 'oval',      g: 'a', svg: '<ellipse cx="50" cy="50" rx="44" ry="28"/>' }
  };
  const SHAPE_ORDER = ['circulo', 'quadrado', 'triangulo', 'estrela', 'coracao', 'retangulo', 'losango', 'oval'];
  const shapeSvg = (key, fill, cls = '', rot = 0) =>
    `<svg class="shape ${cls}" viewBox="0 0 100 100" aria-label="${SHAPES[key].name}"${fill ? ` fill="${fill}"` : ''}><g transform="rotate(${rot} 50 50)">${SHAPES[key].svg}</g></svg>`;
  const shapeArt = (k) => (SHAPES[k].g === 'a' ? 'a' : 'o');
  const shapeNa = (k) => (SHAPES[k].g === 'a' ? 'na' : 'no');

  const COLORS = {
    vermelho: { name: 'vermelho', f: 'vermelha', hex: '#e63946' },
    azul:     { name: 'azul',     f: 'azul',     hex: '#2f7fe0' },
    amarelo:  { name: 'amarelo',  f: 'amarela',  hex: '#ffcc00' },
    verde:    { name: 'verde',    f: 'verde',    hex: '#3fb34f' },
    laranja:  { name: 'cor de laranja', f: 'cor de laranja', hex: '#ff8c1a' },
    rosa:     { name: 'cor-de-rosa', f: 'cor-de-rosa', hex: '#ff6fb5' },
    roxo:     { name: 'roxo',     f: 'roxa',     hex: '#8e5bd9' },
    castanho: { name: 'castanho', f: 'castanha', hex: '#8b5a2b' }
  };
  const COLOR_ORDER = ['vermelho', 'azul', 'amarelo', 'verde', 'laranja', 'rosa', 'roxo', 'castanho'];
  const colorWord = (c, shapeKey) => (SHAPES[shapeKey] && SHAPES[shapeKey].g === 'a' ? COLORS[c].f : COLORS[c].name);
  const balloonSvg = (hex) => `
<svg viewBox="0 0 100 140" width="72" height="100" aria-hidden="true">
  <ellipse cx="50" cy="52" rx="38" ry="46" fill="${hex}"/>
  <ellipse cx="36" cy="34" rx="8" ry="12" fill="#fff" opacity=".35"/>
  <path d="M46 97 L54 97 L50 104 Z" fill="${hex}"/>
  <path d="M50 104 Q42 118 52 138" stroke="#9a8a80" stroke-width="2" fill="none"/>
</svg>`;

  // Palavras com imagem: [emoji, nome, género]
  const WORDS = [
    // nível 0
    [['🐶', 'cão', 'o'], ['🐱', 'gato', 'o'], ['⚽', 'bola', 'a'], ['🍎', 'maçã', 'a'], ['🚗', 'carro', 'o'], ['🍌', 'banana', 'a'], ['🐟', 'peixe', 'o'], ['🏠', 'casa', 'a']],
    // nível 1
    [['🐦', 'pássaro', 'o'], ['🌸', 'flor', 'a'], ['☀️', 'sol', 'o'], ['🌙', 'lua', 'a'], ['🚂', 'comboio', 'o'], ['✈️', 'avião', 'o'], ['🐴', 'cavalo', 'o'], ['🐮', 'vaca', 'a'], ['👟', 'sapatilha', 'a'], ['🥛', 'leite', 'o']],
    // nível 2
    [['🐘', 'elefante', 'o'], ['🦒', 'girafa', 'a'], ['🦁', 'leão', 'o'], ['🐒', 'macaco', 'o'], ['🐢', 'tartaruga', 'a'], ['🦋', 'borboleta', 'a'], ['🥕', 'cenoura', 'a'], ['🍇', 'uvas', 'as'], ['🧦', 'meias', 'as'], ['🎈', 'balão', 'o']],
    // nível 3
    [['🪥', 'escova de dentes', 'a'], ['☂️', 'guarda-chuva', 'o'], ['✂️', 'tesoura', 'a'], ['🔑', 'chave', 'a'], ['👓', 'óculos', 'os'], ['⏰', 'despertador', 'o'], ['🚲', 'bicicleta', 'a'], ['🚀', 'foguetão', 'o'], ['🦓', 'zebra', 'a'], ['🐧', 'pinguim', 'o']],
    // nível 4
    [['🐙', 'polvo', 'o'], ['🐌', 'caracol', 'o'], ['🦇', 'morcego', 'o'], ['🦉', 'coruja', 'a'], ['🍍', 'ananás', 'o'], ['🍄', 'cogumelo', 'o'], ['🌋', 'vulcão', 'o'], ['⚓', 'âncora', 'a'], ['🦔', 'ouriço', 'o'], ['🦩', 'flamingo', 'o'], ['🦀', 'caranguejo', 'o'], ['🪐', 'planeta', 'o']]
  ];
  const ondeEsta = (g) => ({ o: 'Onde está o', a: 'Onde está a', os: 'Onde estão os', as: 'Onde estão as' }[g]);

  const CATEGORIES = {
    frutas:    ['🍎', '🍌', '🍐', '🍇', '🍓', '🍊', '🍉', '🍒'],
    legumes:   ['🥕', '🥦', '🌽', '🥒', '🍅', '🥔', '🫑', '🧅'],
    quinta:    ['🐮', '🐷', '🐔', '🐴', '🐑', '🐰', '🦆', '🐐'],
    mar:       ['🐟', '🐙', '🦀', '🐳', '🐬', '🦈', '🐠', '🦑'],
    veiculos:  ['🚗', '🚌', '🚒', '🚓', '🚜', '✈️', '🚂', '🚲'],
    roupa:     ['👕', '👖', '👗', '🧦', '🧢', '👟', '🧤', '🧣'],
    insetos:   ['🐝', '🐞', '🦋', '🐛', '🐜', '🦗'],
    passaros:  ['🐦', '🦜', '🦉', '🐧', '🦆', '🦩'],
    brinquedos:['🧸', '🪀', '🪁', '⚽', '🎈', '🧩', '🪇', '🛝']
  };
  // pares de categorias muito diferentes / parecidas
  const FAR_PAIRS = [['frutas', 'veiculos'], ['quinta', 'roupa'], ['mar', 'brinquedos'], ['roupa', 'frutas'], ['veiculos', 'quinta'], ['brinquedos', 'legumes']];
  const NEAR_PAIRS = [['frutas', 'legumes'], ['quinta', 'mar'], ['insetos', 'passaros'], ['brinquedos', 'roupa'], ['legumes', 'frutas'], ['mar', 'quinta']];

  const RHYMES = [
    [['🐱', 'gato'], ['🐭', 'rato'], ['🦆', 'pato']],
    [['🐶', 'cão'], ['🍞', 'pão'], ['✋', 'mão'], ['🍋', 'limão'], ['🎈', 'balão'], ['✈️', 'avião'], ['🦁', 'leão'], ['🚚', 'camião']],
    [['💍', 'anel'], ['📄', 'papel'], ['🍯', 'mel']],
    [['🌸', 'flor'], ['🥁', 'tambor'], ['🚜', 'trator']],
    [['🕯️', 'vela'], ['🍲', 'panela'], ['🪟', 'janela']],
    [['🐝', 'abelha'], ['🐑', 'ovelha']],
    [['🥕', 'cenoura'], ['✂️', 'tesoura']],
    [['👢', 'bota'], ['💧', 'gota']],
    [['🐸', 'rã'], ['🧶', 'lã'], ['🍎', 'maçã']],
    [['🧀', 'queijo'], ['💋', 'beijo']]
  ];

  const LETTERS = {
    A: 'á', E: 'é', I: 'i', O: 'ó', U: 'u', B: 'bê', C: 'cê', D: 'dê', F: 'éfe', G: 'guê', L: 'éle', M: 'éme',
    N: 'éne', P: 'pê', R: 'érre', S: 'ésse', T: 'tê', V: 'vê'
  };
  const LETTER_WORDS = [
    ['🍌', 'banana', 'B'], ['🐄', 'vaca', 'V'], ['🐱', 'gato', 'G'], ['🐭', 'rato', 'R'], ['🍎', 'maçã', 'M'], ['🐟', 'peixe', 'P'],
    ['🦆', 'pato', 'P'], ['⚽', 'bola', 'B'], ['🌸', 'flor', 'F'], ['🦁', 'leão', 'L'], ['🐘', 'elefante', 'E'], ['🦉', 'ocho', 'O'],
    ['🍇', 'uvas', 'U'], ['🏝️', 'ilha', 'I'], ['🐍', 'serpente', 'S'], ['🐢', 'tartaruga', 'T'], ['🦷', 'dente', 'D'], ['🏠', 'casa', 'C'],
    ['🌙', 'lua', 'L'], ['🐵', 'macaco', 'M'], ['🌳', 'árvore', 'A'], ['🐝', 'abelha', 'A'], ['🥚', 'ovo', 'O'], ['🐻', 'urso', 'U']
  ].filter((w) => w[1] !== 'ocho');

  const FACES = {
    contente:      { e: '😀', n: 'contente' },
    triste:        { e: '😢', n: 'triste' },
    zangado:       { e: '😠', n: 'zangado' },
    medo:          { e: '😨', n: 'com medo' },
    surpreendido:  { e: '😮', n: 'surpreendido' },
    cansado:       { e: '😴', n: 'cansado' }
  };
  const SITUATIONS = [
    ['O Choné ganhou um presente. Como se sente?', 'contente', '🎁'],
    ['O gelado do Choné caiu ao chão. Como se sente?', 'triste', '🍦'],
    ['Um amigo tirou o brinquedo ao Choné. Como se sente?', 'zangado', '🧸'],
    ['Ouviu-se um trovão muito forte. Como se sente o Choné?', 'medo', '⛈️'],
    ['Apareceu um coelho de dentro do chapéu! Como se sente o Choné?', 'surpreendido', '🎩'],
    ['O Choné brincou o dia todo e já é noite. Como se sente?', 'cansado', '🌙'],
    ['A avó veio visitar o Choné. Como se sente?', 'contente', '👵'],
    ['O balão do Choné voou para o céu. Como se sente?', 'triste', '🎈']
  ];

  const ROUTINES = [
    { t: 'a manhã', s: [['🛏️', 'acordar'], ['🪥', 'lavar os dentes'], ['👕', 'vestir'], ['🥣', 'tomar o pequeno-almoço']] },
    { t: 'a noite', s: [['🍝', 'jantar'], ['🛁', 'tomar banho'], ['🪥', 'lavar os dentes'], ['😴', 'dormir']] },
    { t: 'a planta', s: [['🌰', 'semente'], ['💧', 'regar'], ['🌱', 'crescer'], ['🌻', 'flor']] },
    { t: 'o bolo', s: [['🥚', 'partir os ovos'], ['🥄', 'misturar'], ['♨️', 'ir ao forno'], ['🎂', 'comer o bolo']] },
    { t: 'o dia', s: [['🌅', 'nascer do sol'], ['☀️', 'meio-dia'], ['🌇', 'pôr do sol'], ['🌙', 'noite']] },
    { t: 'a chuva', s: [['☁️', 'nuvem'], ['🌧️', 'chuva'], ['🌈', 'arco-íris']] },
    { t: 'o pintainho', s: [['🥚', 'ovo'], ['🐣', 'a sair do ovo'], ['🐥', 'pintainho'], ['🐔', 'galinha']] },
    { t: 'sair à rua', s: [['🧦', 'meias'], ['👟', 'sapatilhas'], ['🧥', 'casaco'], ['🚪', 'sair']] }
  ];

  const ANIMAL_SOUNDS = [
    // fáceis
    [['🐮', 'vaca', 'Muuu'], ['🐱', 'gato', 'Miau'], ['🐶', 'cão', 'Ão, ão'], ['🦆', 'pato', 'Quá, quá'], ['🐑', 'ovelha', 'Méee']],
    // difíceis
    [['🐷', 'porco', 'Oinc, oinc'], ['🐓', 'galo', 'Cocorocó'], ['🐸', 'rã', 'Croac, croac'], ['🦁', 'leão', 'Grrr, roar'], ['🐝', 'abelha', 'Zzzzz'], ['🐍', 'cobra', 'Ssssss'], ['🦉', 'coruja', 'Uuh, uuh'], ['🐴', 'cavalo', 'Hiii, hiii']]
  ];

  const STORIES = [
    {
      pages: [['🚜', 'O Choné foi à quinta do avô.'], ['🐮', 'Viu uma vaca que fazia muuu.'], ['🐔', 'Depois viu uma galinha com três pintainhos.'], ['🥚', 'A galinha deu-lhe um ovo para o lanche.']],
      q: [
        ['O que é que a galinha deu ao Choné?', [['🥚', 1], ['🍎', 0], ['🧸', 0], ['🍪', 0]]],
        ['Que animal fazia muuu?', [['🐮', 1], ['🐔', 0], ['🐶', 0], ['🐷', 0]]],
        ['Quantos pintainhos tinha a galinha?', [['3', 1], ['2', 0], ['5', 0], ['1', 0]]]
      ]
    },
    {
      pages: [['☀️', 'Estava muito sol e o Choné foi à praia.'], ['🪣', 'Levou um balde vermelho e uma pá.'], ['🏰', 'Fez um castelo de areia enorme.'], ['🌊', 'Veio uma onda e… splash! O castelo desapareceu.']],
      q: [
        ['O que levou o castelo?', [['🌊', 1], ['🐶', 0], ['🚗', 0], ['💨', 0]]],
        ['O que fez o Choné na praia?', [['🏰', 1], ['⛄', 0], ['🪁', 0], ['🚲', 0]]],
        ['De que cor era o balde?', [['#e63946', 1], ['#2f7fe0', 0], ['#ffcc00', 0], ['#3fb34f', 0]]]
      ]
    },
    {
      pages: [['🎈', 'Hoje é dia de anos da {nome}!'], ['🎂', 'Há um bolo de chocolate com quatro velas.'], ['🎁', 'O Choné trouxe um presente embrulhado.'], ['📖', 'Era um livro de dinossauros!']],
      q: [
        ['Qual foi o presente do Choné?', [['📖', 1], ['⚽', 0], ['🧸', 0], ['🚗', 0]]],
        ['De que era o bolo?', [['🍫', 1], ['🍓', 0], ['🍋', 0], ['🥕', 0]]],
        ['Quantas velas tinha o bolo?', [['4', 1], ['3', 0], ['5', 0], ['2', 0]]]
      ]
    },
    {
      pages: [['🐱', 'O gatinho Tico perdeu-se no jardim.'], ['🌳', 'Procuraram atrás da árvore. Não estava!'], ['🌷', 'Procuraram nas flores. Também não!'], ['📦', 'Estava a dormir dentro de uma caixa!']],
      q: [
        ['Onde estava o Tico?', [['📦', 1], ['🚗', 0], ['🌳', 0], ['🌷', 0]]],
        ['Onde procuraram primeiro?', [['🌳', 1], ['🌷', 0], ['📦', 0], ['🏠', 0]]],
        ['O que estava o Tico a fazer?', [['😴', 1], ['🍽️', 0], ['⚽', 0], ['🛁', 0]]]
      ]
    },
    {
      pages: [['🌧️', 'Estava a chover muito.'], ['👢', 'A {nome} calçou as botas amarelas.'], ['💦', 'Saltou nas poças: chape, chape!'], ['🌈', 'No fim apareceu um arco-íris.']],
      q: [
        ['O que apareceu no fim?', [['🌈', 1], ['⛄', 0], ['🌙', 0], ['⭐', 0]]],
        ['O que calçou a {nome}?', [['👢', 1], ['🩴', 0], ['👟', 0], ['🧦', 0]]],
        ['De que cor eram as botas?', [['#ffcc00', 1], ['#e63946', 0], ['#2f7fe0', 0], ['#3fb34f', 0]]]
      ]
    },
    {
      pages: [['🍎', 'O Choné tinha fome.'], ['🧺', 'Foi ao mercado com o pai.'], ['🍌', 'Comprou duas bananas e uma melancia.'], ['🍉', 'Em casa, comeram a melancia todos juntos.']],
      q: [
        ['O que comeram em casa?', [['🍉', 1], ['🍕', 0], ['🍌', 0], ['🍪', 0]]],
        ['Com quem foi o Choné ao mercado?', [['👨', 1], ['👵', 0], ['🐶', 0], ['👮', 0]]],
        ['Quantas bananas comprou?', [['2', 1], ['1', 0], ['3', 0], ['4', 0]]]
      ]
    }
  ];

  const BELLS = [
    { c: '#e63946', f: 392 },
    { c: '#2f7fe0', f: 494 },
    { c: '#ffcc00', f: 587 },
    { c: '#3fb34f', f: 698 }
  ];

  const STICKERS = ['⭐', '🌈', '🦋', '🌻', '🎈', '🐳', '🍓', '🦄', '🚀', '🐞', '🌙', '🍦', '🐢', '🎨', '🦊', '🐙', '🌸', '🍩', '🐝', '🦖'];

  // ------------------------------------------------------------------
  // Ajudantes de jogos
  // ------------------------------------------------------------------
  // Escolher a opção certa entre várias
  function choiceGame(api, { items, demo, before = [], cls = '' }) {
    const wrap = el('div', { class: 'choices ' + cls });
    items.forEach((it) => {
      const c = el('button', { class: 'choice ' + (it.cls || ''), 'aria-label': it.label || '' });
      if (typeof it.html === 'string') c.innerHTML = it.html; else c.append(it.html);
      c.dataset.ok = it.ok ? '1' : '';
      c.addEventListener('click', () => (it.ok ? api.correct(c) : api.wrong(c)));
      wrap.append(c);
    });
    before.forEach((n) => api.stage.append(n));
    api.stage.append(wrap);
    const right = () => wrap.querySelector('[data-ok="1"]');
    api.hint(() => right().classList.add('hint'));
    api.demo(() => { right().classList.add('right'); if (demo) say(demo); });
    return wrap;
  }
  const emo = (e, size = '') => `<span class="emo ${size}">${e}</span>`;
  const optHtml = (v) => (v.startsWith('#') ? `<span class="dot" style="background:${v}"></span>`
    : /^\d+$/.test(v) ? `<span class="digit">${v}</span>` : emo(v));

  // Tocar por ordem
  function orderGame(api, { items, demo }) {
    const slots = el('div', { class: 'slots' }, ...items.map((_, i) => el('div', { class: 'slot' }, el('span', { class: 'slot-n' }, String(i + 1)))));
    const pool = el('div', { class: 'choices' });
    let next = 0;
    const btns = items.map((it, idx) => {
      const b = el('button', { class: 'choice', 'aria-label': it.label || '', html: it.html });
      b.dataset.idx = idx;
      b.addEventListener('click', () => {
        if (b.parentElement !== pool) return;
        if (idx === next) {
          soundPop();
          if (it.label) say(it.label);
          slots.children[next].innerHTML = '';
          slots.children[next].append(b);
          b.classList.remove('hint');
          next++;
          if (next === items.length) api.correct(slots);
        } else api.wrong(b);
      });
      return b;
    });
    shuffle(btns).forEach((b) => pool.append(b));
    api.stage.append(slots, pool);
    api.hint(() => { const b = btns[next]; if (b) b.classList.add('hint'); });
    api.demo(() => {
      while (next < items.length) { slots.children[next].innerHTML = ''; slots.children[next].append(btns[next]); next++; }
      if (demo) say(demo);
    });
  }

  // ------------------------------------------------------------------
  // Atividades: cada uma recebe (nível, api) e devolve a frase a dizer
  // ------------------------------------------------------------------
  const ACTIVITIES = {
    // ---------------- Cozinha ----------------
    num_contar(level, api) {
      const [lo, hi] = [[1, 3], [1, 5], [2, 7], [3, 10], [5, 10]][level];
      const n = lo + rnd(hi - lo + 1);
      const fruit = pick([['🍓', 'morango', 'morangos', NUM], ['🍪', 'bolacha', 'bolachas', NUMF], ['🍒', 'cereja', 'cerejas', NUMF]]);
      const prompt = `Põe ${fruit[3][n]} ${n === 1 ? fruit[1] : fruit[2]} no prato.`;
      const basket = el('div', { class: 'basket' });
      const plate = el('div', { class: 'plate' });
      const total = Math.min(n + 2 + rnd(2), 12);
      const move = (b) => {
        soundPop();
        (b.parentElement === basket ? plate : basket).append(b);
        const k = plate.children.length;
        if (b.parentElement === plate && k <= 10) say(fruit[3][k]);
      };
      for (let i = 0; i < total; i++) {
        const b = el('button', { class: 'berry' + (total > 8 ? ' sm' : ''), 'aria-label': fruit[1] }, fruit[0]);
        b.addEventListener('click', () => move(b));
        basket.append(b);
      }
      const done = el('button', { class: 'done-btn', 'aria-label': 'Já está' }, '👍');
      done.addEventListener('click', () => (plate.children.length === n ? api.correct() : api.wrong()));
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
        say(`Olha: ${range(1, n).map((i) => fruit[3][i]).join(', ')}.`);
      });
      return prompt;
    },

    num_ver(level, api) {
      const max = [2, 3, 4, 5, 6][level];
      const n = 1 + rnd(max);
      const optsN = level === 0 ? 2 : 3;
      const pool = shuffle(range(1, Math.max(max, optsN)).filter((x) => x !== n)).slice(0, optsN - 1);
      const opts = shuffle([n, ...pool]);
      if (level === 4) {
        const prompt = `Qual dado tem ${NUM[n]} ${n === 1 ? 'ponto' : 'pontos'}?`;
        choiceGame(api, { items: opts.map((k) => ({ ok: k === n, label: String(k), html: dieSvg(k) })), demo: `Este tem ${NUM[n]}.` });
        return prompt;
      }
      const animal = pick([['🦆', 'pato', 'patos', NUM], ['🐟', 'peixe', 'peixes', NUM], ['🐞', 'joaninha', 'joaninhas', NUMF], ['🐥', 'pintainho', 'pintainhos', NUM]]);
      const word = n === 1 ? animal[1] : animal[2];
      const prompt = `Onde ${n === 1 ? 'está' : 'estão'} ${animal[3][n]} ${word}?`;
      choiceGame(api, {
        items: opts.map((k) => ({ ok: k === n, label: String(k), html: el('div', { class: 'group' }, ...Array(k).fill(animal[0])) })),
        demo: `Aqui! ${animal[3][n]} ${word}.`
      });
      return prompt;
    },

    num_comparar(level, api) {
      const pairs = [[[1, 4], [1, 5], [2, 6]], [[2, 4], [3, 5], [1, 3]], [[3, 4], [4, 5], [2, 3]], [[2, 5], [3, 6], [1, 4]], [[5, 6], [6, 7], [7, 8], [8, 9]]][level];
      const [a, b] = shuffle(pick(pairs));
      const askLess = level >= 3 && Math.random() < 0.5;
      const food = pick([['🍪', 'bolachas', NUMF], ['🍎', 'maçãs', NUMF], ['🧁', 'bolinhos', NUM]]);
      const target = askLess ? Math.min(a, b) : Math.max(a, b);
      const prompt = `Qual prato tem ${askLess ? 'menos' : 'mais'} ${food[1]}?`;
      choiceGame(api, {
        items: [a, b].map((k) => ({ ok: k === target, label: String(k), html: el('div', { class: 'group' + (k > 6 ? ' sm' : '') }, ...Array(k).fill(food[0])) })),
        demo: `Este tem ${askLess ? 'menos' : 'mais'}: ${food[2][target]}.`
      });
      return prompt;
    },

    num_algarismos(level, api) {
      const [lo, hi, nOpts] = [[1, 3, 2], [1, 5, 3], [1, 5, 4], [1, 9, 4], [0, 10, 4]][level];
      const n = lo + rnd(hi - lo + 1);
      const opts = shuffle([n, ...shuffle(range(lo, hi).filter((x) => x !== n)).slice(0, nOpts - 1)]);
      choiceGame(api, { items: opts.map((k) => ({ ok: k === n, label: String(k), html: `<span class="digit">${k}</span>` })), demo: `Este é o ${NUM[n]}.` });
      return `Toca no número ${NUM[n]}.`;
    },

    num_associar(level, api) {
      const hi = [3, 5, 6, 8, 10][level];
      const n = 1 + rnd(hi);
      const nOpts = level === 0 ? 2 : 3;
      const opts = shuffle([n, ...shuffle(range(1, hi).filter((x) => x !== n)).slice(0, nOpts - 1)]);
      const it = pick(['⭐', '🐠', '🍩', '🚗', '🌼']);
      const show = el('div', { class: 'group big-group' + (n > 6 ? ' sm' : '') }, ...Array(n).fill(it));
      choiceGame(api, {
        before: [show],
        items: opts.map((k) => ({ ok: k === n, label: String(k), html: `<span class="digit">${k}</span>` })),
        demo: `São ${NUM[n]}. Este é o ${NUM[n]}.`
      });
      return 'Quantos são? Toca no número certo.';
    },

    // ---------------- Atelier ----------------
    formas(level, api) {
      const count = [2, 3, 4, 5, 6][level];
      const pool = SHAPE_ORDER.slice(0, Math.min(SHAPE_ORDER.length, level < 2 ? 5 : 8));
      const keys = shuffle(pool).slice(0, count);
      const target = pick(keys);
      const fill = pick(Object.values(COLORS)).hex;
      choiceGame(api, {
        items: keys.map((k) => ({ ok: k === target, label: SHAPES[k].name, html: shapeSvg(k, level >= 3 ? pick(Object.values(COLORS)).hex : fill, '', level === 4 ? rnd(4) * 30 : 0) })),
        demo: `Est${shapeArt(target) === 'a' ? 'a' : 'e'} é ${shapeArt(target)} ${SHAPES[target].name}.`
      });
      return `Toca ${shapeNa(target)} ${SHAPES[target].name}.`;
    },

    cores(level, api) {
      const count = [2, 3, 4, 5, 6][level];
      const pool = COLOR_ORDER.slice(0, [4, 4, 5, 7, 8][level]);
      const keys = shuffle(pool).slice(0, count);
      const target = pick(keys);
      choiceGame(api, {
        items: keys.map((k) => ({ ok: k === target, label: `balão ${COLORS[k].name}`, html: balloonSvg(COLORS[k].hex) })),
        demo: `Este é o balão ${COLORS[target].name}.`
      });
      return `Toca no balão ${COLORS[target].name}.`;
    },

    cor_forma(level, api) {
      const count = [2, 3, 4, 4, 6][level];
      const shapes = shuffle(SHAPE_ORDER.slice(0, 5));
      const colors = shuffle(COLOR_ORDER.slice(0, 5));
      const target = { s: shapes[0], c: colors[0] };
      let opts = [target];
      const add = (o) => { if (!opts.some((x) => x.s === o.s && x.c === o.c)) opts.push(o); };
      let guard = 0;
      while (opts.length < count && guard++ < 50) {
        if (level <= 1) add({ s: pick(shapes.slice(1)), c: pick(colors.slice(1)) });             // tudo diferente
        else if (level === 2) add(Math.random() < 0.5 ? { s: target.s, c: pick(colors.slice(1)) } : { s: pick(shapes.slice(1)), c: pick(colors.slice(1)) });
        else add(Math.random() < 0.5 ? { s: target.s, c: pick(colors.slice(1)) } : { s: pick(shapes.slice(1)), c: target.c }); // muito parecidas
      }
      opts = shuffle(opts);
      const desc = `${shapeArt(target.s)} ${SHAPES[target.s].name} ${colorWord(target.c, target.s)}`;
      choiceGame(api, {
        items: opts.map((o) => ({ ok: o === target, label: SHAPES[o.s].name, html: shapeSvg(o.s, COLORS[o.c].hex, count > 4 ? 'sm' : '') })),
        demo: `Est${shapeArt(target.s) === 'a' ? 'a' : 'e'} é ${desc}.`
      });
      return `Toca ${shapeNa(target.s)} ${SHAPES[target.s].name} ${colorWord(target.c, target.s)}.`;
    },

    encaixar(level, api) {
      const count = [2, 3, 4, 5, 5][level];
      const keys = shuffle(SHAPE_ORDER.slice(0, level < 3 ? 5 : 8)).slice(0, count);
      const target = pick(keys);
      const fill = pick(Object.values(COLORS)).hex;
      const rot = level === 4 ? 45 : 0;
      const holes = el('div', { class: 'choices' });
      const piece = el('div', { class: 'piece', html: shapeSvg(target, fill, '', rot) });
      keys.forEach((k) => {
        const c = el('button', { class: 'choice hole', 'aria-label': `buraco ${SHAPES[k].name}`, html: shapeSvg(k, null, count > 4 ? 'sm' : '') });
        c.dataset.ok = k === target ? '1' : '';
        c.addEventListener('click', () => {
          if (k === target) { c.innerHTML = shapeSvg(k, fill, count > 4 ? 'sm' : ''); c.classList.remove('hole'); piece.style.visibility = 'hidden'; api.correct(c); }
          else api.wrong(c);
        });
        holes.append(c);
      });
      api.stage.append(holes, piece);
      api.hint(() => holes.querySelector('[data-ok="1"]').classList.add('hint'));
      api.demo(() => {
        const h = holes.querySelector('[data-ok="1"]');
        h.innerHTML = shapeSvg(target, fill); h.classList.remove('hole'); h.classList.add('right');
        piece.style.visibility = 'hidden';
        say(`Encaixa aqui, ${shapeNa(target)} ${SHAPES[target].name}.`);
      });
      return level === 4 ? 'Esta forma está rodada. Onde é que encaixa?' : 'Onde é que esta forma encaixa?';
    },

    sombras(level, api) {
      const count = [2, 3, 4, 4, 5][level];
      let items;
      if (level >= 3) items = shuffle(CATEGORIES[pick(Object.keys(CATEGORIES))]).slice(0, count);
      else items = shuffle(Object.values(CATEGORIES).map((c) => pick(c))).slice(0, count);
      const target = pick(items);
      choiceGame(api, {
        before: [el('div', { class: 'piece', html: emo(target, 'xl') })],
        items: items.map((e) => ({ ok: e === target, html: emo(e, 'shadow') })),
        demo: 'Esta é a sombra certa.'
      });
      return 'Qual é a sombra?';
    },

    // ---------------- Jardim ----------------
    padroes(level, api) {
      const sets = [['🔴', '🔵', '🟡', '🟢'], ['🍎', '🍌', '🍇', '🍊'], ['🐶', '🐱', '🐰', '🐻'], ['⭐', '🌙', '☀️', '☁️'], ['🚗', '🚌', '🚲', '🚂']];
      const s = shuffle(pick(sets));
      const unit = [['A', 'B'], ['A', 'B'], ['A', 'A', 'B'], ['A', 'B', 'C'], pick([['A', 'B', 'B'], ['A', 'A', 'B', 'B']])][level];
      const map = { A: s[0], B: s[1], C: s[2] };
      const len = unit.length * 2 + 1 + (level >= 3 ? rnd(unit.length) : 0);
      const seq = range(0, len).map((i) => map[unit[i % unit.length]]);
      const answer = seq.pop();
      const nOpts = [2, 3, 3, 3, 4][level];
      const opts = shuffle([answer, ...s.filter((x) => x !== answer).slice(0, nOpts - 1)]);
      const row = el('div', { class: 'seq' }, ...seq.map((x) => el('span', {}, x)), el('span', { class: 'q' }, '?'));
      choiceGame(api, { before: [row], items: opts.map((x) => ({ ok: x === answer, html: emo(x) })), demo: 'A seguir vem este.' });
      return 'O que vem a seguir?';
    },

    intruso(level, api) {
      const n = [3, 4, 5, 4, 5][level];
      const [a, b] = shuffle(pick(level >= 3 ? NEAR_PAIRS : FAR_PAIRS));
      const odd = pick(CATEGORIES[b].filter((x) => !CATEGORIES[a].includes(x)));
      const same = shuffle(CATEGORIES[a].filter((x) => x !== odd)).slice(0, n - 1);
      choiceGame(api, { items: shuffle([...same, odd]).map((x) => ({ ok: x === odd, html: emo(x) })), demo: 'Este não é como os outros.' });
      return 'Qual é que não é como os outros?';
    },

    tamanhos(level, api) {
      const thing = pick(['🐻', '🌳', '🐘', '🎈', '🍎', '🐟', '🚗', '🏠']);
      const sizes = [40, 62, 86, 110];
      if (level <= 2) {
        const n = level < 2 ? 2 : 3;
        const sz = shuffle(level < 2 ? [sizes[0], sizes[3]] : [sizes[0], sizes[2], sizes[3]]).slice(0, n);
        const small = level >= 1 && Math.random() < 0.5;
        const target = small ? Math.min(...sz) : Math.max(...sz);
        choiceGame(api, {
          items: sz.map((v) => ({ ok: v === target, html: `<span class="emo" style="font-size:${v}px">${thing}</span>` })),
          demo: small ? 'Este é o mais pequeno.' : 'Este é o maior.'
        });
        return small ? 'Toca no mais pequeno.' : 'Toca no maior.';
      }
      const n = level === 3 ? 3 : 4;
      const sz = n === 3 ? [sizes[0], sizes[2], sizes[3]] : sizes;
      orderGame(api, { items: sz.map((v) => ({ html: `<span class="emo" style="font-size:${Math.round(v * 0.75)}px">${thing}</span>` })), demo: 'Do mais pequeno para o maior.' });
      return 'Põe por ordem: do mais pequeno para o maior.';
    },

    memoria(level, api) {
      const pairs = [2, 3, 4, 5, 6][level];
      const pics = shuffle(pick(Object.values(CATEGORIES))).slice(0, pairs);
      const cards = shuffle([...pics, ...pics]);
      const grid = el('div', { class: 'memgrid cols' + (cards.length > 8 ? 4 : cards.length > 4 ? 3 : 2) });
      let open = [], matched = 0, misses = 0, lock = false;
      cards.forEach((p) => {
        const c = el('button', { class: 'memcard', 'aria-label': 'carta' }, el('span', { class: 'front' }, p), el('span', { class: 'back' }, '❓'));
        c.addEventListener('click', () => {
          if (lock || c.classList.contains('open') || c.classList.contains('done')) return;
          soundPop();
          c.classList.add('open');
          open.push([c, p]);
          if (open.length === 2) {
            const [[c1, p1], [c2, p2]] = open;
            open = [];
            if (p1 === p2) {
              c1.classList.add('done'); c2.classList.add('done');
              matched++;
              tone([660, 880], 0.09);
              if (matched === pairs) api.finish(misses <= pairs, misses + 1);
            } else {
              misses++;
              lock = true;
              setTimeout(() => { c1.classList.remove('open'); c2.classList.remove('open'); lock = false; }, 900);
            }
          }
        });
        grid.append(c);
      });
      api.stage.append(grid);
      // No jogo da memória a ajuda é mostrar todas as cartas por um instante
      api.hint(() => {});
      api.demo(() => {});
      grid.classList.add('peek');
      setTimeout(() => grid.classList.remove('peek'), 1500 + pairs * 250);
      return 'Encontra os pares iguais.';
    },

    // ---------------- Biblioteca ----------------
    vocabulario(level, api) {
      const nOpts = [2, 3, 4, 4, 5][level];
      const pool = level >= 3 ? WORDS[level].concat(WORDS[level - 1]) : WORDS[level].concat(level ? WORDS[level - 1] : []);
      const target = pick(WORDS[level]);
      const opts = shuffle([target, ...shuffle(pool.filter((w) => w !== target)).slice(0, nOpts - 1)]);
      choiceGame(api, { items: opts.map((w) => ({ ok: w === target, label: w[1], html: emo(w[0]) })), demo: `Olha ${target[2] === 'o' || target[2] === 'os' ? target[2] : target[2]} ${target[1]}!` });
      return `${ondeEsta(target[2])} ${target[1]}?`;
    },

    letras(level, api) {
      if (level === 4) {
        const w = pick(LETTER_WORDS);
        const others = shuffle(Object.keys(LETTERS).filter((l) => l !== w[2])).slice(0, 2);
        choiceGame(api, {
          before: [el('div', { class: 'piece', html: emo(w[0], 'xl') })],
          items: shuffle([w[2], ...others]).map((l) => ({ ok: l === w[2], label: LETTERS[l], html: `<span class="letter">${l}</span>` })),
          demo: `${w[1]} começa com ${LETTERS[w[2]]}.`
        });
        return `${w[1].charAt(0).toUpperCase() + w[1].slice(1)}. Com que letra começa ${w[1]}?`;
      }
      const nameLetters = [...new Set(name().toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '').split(''))].filter((l) => LETTERS[l]);
      const pool = level <= 1 ? ['A', 'E', 'I', 'O', 'U']
        : level === 2 ? [...new Set([...nameLetters, 'A', 'E', 'O'])]
        : Object.keys(LETTERS);
      const nOpts = [2, 3, 3, 4][level];
      const target = level === 2 && nameLetters.length ? pick(nameLetters) : pick(pool);
      const opts = shuffle([target, ...shuffle(pool.filter((l) => l !== target)).slice(0, nOpts - 1)]);
      choiceGame(api, { items: opts.map((l) => ({ ok: l === target, label: LETTERS[l], html: `<span class="letter">${l}</span>` })), demo: `Esta é a letra ${LETTERS[target]}.` });
      const extra = target === name().toUpperCase().normalize('NFD').charAt(0) ? `, de ${name()}` : '';
      return `Toca na letra ${LETTERS[target]}${extra}.`;
    },

    rimas(level, api) {
      const nOpts = [2, 3, 3, 4, 4][level];
      const groups = level <= 1 ? RHYMES.slice(0, 4) : RHYMES;
      const g = pick(groups.filter((x) => x.length >= 2));
      const [base, answer] = shuffle(g);
      const wrong = shuffle(RHYMES.filter((x) => x !== g).flat()).slice(0, nOpts - 1);
      const opts = shuffle([answer, ...wrong]);
      choiceGame(api, {
        before: [el('div', { class: 'piece', html: emo(base[0], 'xl') })],
        items: opts.map((w) => ({ ok: w === answer, label: w[1], html: emo(w[0]) })),
        demo: `${base[1]}, ${answer[1]}. Rima!`
      });
      return `${base[1]}. O que rima com ${base[1]}? ${opts.map((w) => w[1]).join(', ou ')}?`;
    },

    historias(level, api) {
      const st = pick(STORIES);
      const qi = level <= 1 ? 0 : level === 2 ? 1 : 2;
      const nOpts = [2, 3, 3, 3, 4][level];
      const fill = (t) => t.replace(/\{nome\}/g, name());
      const [qText, qOpts] = st.q[qi];
      let page = 0;
      const scene = el('div', { class: 'scene' });
      const caption = el('p', { class: 'caption' });
      const nextBtn = el('button', { class: 'done-btn', 'aria-label': 'Continuar' }, '➡️');
      const showPage = () => {
        const [e, t] = st.pages[page];
        scene.innerHTML = emo(e, 'xl');
        caption.textContent = fill(t);
        say(fill(t));
      };
      nextBtn.addEventListener('click', () => {
        page++;
        if (page < st.pages.length) return showPage();
        scene.remove(); caption.remove(); nextBtn.remove();
        const opts = shuffle(qOpts.slice(0, nOpts));
        choiceGame(api, { items: opts.map(([v, ok]) => ({ ok: !!ok, html: optHtml(v) })), demo: 'Era este!' });
        api.setPrompt(fill(qText));
        say(fill(qText));
      });
      api.stage.append(scene, caption, nextBtn);
      api.hint(() => {});
      api.demo(() => {});
      setTimeout(showPage, 50);
      api.silentStart();
      return 'Vamos ouvir uma história.';
    },

    // ---------------- Quarto ----------------
    emocoes(level, api) {
      if (level >= 3) {
        const [text, key, pic] = pick(SITUATIONS);
        const n = level === 3 ? 3 : 4;
        const keys = shuffle([key, ...shuffle(Object.keys(FACES).filter((k) => k !== key)).slice(0, n - 1)]);
        choiceGame(api, {
          before: [el('div', { class: 'piece', html: emo(pic, 'xl') })],
          items: keys.map((k) => ({ ok: k === key, label: FACES[k].n, html: emo(FACES[k].e) })),
          demo: `Sente-se ${FACES[key].n}.`
        });
        return text;
      }
      const n = level + 2;
      const keys = shuffle(Object.keys(FACES)).slice(0, n);
      const target = pick(keys);
      choiceGame(api, { items: keys.map((k) => ({ ok: k === target, label: FACES[k].n, html: emo(FACES[k].e) })), demo: `Esta cara está ${FACES[target].n}.` });
      return `Toca na cara ${FACES[target].n === 'com medo' ? 'com medo' : FACES[target].n}.`;
    },

    rotinas(level, api) {
      const n = [2, 3, 3, 4, 4][level];
      const pool = level === 0 || level === 1 || level === 3 ? ROUTINES.slice(0, 4) : ROUTINES;
      const r = pick(pool.filter((x) => x.s.length >= n));
      let steps = r.s;
      if (n === 2) steps = [r.s[0], r.s[r.s.length - 1]];
      else if (n === 3 && r.s.length > 3) steps = [r.s[0], r.s[1], r.s[3]];
      orderGame(api, { items: steps.map(([e, t]) => ({ html: emo(e), label: t })), demo: steps.map((s) => s[1]).join(', depois ') + '.' });
      return 'O que acontece primeiro? Põe por ordem.';
    },

    // ---------------- Música ----------------
    sons_animais(level, api) {
      const n = [2, 3, 4, 4, 5][level];
      const pool = level <= 2 ? ANIMAL_SOUNDS[0] : level === 3 ? ANIMAL_SOUNDS[1] : ANIMAL_SOUNDS[0].concat(ANIMAL_SOUNDS[1]);
      const opts = shuffle(pool).slice(0, n);
      const target = pick(opts);
      choiceGame(api, { items: opts.map((a) => ({ ok: a === target, label: a[1], html: emo(a[0]) })), demo: `${target[2]}! É ${/a$/.test(target[1]) || target[1] === 'rã' ? 'a' : 'o'} ${target[1]}.` });
      return `${target[2]}! Quem faz ${target[2].toLowerCase()}?`;
    },

    melodia(level, api) {
      const len = [2, 3, 3, 4, 5][level];
      const speed = level >= 2 ? 450 : 650;
      const seq = range(1, len).map(() => rnd(4));
      const bells = el('div', { class: 'bells' });
      let pos = 0, playing = false;
      const btns = BELLS.map((b, i) => {
        const x = el('button', { class: 'bell', style: `background:${b.c}`, 'aria-label': `sino ${i + 1}` });
        x.addEventListener('click', () => {
          if (playing) return;
          flash(i);
          if (i === seq[pos]) {
            pos++;
            if (pos === seq.length) setTimeout(() => api.correct(), 300);
          } else {
            pos = 0;
            api.wrong(x);
            setTimeout(play, 1800);
          }
        });
        bells.append(x);
        return x;
      });
      function flash(i) {
        tone([BELLS[i].f], 0.3, 'triangle');
        btns[i].classList.add('lit');
        setTimeout(() => btns[i].classList.remove('lit'), 280);
      }
      function play(mark) {
        playing = true;
        seq.forEach((i, k) => setTimeout(() => { flash(i); if (mark) btns[i].classList.add('hint'); }, 500 + k * speed));
        setTimeout(() => { playing = false; btns.forEach((b) => b.classList.remove('hint')); }, 600 + seq.length * speed);
      }
      const again = el('button', { class: 'repeat-small' }, '🔁 Ouvir outra vez');
      again.addEventListener('click', () => { pos = 0; play(); });
      api.stage.append(bells, again);
      api.hint(() => setTimeout(() => play(true), 1200));
      api.demo(() => play(true));
      api.afterPrompt(() => play());
      return 'Ouve os sinos e repete!';
    }
  };

  function dieSvg(n) {
    const P = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]],
      5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
    return `<svg viewBox="0 0 100 100" width="86" height="86"><rect x="4" y="4" width="92" height="92" rx="18" fill="#fff" stroke="#e5d3bf" stroke-width="4"/>${P[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#3b2f2a"/>`).join('')}</svg>`;
  }

  // ------------------------------------------------------------------
  // Progresso: níveis adaptativos e estado das competências
  // ------------------------------------------------------------------
  const skillEvents = (skill) => state.events.filter((e) => e.skill === skill);

  // Sobe depois de 3 acertos seguidos à primeira; desce depois de 3 seguidos com ajuda
  function adaptLevel(skill) {
    const cur = state.levels[skill];
    const evs = skillEvents(skill).filter((e) => e.level === cur && (!e.since || e.since === levelSince(skill)));
    const sinceT = levelSince(skill);
    const recent = evs.filter((e) => !sinceT || e.t > sinceT).slice(-3);
    if (recent.length === 3 && recent.every((e) => e.ok) && cur < MAX_LEVEL) { setLevel(skill, cur + 1); return 'up'; }
    if (recent.length === 3 && recent.every((e) => !e.ok) && cur > 0) { setLevel(skill, cur - 1); return 'down'; }
    return null;
  }
  function levelSince(skill) {
    for (let i = state.levelLog.length - 1; i >= 0; i--) if (state.levelLog[i].skill === skill) return state.levelLog[i].t;
    return null;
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
    if (pct >= 80 && days >= 2 && state.levels[skill] === MAX_LEVEL) return { key: 'dominada', label: 'Dominada', pct, n: last.length };
    if (pct >= 70) return { key: 'quase', label: 'A evoluir bem', pct, n: last.length };
    if (pct >= 40) return { key: 'quase', label: 'Quase lá', pct, n: last.length };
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
    if (!hasLimit()) return;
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
  let session = null;
  let firstTouch = true;

  function clear() { $app.innerHTML = ''; document.body.classList.remove('in-cockpit'); }
  const backBtn = (fn = showHome) => { const b = el('button', { class: 'home-btn', 'aria-label': 'Início' }, '🏠'); b.addEventListener('click', () => { hush(); fn(); }); return b; };

  function showHome() {
    ticking = false;
    clear();
    if (!canPlay()) return showSleep(pastBedtime() ? 'bedtime' : 'limit');
    const play = el('button', { class: 'big-play', 'aria-label': 'Brincar com o Choné' }, '▶');
    play.addEventListener('click', () => startSession(null));
    const rooms = el('div', { class: 'rooms' },
      ...Object.entries(ROOMS).map(([k, r]) => {
        const b = el('button', { class: 'room' }, el('span', { class: 'emoji' }, r.emoji), r.name);
        b.addEventListener('click', () => { say(r.name); startSession(k); });
        return b;
      })
    );
    const free = el('div', { class: 'free' },
      (() => { const b = el('button', { class: 'room small' }, el('span', { class: 'emoji' }, '🎹'), 'Xilofone'); b.addEventListener('click', showXylophone); return b; })(),
      (() => { const b = el('button', { class: 'room small' }, el('span', { class: 'emoji' }, '🖍️'), 'Desenhar'); b.addEventListener('click', showDrawing); return b; })(),
      (() => { const b = el('button', { class: 'room small' }, el('span', { class: 'emoji' }, '⭐'), `Álbum (${state.album.length})`); b.addEventListener('click', showAlbum); return b; })()
    );
    const ch = chone('mid');
    ch.addEventListener('click', () => { choneMood('happy'); say(`Olá, ${name()}! Eu sou o Choné. Vamos brincar?`); });
    $app.append(el('section', { class: 'home' }, el('div', { class: 'hero' }, ch, play), rooms, free));
    if (!firstTouch) say(`Vamos brincar, ${name()}?`);
  }

  // Primeiro toque: o iOS só deixa falar depois de um toque
  function showWelcome() {
    clear();
    const b = el('button', { class: 'big-play', 'aria-label': 'Começar' }, '👋');
    b.addEventListener('click', () => {
      firstTouch = false;
      tone([660], 0.05);
      say(`Olá, ${name()}! Eu sou o Choné.`);
      showHome();
    });
    $app.append(el('section', { class: 'home center' }, chone(), el('h1', {}, 'Choné'), b));
  }

  function buildQueue(room) {
    const skills = room ? ROOMS[room].skills : Object.keys(SKILLS);
    const weight = (s) => { const st = skillStatus(s); return st.key === 'dominada' ? 1 : st.key === 'novo' ? 4 : 2; };
    const q = [];
    let prev = null;
    while (q.length < SESSION_LENGTH) {
      const pool = skills.filter((s) => s !== prev || skills.length === 1).flatMap((s) => Array(weight(s)).fill(s));
      prev = pick(pool);
      q.push(prev);
    }
    return q;
  }

  function startSession(room) {
    if (!canPlay()) return showSleep('limit');
    session = { room, queue: buildQueue(room), i: 0, startedAt: Date.now(), levelUps: [] };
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

    const repeatBtn = el('button', { class: 'repeat-btn', 'aria-label': 'Repetir' }, '🔊');
    const dots = el('div', { class: 'progress-dots' }, ...session.queue.map((_, i) => el('span', { class: i < session.i ? 'done' : '' })));
    const stars = el('div', { class: 'level-stars', 'aria-label': `nível ${level + 1}` }, '★'.repeat(level + 1) + '☆'.repeat(MAX_LEVEL - level));
    const stage = el('div', { class: 'stage' });
    $app.append(el('section', { class: 'activity' },
      el('div', { class: 'topbar' }, backBtn(), dots, repeatBtn),
      el('div', { class: 'act-head' }, chone('small'), stars),
      stage));

    let tries = 0, helpUsed = 0, finished = false, hintFn = null, demoFn = null, after = null, silent = false;
    const t0 = Date.now();
    let prompt = '';
    const api = {
      stage,
      hint: (fn) => (hintFn = fn),
      demo: (fn) => (demoFn = fn),
      afterPrompt: (fn) => (after = fn),
      setPrompt: (p) => (prompt = p),
      silentStart: () => (silent = true),
      correct(elm) {
        if (finished) return;
        finished = true;
        tries++;
        elm && elm.classList.add('right');
        const change = record(true);
        soundGood();
        choneMood('happy');
        say(pick(['Boa!', 'Muito bem!', `Isso mesmo, ${name()}!`, 'Fantástico!', 'Conseguiste!', 'Uau!']));
        setTimeout(() => (change === 'up' ? showLevelUp(skill, next) : next()), 1600);
      },
      wrong(elm) {
        if (finished) return;
        tries++;
        soundTry();
        choneMood('sad');
        if (elm) { elm.classList.remove('wrong'); void elm.offsetWidth; elm.classList.add('wrong'); }
        if (tries === 1) {
          say(`Quase! Tenta outra vez. ${prompt}`);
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
      },
      // Para jogos com regras próprias (ex.: memória)
      finish(ok, n) {
        if (finished) return;
        finished = true;
        tries = n;
        const change = record(true, ok);
        soundGood();
        choneMood('happy');
        say(ok ? `Muito bem, ${name()}! Encontraste todos!` : 'Encontraste todos! Boa!');
        setTimeout(() => (change === 'up' ? showLevelUp(skill, next) : next()), 1800);
      }
    };
    prompt = ACTIVITIES[skill](level, api);
    repeatBtn.addEventListener('click', () => { say(prompt); after && after(); });
    if (!silent) setTimeout(() => say(prompt, { onend: after || undefined }), 250);

    function record(solved, okOverride) {
      state.events.push({
        t: new Date().toISOString(),
        skill,
        level,
        ok: okOverride !== undefined ? okOverride : solved && tries === 1,
        solved,
        tries,
        help: helpUsed,
        ms: Date.now() - t0,
        room: session.room
      });
      const s = state.sessions[state.sessions.length - 1];
      if (s) s.n++;
      const change = adaptLevel(skill);
      if (change === 'up') session.levelUps.push(skill);
      save();
      return change;
    }
    function next() { session.i++; runActivity(); }
  }

  function showLevelUp(skill, then) {
    clear();
    soundLevel();
    const lv = state.levels[skill];
    $app.append(el('section', { class: 'center-screen' },
      el('div', { class: 'level-stars big' }, '★'.repeat(lv + 1) + '☆'.repeat(MAX_LEVEL - lv)),
      chone('happy'),
      el('h2', {}, 'Subiste de nível!'),
      el('p', {}, `${SKILLS[skill].name}: agora é mais difícil.`)
    ));
    say(`Uau, ${name()}! Estás a ficar tão crescida! Agora vai ser mais difícil.`);
    setTimeout(then, 3000);
  }

  function showSessionEnd() {
    ticking = false;
    const sticker = pick(STICKERS);
    state.stickers++;
    state.album.push(sticker);
    save();
    clear();
    const again = el('button', { class: 'pill-btn' }, 'Jogar mais');
    again.addEventListener('click', () => startSession(session.room));
    const home = el('button', { class: 'pill-btn alt' }, 'Início');
    home.addEventListener('click', showHome);
    const skill = pick(session.queue);
    $app.append(el('section', { class: 'center-screen' },
      el('div', { class: 'sticker-big' }, sticker),
      el('h2', {}, `Muito bem, ${name()}!`),
      el('p', {}, `Ganhaste um autocolante para o álbum. Já tens ${state.album.length}!`),
      chone('small'),
      el('div', { class: 'row-btns center' }, again, home)
    ));
    const offscreen = {
      cores: 'Procura três coisas vermelhas aí em casa!', formas: 'Procura uma coisa redonda aí em casa!',
      num_contar: 'Conta os teus dedos com o pai!', letras: `Procura a letra ${LETTERS[name().toUpperCase().normalize('NFD').charAt(0)] || 'bê'} num livro!`,
      emocoes: 'Faz uma cara contente ao pai!', sons_animais: 'Imita um animal e o pai adivinha!'
    }[skill];
    say(`Muito bem, ${name()}! Ganhaste um autocolante.${offscreen ? ' ' + offscreen : ''}`);
  }

  function showAlbum() {
    clear();
    const grid = el('div', { class: 'album' },
      ...(state.album.length ? state.album.map((s) => el('span', {}, s)) : [el('p', { class: 'note' }, 'Ainda não há autocolantes. Joga para ganhar!')]));
    $app.append(el('section', { class: 'activity' }, el('div', { class: 'topbar' }, backBtn(), el('h2', { class: 'title' }, 'Álbum'), el('span')), grid));
    say(state.album.length ? `Tens ${state.album.length} autocolantes!` : 'Ainda não tens autocolantes. Vamos jogar?');
  }

  // Brincadeira livre: xilofone
  function showXylophone() {
    clear();
    ticking = true;
    const notes = [262, 294, 330, 349, 392, 440, 494, 523];
    const cols = ['#e63946', '#ff8c1a', '#ffcc00', '#3fb34f', '#2fb5c8', '#2f7fe0', '#8e5bd9', '#ff6fb5'];
    const x = el('div', { class: 'xylo' }, ...notes.map((f, i) => {
      const b = el('button', { class: 'xbar', style: `background:${cols[i]};width:${100 - i * 6}%`, 'aria-label': `nota ${i + 1}` });
      b.addEventListener('pointerdown', () => { tone([f], 0.5, 'triangle'); b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), 200); });
      return b;
    }));
    $app.append(el('section', { class: 'activity' }, el('div', { class: 'topbar' }, backBtn(), el('h2', { class: 'title' }, 'Xilofone'), el('span')), x));
    say('Toca música!');
  }

  // Brincadeira livre: desenhar
  function showDrawing() {
    clear();
    ticking = true;
    const canvas = el('canvas', { class: 'draw' });
    let color = '#e63946';
    const pal = el('div', { class: 'palette' }, ...['#e63946', '#ff8c1a', '#ffcc00', '#3fb34f', '#2f7fe0', '#8e5bd9', '#3b2f2a'].map((c) => {
      const b = el('button', { class: 'swatch' + (c === color ? ' on' : ''), style: `background:${c}`, 'aria-label': 'cor' });
      b.addEventListener('click', () => { color = c; pal.querySelectorAll('.swatch').forEach((s) => s.classList.remove('on')); b.classList.add('on'); });
      return b;
    }), (() => { const b = el('button', { class: 'swatch clear', 'aria-label': 'Limpar' }, '🧽'); b.addEventListener('click', () => ctx.clearRect(0, 0, canvas.width, canvas.height)); return b; })());
    $app.append(el('section', { class: 'activity' }, el('div', { class: 'topbar' }, backBtn(), el('h2', { class: 'title' }, 'Desenhar'), el('span')), canvas, pal));
    const dpr = window.devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    canvas.width = r.width * dpr; canvas.height = r.height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 12;
    let last = null;
    const pos = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    canvas.addEventListener('pointerdown', (e) => { last = pos(e); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (!last) return;
      const p = pos(e);
      ctx.strokeStyle = color; ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke();
      last = p;
    });
    ['pointerup', 'pointercancel'].forEach((ev) => canvas.addEventListener(ev, () => (last = null)));
    say('Faz um desenho bonito!');
  }

  function showSleep(reason) {
    ticking = false;
    clear();
    const msg = reason === 'bedtime' ? 'Já é tarde. O Choné foi dormir. Até amanhã!' : 'O Choné está cansado e foi dormir. Até amanhã!';
    $app.append(el('section', { class: 'center-screen' },
      el('div', { class: 'zzz' }, 'z z z'),
      chone('sleep'),
      el('h2', {}, reason === 'bedtime' ? 'Boa noite!' : 'Até amanhã!'),
      el('p', {}, msg),
      el('p', { class: 'note' }, reason === 'bedtime'
        ? `Pais: a hora limite é ${state.settings.latest}. Para dar mais tempo, mantenham premida a roda dentada no canto durante 3 segundos.`
        : 'Pais: para dar mais tempo, mantenham premida a roda dentada no canto durante 3 segundos.')
    ));
    say(`${msg.replace('Até amanhã!', '')} Até amanhã, ${name()}!`);
  }

  // ------------------------------------------------------------------
  // Portão dos pais: manter premido 3 segundos + uma conta
  // ------------------------------------------------------------------
  const parentBtn = document.getElementById('parent-btn');
  let holdTimer = null;
  parentBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    parentBtn.classList.add('holding');
    holdTimer = setTimeout(() => { parentBtn.classList.remove('holding'); showGate(); }, 3000);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => parentBtn.addEventListener(ev, () => { clearTimeout(holdTimer); parentBtn.classList.remove('holding'); }));

  function showGate() {
    ticking = false;
    hush();
    clear();
    const a = 6 + rnd(4), b = 5 + rnd(4), sum = a + b;
    const opts = shuffle([sum, sum + 2, sum - 3, sum + 5]);
    const cancel = el('button', { class: 'btn' }, 'Cancelar');
    cancel.addEventListener('click', showHome);
    document.body.classList.add('in-cockpit');
    $app.append(el('section', { class: 'gate' },
      el('div', {}, 'Área dos pais'),
      el('div', { class: 'q' }, `${a} + ${b} = ?`),
      el('div', { class: 'opts' }, ...opts.map((o) => { const btn = el('button', {}, String(o)); btn.addEventListener('click', () => (o === sum ? showCockpit() : showHome())); return btn; })),
      cancel));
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
    const weekAgo = Date.now() - 7 * 864e5;
    const recentEv = state.events.filter((e) => Date.parse(e.t) >= weekAgo);
    if (recentEv.length < 10) out.push(`Ainda há poucos dados (${recentEv.length} tentativas esta semana). Os insights ficam úteis a partir de umas 3 sessões.`);
    const ups = state.levelLog.filter((l) => Date.parse(l.t) >= weekAgo && l.to > l.from);
    const downs = state.levelLog.filter((l) => Date.parse(l.t) >= weekAgo && l.to < l.from);
    if (ups.length) out.push(`Subiu ${ups.length} ${ups.length === 1 ? 'nível' : 'níveis'} esta semana: ${[...new Set(ups.map((l) => SKILLS[l.skill].name))].join(', ')}.`);
    if (downs.length) out.push(`A app facilitou em ${[...new Set(downs.map((l) => SKILLS[l.skill].name))].join(', ')}, porque estava a custar. É normal; brinquem disto juntos.`);
    const top = Object.keys(SKILLS).filter((k) => state.levels[k] === MAX_LEVEL);
    if (top.length) out.push(`Já está no nível máximo em: ${top.map((k) => SKILLS[k].name).join(', ')}.`);
    // Preferências por divisão
    const chosen = state.sessions.filter((s) => s.room && Date.parse(s.t) >= weekAgo);
    if (chosen.length >= 3) {
      const counts = Object.keys(ROOMS).map((r) => [r, chosen.filter((s) => s.room === r).length]).sort((a, b) => b[1] - a[1]);
      const never = counts.filter((c) => c[1] === 0).map((c) => ROOMS[c[0]].name);
      out.push(`Quando escolhe sozinha, prefere ${ROOMS[counts[0][0]].name}${never.length ? `; ainda não escolheu ${never.join(', ')}` : ''}.`);
    }
    // Hora do dia
    const late = recentEv.filter((e) => new Date(e.t).getHours() >= 19);
    const early = recentEv.filter((e) => new Date(e.t).getHours() < 19);
    if (late.length >= 5 && early.length >= 5) {
      const r = (a) => a.filter((e) => e.ok).length / a.length;
      if (r(early) - r(late) >= 0.2) out.push(`Depois das 19h acerta menos (${Math.round(r(late) * 100)}% contra ${Math.round(r(early) * 100)}%). Pode ser cansaço.`);
    }
    if (recentEv.length >= 10) {
      const auto = Math.round((recentEv.filter((e) => e.ok).length / recentEv.length) * 100);
      out.push(`Esta semana resolveu ${auto}% das tarefas à primeira, sem ajuda.`);
    }
    return out.slice(0, 6);
  }

  function weakestSkill() {
    const seen = Object.keys(SKILLS).filter((k) => skillStatus(k).key !== 'novo');
    if (!seen.length) return pick(Object.keys(SKILLS));
    return seen.sort((a, b) => (skillStatus(a).pct || 0) - (skillStatus(b).pct || 0))[0];
  }

  function showCockpit() {
    ticking = false;
    clear();
    document.body.classList.add('in-cockpit');
    const days = lastDays(7);
    const vals = days.map((d) => state.usage[today(d)] || 0);
    const limit = state.settings.limitMin * 60;
    const maxV = Math.max(limit * 1.2, ...vals, 600);
    const weekSec = vals.reduce((a, b) => a + b, 0);
    const todaySessions = state.sessions.filter((s) => s.t.slice(0, 10) === today()).length;

    const exit = el('button', { class: 'btn primary' }, 'Sair');
    exit.addEventListener('click', () => { warned = false; showHome(); });

    const bars = el('div', { class: 'bars' },
      limit ? el('div', { class: 'limit-line', style: `bottom:${(limit / maxV) * 100}%` }) : null,
      ...days.map((d, i) => el('div', { class: 'bar' },
        el('div', { class: 'val' }, vals[i] ? String(Math.round(vals[i] / 60)) : ''),
        el('div', { class: 'fill' + (limit && vals[i] > limit ? ' over' : ''), style: `height:${(vals[i] / maxV) * 100}%` }),
        el('div', { class: 'day' }, DOW[d.getDay()])))
    );

    const skillsCard = el('div', { class: 'card' }, el('h2', {}, 'Competências'),
      ...Object.entries(ROOMS).flatMap(([, r]) => [el('div', { class: 'room-h' }, `${r.emoji} ${r.name}`), ...r.skills.map((k) => {
        const st = skillStatus(k);
        const lv = state.levels[k];
        const meta = `Nível ${lv + 1} de 5 (${SKILLS[k].levels[lv]})` + (st.pct == null ? ` · ${st.n} tentativas` : ` · ${st.pct}% à primeira nas últimas ${st.n}`);
        return el('div', { class: 'skill' }, el('div', { class: 'name' }, SKILLS[k].name), el('span', { class: `badge ${st.key}` }, st.label), el('div', { class: 'meta' }, meta));
      })])
    );

    // Definições
    const limitSel = el('select', {}, ...[0, 10, 15, 20, 30, 45, 60].map((m) => {
      const o = el('option', { value: m }, m ? `${m} min` : 'Sem limite'); if (m === state.settings.limitMin) o.selected = true; return o;
    }));
    limitSel.addEventListener('change', () => { state.settings.limitMin = Number(limitSel.value); save(); showCockpit(); });
    const latestOn = el('input', { type: 'checkbox' });
    latestOn.checked = !!state.settings.latest;
    const latestIn = el('input', { type: 'time', value: state.settings.latest || '19:30' });
    latestIn.disabled = !latestOn.checked;
    latestOn.addEventListener('change', () => { state.settings.latest = latestOn.checked ? (latestIn.value || '19:30') : ''; latestIn.disabled = !latestOn.checked; save(); });
    latestIn.addEventListener('change', () => { if (latestOn.checked && latestIn.value) { state.settings.latest = latestIn.value; save(); } });
    const nameIn = el('input', { type: 'text', value: name(), maxlength: 20, style: 'width:9em' });
    nameIn.addEventListener('change', () => { state.settings.childName = nameIn.value.trim() || 'Bárbara'; save(); });
    const startSel = el('select', {}, ...[['0', 'Fácil (nível 1)'], ['1', 'Médio (nível 2)'], ['2', 'Desafio (nível 3)'], ['3', 'Difícil (nível 4)']].map(([v, t]) => el('option', { value: v }, t)));
    startSel.value = String(state.settings.startLevel);
    const applyLv = el('button', { class: 'btn' }, 'Aplicar a todos os jogos');
    applyLv.addEventListener('click', () => {
      const lv = Number(startSel.value);
      state.settings.startLevel = lv;
      Object.keys(SKILLS).forEach((k) => { if (state.levels[k] !== lv) setLevel(k, lv); });
      save(); showCockpit();
    });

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
      test.addEventListener('click', () => say(`Olá, ${name()}! Eu sou o Choné. Vamos brincar?`));
      voiceCard.append(el('label', {}, 'Voz', sel), el('div', { class: 'row-btns' }, test));
      voiceCard.append(el('p', { class: 'note' }, vs.some(isPtPT)
        ? 'Para uma voz mais natural, descarrega a versão Melhorada em Definições do iPhone > Acessibilidade > Conteúdo falado > Vozes > Português (Portugal).'
        : 'Não encontrei nenhuma voz de Portugal. Para instalar: Definições do iPhone > Acessibilidade > Conteúdo falado > Vozes > Português (Portugal) > Joana ou Catarina. Depois fecha e volta a abrir a app.'));
    } else {
      voiceCard.append(el('p', {}, 'Este aparelho não tem vozes em português instaladas.'),
        el('p', { class: 'note' }, 'Para instalar: Definições do iPhone > Acessibilidade > Conteúdo falado > Vozes > Português (Portugal) > Joana ou Catarina.'));
    }

    const bonus = el('button', { class: 'btn' }, '+10 min hoje');
    bonus.addEventListener('click', () => { state.bonus[today()] = (state.bonus[today()] || 0) + 10; save(); showCockpit(); });
    const exp = el('button', { class: 'btn' }, 'Exportar dados');
    exp.addEventListener('click', exportData);
    const wipe = el('button', { class: 'btn danger' }, 'Apagar tudo');
    wipe.addEventListener('click', () => confirmModal(`Apagar todo o histórico de ${name()} neste aparelho? Não dá para desfazer.`, () => {
      const settings = state.settings; state = defaultState(); state.settings = settings; save(); showCockpit();
    }));

    $app.append(el('section', { class: 'cockpit' },
      el('header', {}, el('h1', {}, 'Cockpit'), exit),
      el('div', { class: 'card' }, el('div', { class: 'kpis' },
        el('div', { class: 'kpi' }, el('div', { class: 'v' }, fmtMin(usedSec())), el('div', { class: 'l' }, hasLimit() ? `hoje, de ${state.settings.limitMin + (state.bonus[today()] || 0)} min` : 'hoje')),
        el('div', { class: 'kpi' }, el('div', { class: 'v' }, String(todaySessions)), el('div', { class: 'l' }, 'sessões hoje')),
        el('div', { class: 'kpi' }, el('div', { class: 'v' }, fmtMin(weekSec)), el('div', { class: 'l' }, 'últimos 7 dias')))),
      el('div', { class: 'card' }, el('h2', {}, 'Minutos por dia'), bars,
        el('p', { class: 'note' }, (limit ? `Linha tracejada: limite de ${state.settings.limitMin} min. ` : 'Sem limite diário ativo. ') + 'A OMS recomenda no máximo 1 hora de ecrã por dia aos 3-4 anos, contando tudo.')),
      el('div', { class: 'card' }, el('h2', {}, 'Insights da semana'), el('ul', { class: 'insights' }, ...insights().map((t) => el('li', {}, t)))),
      el('div', { class: 'card' }, el('h2', {}, 'Para brincar fora do ecrã'), el('p', {}, OFFSCREEN[weakestSkill()])),
      skillsCard,
      el('div', { class: 'card settings' }, el('h2', {}, 'Dificuldade'),
        el('p', { class: 'note' }, 'Cada jogo sobe de nível sozinho depois de 3 acertos seguidos e desce se ela precisar de ajuda 3 vezes seguidas. Aqui podes pôr todos os jogos num nível.'),
        el('label', {}, 'Nível', startSel), el('div', { class: 'row-btns' }, applyLv)),
      el('div', { class: 'card settings' }, el('h2', {}, 'Definições'),
        el('label', {}, 'Limite diário', limitSel),
        el('label', {}, el('span', {}, latestOn, ' Não jogar depois das'), latestIn),
        el('label', {}, 'Nome', nameIn)),
      voiceCard,
      el('div', { class: 'card' }, el('div', { class: 'row-btns' }, hasLimit() || state.settings.latest ? bonus : null, exp, wipe),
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
  save();
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  // Para testes automáticos
  window.__chone = {
    get state() { return state; }, showCockpit, showHome, skillStatus, SKILLS,
    runOnly(skill, level) { state.levels[skill] = level; session = { room: null, queue: [skill], i: 0, levelUps: [] }; state.sessions.push({ t: new Date().toISOString(), room: null, n: 0 }); runActivity(); }
  };

  if (canPlay()) showWelcome(); else showSleep(pastBedtime() ? 'bedtime' : 'limit');
})();
