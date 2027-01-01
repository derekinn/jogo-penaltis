// Progresso salvo em localStorage: moedas, XP, itens, estatísticas, missões e conquistas.
import { eventos } from './eventos.js';
import { album } from './album.js';
import { PROVAS, PREMIO_FRACO } from './jeito.js';
import { APOSENTADAS, SHOP, MISSIONS, SEMANAIS, DA_SEMANA, PREMIOS, ACHIEVEMENTS, CHALLENGES, KEEPERS, SKINS, TIMES, WEATHERS, keeperById, SOMA, confere } from './data.js';
import { SHOT_IDS } from './shots.js';
import { clubePor } from './clubes.js';
import { temporada } from './temporada.js';
import { copa } from './copa.js';
import { LANCES } from './lances.js';
import { DEFESAS } from './defesas.js';
import { evolucao, EVO, POR_NIVEL } from './evolucao.js';
import { carreira } from './carreira.js';
import { mulberry, clamp } from './util.js';

const KEY = 'folha-seca-v1';   // nome antigo do jogo: não mudar, ou o progresso salvo se perde
const fresh = () => ({
  v: 1, coins: 150, xp: 0, seen: 0, owned: {}, challenges: {}, done: {}, history: [], tend: [1, 1, 1],
  equip: { pat: 'stripes', a: '#ffd21f', b: '#0f8a56', shorts: '#1d3fc4', socks: '#ffffff', boots: 'preta', number: 10, name: 'Craque', skin: 3, hair: 'short', hairC: '#17100d', beard: 'none', acc: 'none', accC: '#ffffff', extra: 'none', foot: 'R', ball: 'classica', trail: 'vento', grass: 'listrado', rede: 'branca', gol: 'papel', stadium: 'maraca', time: 'dia', weather: 'limpo', celeb: 'bracos', celeb2: 'biquinho', celeb3: 'aberto', defesa: 'jeito', keeper: 'tiao', gkPat: 'solid', gkA: '#e8622c', gkB: '#25262b', gloves: 'classica',
    face: 'oval', traco: 'natural', nose: 'medio', mouth: 'medio', brow: 'normal', eye: '', size: 'medio', build: 'medio', stance: 'cintura', corrida: 'normal', tat: 'none', tatE: 'none', armC: '', ear: 'none', tinta: 'none', tintaC: '#e6c66e', beardC: '', browC: '', enf: 'none', enfC: '#e8b71c', risco: 'none', pint: 'none', pintC: '', colar: 'none', perna: 'none', meiaH: 'alto', meia: 'lisa', marca: 'none', meiaA: '', meiaB: '', marcaC: '', collar: 'redonda', slv: 'curta', slvP: 'auto', lace: '', bootA: '#1d3fc4', bootB: '#ffd21f',
    clube: '', club: '', sig: '', cForma: 'classico', cDiv: 'faixa', cSimb: 'bola', cA: '#1533b5', cB: '#ffd21f', cS: '#ffffff' },
  set: { master: 0.9, sfx: 0.9, crowd: 0.7, music: 0.45, musicOn: true, mute: false, quality: 'auto', assist: 'full', replay: 'best', defend: true, shake: true, silent: true, vib: true, narra: true, voz: true, vozVol: 0.9, inst: false, fps: false, teto: 0, av: {} },
  st: { goals: 0, kicks: 0, penN: 0, penG: 0, fkN: 0, fkG: 0, fkGoals: 0, saved: 0, posts: 0, outs: 0, walls: 0, streak: 0, bestStreak: 0, farGoal: 0, topSpeed: 0, topBend: 0, gaveta: 0, qSum: 0, onTarget: 0, mySaves: 0, conceded: 0, wins: 0, losses: 0, cups: 0, lenda: 0, duras: 0, limpas: 0, engana: 0, bestSeries: 0, bestScore: 0, targets: 0, points: 0, byType: Object.fromEntries(SHOT_IDS.map((k) => [k, { n: 0, g: 0 }])) },
  niv: { l: 1, q: 0 },
  daily: { day: '', list: [] }, sem: { w: '', list: [], p: null, got: false },
});
const MOEDA = 20;   // pontos por moeda numa cobrança. Fora os prêmios de uma vez só, os modos pagam de 70 a 140 por minuto (test/economia.mjs)
const DIAMS = 864e5, SEM_MOEDAS = 1500;   // moedas para quem já tem todos os prêmios da semana
const merge = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else if (b[k] !== undefined) a[k] = b[k]; return a; };
// chaves de equip que usam o catálogo de outra: a tatuagem do braço esquerdo
export const FESTAS = ['celeb', 'celeb2', 'celeb3'];
const CATDE = { gkPat: 'pat', tatE: 'tat', celeb2: 'celeb', celeb3: 'celeb' };
// a primeira versão guardava uma tatuagem só e o lado dela
// e o meião baixo era um item das pernas
const antigo = (e) => { if (e && /(^|\+)baixo(\+|$)/.test(e.perna)) e = { ...e, meiaH: 'baixo', perna: String(e.perna).split('+').filter((x) => x !== 'baixo').join('+') || 'none' }; if (!e || !e.tatP) return e; const { tatP, ...o } = e; return { ...o, tatE: tatP === 'R' ? 'none' : o.tat, tat: tatP === 'L' ? 'none' : o.tat }; };
// peça aposentada: devolve as moedas a quem comprou e troca a que estava em uso pela primeira da lista
const aposenta = (x) => { for (const [c, P] of Object.entries(APOSENTADAS)) { const L = x.owned?.[c]; if (Array.isArray(L)) { for (const id of Object.keys(P)) if (L.includes(id)) x.coins = (Number(x.coins) || 0) + P[id]; x.owned[c] = L.filter((i) => !(i in P)); } if (x.equip?.[c] in P) x.equip[c] = SHOP[c][0].id; } return x; };
// o que um visual salvo guarda: só o que se vê no batedor. Nome, pé, goleiro, bola, estádio e jeito de jogar ficam como estão
const NAO_VISUAL = ['name', 'foot', 'ball', 'trail', 'grass', 'rede', 'gol', 'stadium', 'time', 'weather', 'celeb', 'celeb2', 'celeb3', 'defesa', 'keeper', 'gkPat', 'gkA', 'gkB', 'gloves', 'stance', 'corrida'];
export const recorte = (e) => Object.fromEntries(Object.entries(e).filter(([k]) => !NAO_VISUAL.includes(k)));
const listaDe = (c) => (c === 'keeper' ? KEEPERS : SHOP[c] || []);
const ordenado = (v) => (Array.isArray(v) ? v.map(ordenado) : v && typeof v === 'object' ? Object.keys(v).sort().map((k) => [k, ordenado(v[k])]) : v);   // o banco devolve as chaves em outra ordem
const resumo = (v) => { const t = JSON.stringify(v); let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31 + c) | 0; } return t.length + '.' + (a >>> 0).toString(36) + (b >>> 0).toString(36); };

export const store = {
  s: fresh(), ok: true, listeners: [],
  // aberto como arquivo, o navegador às vezes lê vazio por engano: abrir o jogo sem jogar nunca grava por cima do que existe
  load() { let t = null; try { t = localStorage.getItem(KEY); if (t) { const x = JSON.parse(t); if (x.equip) x.equip = antigo(x.equip); aposenta(x); if (Array.isArray(x.looks)) x.looks = this.limpo({ looks: x.looks }).looks || []; this.s = merge(fresh(), x); if (!clubePor(this.s.equip.clube)) this.s.equip.clube = ''; if (this.s.temp) this.s.temp = temporada.limpa(this.s.temp) || undefined; if (this.s.copa) this.s.copa = copa.limpa(this.s.copa) || undefined; if (this.s.alb) this.s.alb = album.limpo(this.s.alb); if (this.s.evo) this.s.evo = evolucao.limpa(this.s.evo, this.s.st); if (this.s.carr) this.s.carr = carreira.limpa(this.s.carr) || undefined; } } catch { this.ok = false; } this.daily(); this.semanal(); if (!t) { clearTimeout(this.tm); this.dirty = false; } return this.s; },
  save() { this.dirty = true; clearTimeout(this.tm); this.tm = setTimeout(() => this.flush(), 250); },
  flush() { if (!this.dirty) return; try { localStorage.setItem(KEY, JSON.stringify(this.s)); this.ok = true; } catch { this.ok = false; } this.aoGravar?.(); },
  reset() { this.s = fresh(); this.daily(); this.semanal(); this.dirty = true; this.flush(); },
  // ───── nuvem: o que viaja, sem os ajustes do aparelho ─────
  pacote() { const { set, cfg, ...d } = this.s; return JSON.parse(JSON.stringify(d)); },
  // assinatura do que importa: missões sorteadas e dicas já vistas mudam sozinhas e não contam como progresso novo
  marca() { const { set, cfg, daily, sem, tut, tutD, tutC, tutI, tutP, tend, ...d } = this.s; return resumo(ordenado(d)); },
  temProgresso(s = this.s) { return s.st.kicks > 0 || s.st.mySaves > 0 || s.coins !== 150 || Object.values(s.owned).some((l) => l.length); },
  // tudo que vem de fora é remontado campo a campo: nada desconhecido entra no jogo
  limpo(x) {
    const o = fresh(), obj = (v) => (v && typeof v === 'object' ? v : {}), num = (v, d = 0, a = 0, b = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d), int = (...a) => Math.round(num(...a)), tem = (l, id) => l.some((i) => i.id === id);
    x = obj(x); if (x.owned) x = aposenta({ ...x, owned: { ...obj(x.owned) }, equip: { ...obj(x.equip) } }); o.coins = int(x.coins); o.xp = int(x.xp, 0, 0, 1e7); o.seen = int(x.seen); const E = antigo(obj(x.equip)), S = obj(x.st), W = obj(x.owned);
    for (const c of [...Object.keys(SHOP), 'keeper']) if (Array.isArray(W[c])) { const l = listaDe(c).filter((i) => W[c].includes(i.id)).map((i) => i.id); if (l.length) o.owned[c] = l; }
    for (const c of CHALLENGES) { const n = int(obj(x.challenges)[c.id], 0, 0, 3); if (n) o.challenges[c.id] = n; }
    for (const a of ACHIEVEMENTS) if (obj(x.done)[a.id]) o.done[a.id] = 1;
    for (const [k, d] of Object.entries(o.equip)) { const v = E[k]; if (k === 'number') o.equip[k] = int(v, d, 0, 99); else if (k === 'skin') o.equip[k] = int(v, d, 0, SKINS.length - 1); else if (k === 'name') { if (typeof v === 'string') o.equip[k] = v.slice(0, 12); } else if (k === 'clube') { if (clubePor(v)) o.equip[k] = v; } else if (k === 'foot') o.equip[k] = v === 'L' ? 'L' : 'R'; else if (k === 'club' || k === 'sig') { if (typeof v === 'string') o.equip[k] = v.replace(/[\x00-\x1f<>]/g, '').slice(0, k === 'club' ? 18 : 3); } else if (SOMA.includes(k)) o.equip[k] = typeof v === 'string' ? confere(k, v) : d; else if (['eye', 'lace', 'armC', 'beardC', 'browC', 'pintC', 'meiaA', 'meiaB', 'marcaC'].includes(k)) { if (/^#[0-9a-f]{6}$/i.test(v)) o.equip[k] = v; } else if (k === 'slvP') { if (['auto', 'a', 'b'].includes(v)) o.equip[k] = v; } else if (typeof d === 'string' && d[0] === '#') { if (/^#[0-9a-f]{6}$/i.test(v)) o.equip[k] = v; } else if (tem(k === 'time' ? TIMES : k === 'weather' ? WEATHERS : listaDe(CATDE[k] || k), v)) o.equip[k] = v; }
    for (const k in o.st) if (k !== 'byType') o.st[k] = num(S[k]); for (const k of SHOT_IDS) { const t = obj(obj(S.byType)[k]); o.st.byType[k] = { n: int(t.n), g: int(t.g) }; }
    if (Array.isArray(x.tend)) o.tend = o.tend.map((d, i) => num(x.tend[i], d, 0, 100));
    if (Array.isArray(x.history)) o.history = x.history.slice(0, 60).map(obj).filter((h) => SHOT_IDS.includes(h.t) && ['gol', 'defesa', 'barreira', 'trave', 'fora'].includes(h.r)).map((h) => ({ d: num(h.d, 0, 0, 1e14), t: h.t, r: h.r, m: num(h.m), v: num(h.v), fk: h.fk ? 1 : 0, x: num(h.x, 0, -99, 99), y: num(h.y, 0, -99, 99) }));
    const D = obj(x.daily); if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(D.day) && Array.isArray(D.list) && D.list.length === 3 && D.list.every((m) => tem(MISSIONS, m?.id))) o.daily = { day: D.day, list: D.list.map((m) => ({ id: m.id, n: num(m.n, 0, 0, 999), got: !!m.got })) };
    { const Z = obj(x.sem), P = Array.isArray(Z.p) && DA_SEMANA.find(([c, i]) => c === Z.p[0] && i === Z.p[1]); if (/^20\d\d-[01]\d-[0-3]\d$/.test(Z.w) && Array.isArray(Z.list) && Z.list.length === 3 && Z.list.every((m, i) => SEMANAIS.some((d) => d.id === m?.id && d.g === i))) o.sem = { w: Z.w, list: Z.list.map((m) => ({ id: m.id, n: num(m.n, 0, 0, 999), got: !!m.got })), p: P ? [...P] : null, got: !!Z.got }; }
    if (x.dia) {
      const Y = obj(x.dia), dt = (v) => /^20\d\d-[01]\d-[0-3]\d$/.test(v) && !Number.isNaN(Date.parse(v)), lance = (h, n) => dt(obj(h).d) && typeof h.l === 'string' && n.test(h.l), H = Array.isArray(Y.hist) ? Y.hist.filter((h) => lance(h, /^[01]{5}$/)).slice(0, 400).map((h) => ({ d: h.d, l: h.l, p: int(h.p, 0, 0, 1e5) })) : [];
      o.dia = { meio: lance(Y.meio, /^[01]{1,4}$/) ? { d: Y.meio.d, l: Y.meio.l, p: int(Y.meio.p, 0, 0, 1e5) } : null, hist: H, rec: int(Y.rec), n: int(Y.n) };
    }
    if (x.trave) { const T = obj(x.trave); o.trave = { n: int(T.n, 0, 0, 1e6), rec: int(T.rec, 0, 0, 1e5), pts: int(T.pts, 0, 0, 1e8) }; }
    if (x.gol) { const T = obj(x.gol); o.gol = { n: int(T.n, 0, 0, 1e6), rec: int(T.rec, 0, 0, 1e5), pts: int(T.pts, 0, 0, 1e8) }; }
    if (x.jog) { const T = obj(x.jog); o.jog = { n: int(T.n, 0, 0, 1e6), cab: int(T.cab, 0, 0, 1e6), rec: int(T.rec, 0, 0, 1e5), pts: int(T.pts, 0, 0, 1e8) }; }
    if (x.sobre) { const T = obj(x.sobre); o.sobre = { rec: int(T.rec, 0, 0, 1e5), pts: int(T.pts, 0, 0, 1e8), n: int(T.n, 0, 0, 1e6) }; }
    if (x.emba) { const T = obj(x.emba); o.emba = { rec: int(T.rec, 0, 0, 1e5), n: int(T.n, 0, 0, 1e8), ...(T.v === 2 && { v: 2 }) }; }
    { const T = x.temp && temporada.limpa(x.temp); if (T) o.temp = T; const C = x.copa && copa.limpa(x.copa); if (C) o.copa = C; }
    if (x.lances) for (const l of LANCES) { const n = int(obj(x.lances)[l.id], 0, 0, 3); if (n) (o.lances ||= {})[l.id] = n; }
    if (x.vivo) { const T = obj(x.vivo); o.vivo = { n: int(T.n, 0, 0, 1e6), v: int(T.v, 0, 0, 1e6), d: int(T.d, 0, 0, 1e6) }; }
    for (const k of KEEPERS) { const n = int(obj(x.fracos)[k.id], 0, 0, PROVAS); if (n) (o.fracos ||= {})[k.id] = n; }
    if (x.rank) { const T = obj(x.rank); o.rank = { on: T.on ? 1 : 0, max: int(T.max, 0, 0, 3), ...(/^20\d\d-[01]\d-[0-3]\d$/.test(T.pago) && { pago: T.pago }) }; }
    { const T = x.evs && eventos.limpo(x.evs); if (T) o.evs = T; const A = album.limpo(x.alb); if (A) o.alb = A; if (Array.isArray(x.copT)) o.copT = x.copT.filter((v) => Number.isSafeInteger(v) && v > 0).slice(-40); }
    if (x.defesas) for (const d of DEFESAS) { const n = int(obj(x.defesas)[d.id], 0, 0, 3); if (n) (o.defesas ||= {})[d.id] = n; }
    if (x.evo) { const T = evolucao.limpa(x.evo, o.st); if (T) o.evo = T; }
    if (x.carr) { const T = carreira.limpa(x.carr); if (T) o.carr = T; }
    if (x.niv) { const T = obj(x.niv); o.niv = { l: int(T.l, 1, 0, 4), q: int(T.q, 0, -99, 999) }; } if (x.dois) { const T = obj(x.dois), n = (v, d) => (typeof v === 'string' && v.trim() ? v.slice(0, 12) : d); o.dois = { a: n(T.a, 'Jogador 1'), b: n(T.b, 'Jogador 2'), t: n(T.t, '') }; }
    if (Array.isArray(x.looks) && x.looks.some(Boolean)) o.looks = x.looks.slice(0, 4).map((v) => (v && typeof v === 'object' ? recorte(this.limpo({ equip: v }).equip) : null));
    if (x.cup) o.cup = { r: int(x.cup.r, 0, 0, 3) }; for (const k of ['tut', 'tutD', 'tutC', 'tutI', 'tutP']) if (x[k]) o[k] = int(x[k]); return o;
  },
  trocar(d) { const { set, cfg } = this.s; this.s = Object.assign(d, { set }, cfg && { cfg }); this.daily(); this.semanal(); this.vestir(); clearTimeout(this.tm); this.dirty = true; const f = this.aoGravar; this.aoGravar = null; this.flush(); this.aoGravar = f; },
  // itens apenas experimentados na loja não ficam equipados
  vestir() { const e = this.s.equip, d = fresh().equip; for (const k of [...Object.keys(SHOP), ...Object.keys(CATDE)]) { const cat = CATDE[k] || k; if (SOMA.includes(k)) e[k] = confere(k, e[k], (id) => this.has(k, id)); else if (!SHOP[cat].some((i) => i.id === e[k]) || !this.has(cat, e[k])) e[k] = d[k]; } if (!this.has('keeper', e.keeper)) this.setKeeper('tiao'); },
  // níveis
  level(xp = this.s.xp) { let l = 1, need = 120, x = xp; while (x >= need) { x -= need; l++; need = 120 + (l - 1) * 55; } return { l, x, need }; },
  add(coins, xp) { const a = this.level().l; this.s.coins += Math.round(coins); this.s.xp += Math.round(xp); const b = this.level().l, ev = []; for (let l = a + 1; l <= b; l++) { const c = 50 + l * 15; this.s.coins += c; ev.push({ kind: 'level', l, c }); } this.save(); return ev; },
  // aviso de nível novo do batedor ou do goleiro. n: o nível de antes
  evoluiu(q, n) { const d = evolucao.nivel(q).n - n; return d > 0 ? [{ kind: 'info', t: `${EVO[q].nome} no nível ${n + d}: ${d * POR_NIVEL} pontos para evoluir` }] : []; },
  // loja
  // as três comemorações levadas para o jogo, sem repetir: a repetida dá lugar à primeira grátis que sobrar
  festas() { const e = this.s.equip, u = []; for (const k of FESTAS) { if (u.includes(e[k])) e[k] = SHOP.celeb.find((i) => i.price === 0 && !FESTAS.some((q) => e[q] === i.id)).id; u.push(e[k]); } return u; },
  item(cat, id) { return cat === 'keeper' ? keeperById(id) : SHOP[cat].find((i) => i.id === id); },
  has(cat, id) { const i = this.item(cat, id); return !!i && ((!i.price && !i.premio) || (this.s.owned[cat] || []).includes(id)); },
  buy(cat, id) { const i = this.item(cat, id); if (!i || this.has(cat, id)) return 'has'; if (i.premio) return 'premio'; if (i.level && this.level().l < i.level) return 'level'; if (this.s.coins < i.price) return 'coins'; this.s.coins -= i.price; (this.s.owned[cat] ||= []).push(id); this.save(); return 'ok'; },
  // quanto falta para uma peça que só se ganha: [feito, alvo]
  anda(i) { const [v, n] = i.p(this.s.st, this.s); return [Math.min(v, n), n]; },
  // entrega as peças que a pessoa já fez por merecer
  premios() { const out = []; for (const [cat, id] of PREMIOS) { const i = this.item(cat, id); if (this.has(cat, id)) continue; const [v, n] = this.anda(i); if (v < n) continue; (this.s.owned[cat] ||= []).push(id); out.push({ kind: 'info', t: `Prêmio na loja: ${i.name}` }); } return out; },
  // missões do dia (sorteadas pela data local)
  today() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; },
  daily() { const t = this.today(); if (this.s.daily.day === t) return; const r = mulberry([...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)), pool = [...MISSIONS], list = []; while (list.length < 3) list.push({ id: pool.splice((r() * pool.length) | 0, 1)[0].id, n: 0, got: false }); this.s.daily = { day: t, list }; this.save(); },
  // a semana começa na segunda, na hora do aparelho
  segunda(d = new Date()) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); },
  semanal() {
    const s = this.segunda(), w = `${s.getFullYear()}-${String(s.getMonth() + 1).padStart(2, '0')}-${String(s.getDate()).padStart(2, '0')}`, v = this.s.sem; if (v.w === w) return;
    if (v.w && !v.got && v.list.every((m) => m.n >= this.mission(m).n)) this.premioSemana();   // completou e esqueceu de pegar: o prêmio não se perde
    const i = Math.round(Date.UTC(s.getFullYear(), s.getMonth(), s.getDate()) / DIAMS / 7), r = mulberry(i * 7919 + 13), usadas = new Set(v.list.map((m) => m.id));
    const list = [0, 1, 2].map((g) => { const L = SEMANAIS.filter((m) => m.g === g && !usadas.has(m.id)); return { id: L[(r() * L.length) | 0].id, n: 0, got: false }; });
    this.s.sem = { w, list, p: DA_SEMANA.map((_, k) => DA_SEMANA[(i + k) % DA_SEMANA.length]).find(([c, id]) => !this.has(c, id)) || null, got: false }; this.save();
  },
  semProntas() { return this.s.sem.list.filter((m) => m.n >= this.mission(m).n).length; },
  // o prêmio da semana, com as moedas das missões que ainda não foram recebidas
  premioSemana() {
    const S = this.s.sem; if (S.got || !S.list.length || this.semProntas() < S.list.length) return null; S.got = true; let c = 0; for (const m of S.list) if (!m.got) { m.got = true; c += this.mission(m).c; }
    if (S.p && !this.has(...S.p)) (this.s.owned[S.p[0]] ||= []).push(S.p[1]); else c += SEM_MOEDAS; return { c, item: S.p && this.item(...S.p), ev: this.add(c, 300) };
  },
  diasSemana() { const s = this.segunda(); return Math.round((new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7) - new Date(new Date().setHours(0, 0, 0, 0))) / DIAMS); },
  // uma defesa minha conta para várias missões. q: { y, falta, craque, agarrou }
  defendeu(q) { return [...this.track('mySave'), ...this.track(q.y < 0.5 ? 'rasteira' : ''), ...this.track(q.falta ? 'defFalta' : ''), ...this.track(q.craque ? 'craque' : ''), ...this.track(q.agarrou ? 'agarrou' : '')]; },
  mission(m) { return MISSIONS.find((x) => x.id === m.id) || SEMANAIS.find((x) => x.id === m.id); },
  track(ev, n = 1) { const out = []; if (ev) for (const m of [...this.s.daily.list, ...this.s.sem.list]) { const d = this.mission(m); if (d && d.ev === ev && m.n < d.n) { m.n = Math.min(d.n, m.n + n); if (m.n >= d.n) out.push({ kind: 'mission', t: d.t, c: d.c, sem: d.g != null }); } } return out; },
  claim(id) { const m = [...this.s.daily.list, ...this.s.sem.list].find((x) => x.id === id), d = m && this.mission(m); if (!d || m.got || m.n < d.n) return 0; m.got = true; const ev = this.add(d.c, d.c * 0.6); return { c: d.c, ev }; },
  achieve() { const out = []; for (const a of ACHIEVEMENTS) if (!this.s.done[a.id]) { const [v, n] = a.p(this.s.st, this.s); if (v >= n) { this.s.done[a.id] = 1; out.push({ kind: 'ach', name: a.name, desc: a.desc, c: a.c }, ...this.add(a.c, a.c * 0.5)); } } return out; },
  // Registra uma cobrança e devolve pontos, moedas e novidades
  kick(k, mult, fk) {
    const S = this.s.st, T = S.byType[k.type], ev = [], nb = evolucao.nivel('b').n; S.kicks++; T.n++; S.qSum += k.q; fk ? S.fkN++ : S.penN++;
    if (k.goal || k.saved || k.post) S.onTarget += k.post && !k.goal && !k.saved ? 0 : 1;
    const parts = []; let pts = 0; const add = (n, t) => { if (n > 0) { pts += n; parts.push([t, Math.round(n)]); } };
    if (k.goal) {
      S.goals++; T.g++; S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak); if (fk) { S.fkG++; S.fkGoals++; } else S.penG++;
      S.farGoal = Math.max(S.farGoal, k.dist); S.topSpeed = Math.max(S.topSpeed, k.kmh); S.topBend = Math.max(S.topBend, k.bend); if (k.gaveta) S.gaveta++;
      add(100, 'Gol'); add(k.gaveta ? 100 : k.corner * 55, k.gaveta ? 'Na gaveta' : 'Colocação'); add(clamp(k.q - 0.6, 0, 0.4) * 125, 'Execução'); add(fk ? (k.dist - 11) * 5 : 0, 'Distância'); add(k.kmh > 100 ? k.kmh - 90 : 0, 'Potência'); add(k.bend >= 0.6 ? k.bend * 40 : 0, 'Curva'); add(k.over ? 30 : 0, 'Por cima da barreira'); add(k.under ? 60 : 0, 'Por baixo da barreira'); add(k.type === 'cavadinha' ? 40 : 0, 'Ousadia'); add(k.enganou ? 60 : 0, 'Enganou o goleiro'); if (k.enganou) S.engana++;
      ev.push(...this.track('goal'), ...this.track(fk ? 'goalFk' : 'goalPen'), ...this.track('type:' + k.type)); if (k.gaveta) ev.push(...this.track('gaveta')); if (k.over) ev.push(...this.track('over')); if (k.dist >= 25) ev.push(...this.track('longe')); if (k.bend >= 1) ev.push(...this.track('veneno'));
    } else { S.streak = 0; if (k.saved) S.saved++; else if (k.wall) S.walls++; else if (k.post) S.posts++; else S.outs++; add(k.post ? 15 : 5, k.post ? 'Quase' : 'Tentativa'); }
    if (k.target) { S.targets++; add(80, 'Alvo'); ev.push(...this.track('target')); }
    ev.push(...this.track('kick'));
    const combo = k.goal ? 1 + Math.min(S.streak - 1, 10) * 0.1 : 1; pts = Math.round(pts * mult * combo); S.points += pts;
    const coins = Math.max(1, Math.round(pts / MOEDA)); ev.push(...this.add(coins, pts / 5 + 3));
    if (Math.abs(k.aimX) > 0.01) { const i = k.aimX < -1.1 ? 0 : k.aimX > 1.1 ? 2 : 1; this.s.tend = this.s.tend.map((v) => v * 0.85); this.s.tend[i] += 0.6; }
    this.s.history.unshift({ d: Date.now(), t: k.type, r: k.goal ? 'gol' : k.saved ? 'defesa' : k.wall ? 'barreira' : k.post ? 'trave' : 'fora', m: Math.round(k.dist * 10) / 10, v: Math.round(k.kmh), fk: fk ? 1 : 0, x: Math.round(k.x * 100) / 100, y: Math.round(k.y * 100) / 100 }); this.s.history.length = Math.min(this.s.history.length, 60);
    ev.push(...this.achieve(), ...this.evoluiu('b', nb)); this.save(); return { pts, coins, parts, combo, ev };
  },
  // caderno dos goleiros: gols no ponto fraco de cada um
  fraco(id) { return this.s.fracos?.[id] || 0; },
  fracos() { return KEEPERS.filter((k) => this.fraco(k.id) >= PROVAS).length; },
  achouFraco(id) { const n = this.fraco(id) + 1; if (n > PROVAS) return null; this.s.fracos = { ...this.s.fracos, [id]: n }; const ev = n === PROVAS ? [...this.add(PREMIO_FRACO, 60), ...this.achieve()] : []; this.save(); return { n, ev }; },
  setKeeper(id) { const k = keeperById(id), e = this.s.equip; e.keeper = id; e.gkPat = k.kit.pat; e.gkA = k.kit.a; e.gkB = k.kit.b; this.save(); },
  keepers: KEEPERS,
  catalogo: () => ({ ...SHOP, keeper: KEEPERS }),
};
