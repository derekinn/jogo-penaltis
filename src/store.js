// Progresso salvo em localStorage: moedas, XP, itens, estatísticas, missões e conquistas.
import { SHOP, MISSIONS, ACHIEVEMENTS, KEEPERS, keeperById } from './data.js';
import { SHOT_IDS } from './shots.js';
import { mulberry, clamp } from './util.js';

const KEY = 'folha-seca-v1';   // nome antigo do jogo: não mudar, ou o progresso salvo se perde
const fresh = () => ({
  v: 1, coins: 150, xp: 0, seen: 0, owned: {}, challenges: {}, done: {}, history: [], tend: [1, 1, 1],
  equip: { pat: 'stripes', a: '#ffd21f', b: '#0f8a56', shorts: '#1d3fc4', socks: '#ffffff', boots: 'preta', number: 10, name: 'Craque', skin: 3, hair: 'short', hairC: '#17100d', beard: 'none', acc: 'none', accC: '#ffffff', extra: 'none', foot: 'R', ball: 'classica', trail: 'vento', grass: 'listrado', stadium: 'vila', time: 'dia', weather: 'limpo', celeb: 'bracos', keeper: 'tiao', gkPat: 'solid', gkA: '#e8622c', gkB: '#25262b', gloves: 'classica' },
  set: { master: 0.9, sfx: 0.9, crowd: 0.7, music: 0.45, musicOn: true, mute: false, quality: 'auto', assist: 'full', replay: 'best', defend: true, shake: true },
  st: { goals: 0, kicks: 0, penN: 0, penG: 0, fkN: 0, fkG: 0, fkGoals: 0, saved: 0, posts: 0, outs: 0, walls: 0, streak: 0, bestStreak: 0, farGoal: 0, topSpeed: 0, topBend: 0, gaveta: 0, qSum: 0, onTarget: 0, mySaves: 0, conceded: 0, wins: 0, losses: 0, cups: 0, bestSeries: 0, bestScore: 0, targets: 0, points: 0, byType: Object.fromEntries(SHOT_IDS.map((k) => [k, { n: 0, g: 0 }])) },
  daily: { day: '', list: [] },
});
const merge = (a, b) => { for (const k in b) if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else if (b[k] !== undefined) a[k] = b[k]; return a; };

export const store = {
  s: fresh(), ok: true, listeners: [],
  // aberto como arquivo, o navegador às vezes lê vazio por engano: abrir o jogo sem jogar nunca grava por cima do que existe
  load() { let t = null; try { t = localStorage.getItem(KEY); if (t) this.s = merge(fresh(), JSON.parse(t)); } catch { this.ok = false; } this.daily(); if (!t) { clearTimeout(this.tm); this.dirty = false; } return this.s; },
  save() { this.dirty = true; clearTimeout(this.tm); this.tm = setTimeout(() => this.flush(), 250); },
  flush() { if (!this.dirty) return; try { localStorage.setItem(KEY, JSON.stringify(this.s)); this.ok = true; } catch { this.ok = false; } },
  reset() { this.s = fresh(); this.daily(); this.dirty = true; this.flush(); },
  // níveis
  level(xp = this.s.xp) { let l = 1, need = 120, x = xp; while (x >= need) { x -= need; l++; need = 120 + (l - 1) * 55; } return { l, x, need }; },
  add(coins, xp) { const a = this.level().l; this.s.coins += Math.round(coins); this.s.xp += Math.round(xp); const b = this.level().l, ev = []; for (let l = a + 1; l <= b; l++) { const c = 40 + l * 10; this.s.coins += c; ev.push({ kind: 'level', l, c }); } this.save(); return ev; },
  // loja
  item(cat, id) { return cat === 'keeper' ? keeperById(id) : SHOP[cat].find((i) => i.id === id); },
  has(cat, id) { const i = this.item(cat, id); return !!i && (!i.price || (this.s.owned[cat] || []).includes(id)); },
  buy(cat, id) { const i = this.item(cat, id); if (!i || this.has(cat, id)) return 'has'; if (i.level && this.level().l < i.level) return 'level'; if (this.s.coins < i.price) return 'coins'; this.s.coins -= i.price; (this.s.owned[cat] ||= []).push(id); this.save(); return 'ok'; },
  // missões do dia (sorteadas pela data local)
  today() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; },
  daily() { const t = this.today(); if (this.s.daily.day === t) return; const r = mulberry([...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)), pool = [...MISSIONS], list = []; while (list.length < 3) list.push({ id: pool.splice((r() * pool.length) | 0, 1)[0].id, n: 0, got: false }); this.s.daily = { day: t, list }; this.save(); },
  mission(m) { return MISSIONS.find((x) => x.id === m.id); },
  track(ev, n = 1) { const out = []; for (const m of this.s.daily.list) { const d = this.mission(m); if (d && d.ev === ev && m.n < d.n) { m.n = Math.min(d.n, m.n + n); if (m.n >= d.n) out.push({ kind: 'mission', t: d.t, c: d.c }); } } return out; },
  claim(id) { const m = this.s.daily.list.find((x) => x.id === id), d = m && this.mission(m); if (!d || m.got || m.n < d.n) return 0; m.got = true; const ev = this.add(d.c, d.c * 0.6); return { c: d.c, ev }; },
  achieve() { const out = []; for (const a of ACHIEVEMENTS) if (!this.s.done[a.id]) { const [v, n] = a.p(this.s.st, this.s); if (v >= n) { this.s.done[a.id] = 1; out.push({ kind: 'ach', name: a.name, desc: a.desc, c: a.c }, ...this.add(a.c, a.c * 0.5)); } } return out; },
  // Registra uma cobrança e devolve pontos, moedas e novidades
  kick(k, mult, fk) {
    const S = this.s.st, T = S.byType[k.type], ev = []; S.kicks++; T.n++; S.qSum += k.q; fk ? S.fkN++ : S.penN++;
    if (k.goal || k.saved || k.post) S.onTarget += k.post && !k.goal && !k.saved ? 0 : 1;
    const parts = []; let pts = 0; const add = (n, t) => { if (n > 0) { pts += n; parts.push([t, Math.round(n)]); } };
    if (k.goal) {
      S.goals++; T.g++; S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak); if (fk) { S.fkG++; S.fkGoals++; } else S.penG++;
      S.farGoal = Math.max(S.farGoal, k.dist); S.topSpeed = Math.max(S.topSpeed, k.kmh); S.topBend = Math.max(S.topBend, k.bend); if (k.gaveta) S.gaveta++;
      add(100, 'Gol'); add(k.gaveta ? 100 : k.corner * 55, k.gaveta ? 'Na gaveta' : 'Colocação'); add(clamp(k.q - 0.6, 0, 0.4) * 125, 'Execução'); add(fk ? (k.dist - 11) * 5 : 0, 'Distância'); add(k.kmh > 100 ? k.kmh - 90 : 0, 'Potência'); add(k.bend >= 0.6 ? k.bend * 40 : 0, 'Curva'); add(k.over ? 30 : 0, 'Por cima da barreira'); add(k.under ? 60 : 0, 'Por baixo da barreira'); add(k.type === 'cavadinha' ? 40 : 0, 'Ousadia');
      ev.push(...this.track('goal'), ...this.track(fk ? 'goalFk' : 'goalPen'), ...this.track('type:' + k.type)); if (k.gaveta) ev.push(...this.track('gaveta')); if (k.over) ev.push(...this.track('over'));
    } else { S.streak = 0; if (k.saved) S.saved++; else if (k.wall) S.walls++; else if (k.post) S.posts++; else S.outs++; add(k.post ? 15 : 5, k.post ? 'Quase' : 'Tentativa'); }
    if (k.target) { S.targets++; add(80, 'Alvo'); ev.push(...this.track('target')); }
    ev.push(...this.track('kick'));
    const combo = k.goal ? 1 + Math.min(S.streak - 1, 10) * 0.1 : 1; pts = Math.round(pts * mult * combo); S.points += pts;
    const coins = Math.max(1, Math.round(pts / 13)); ev.push(...this.add(coins, pts / 5 + 3));
    if (Math.abs(k.aimX) > 0.01) { const i = k.aimX < -1.1 ? 0 : k.aimX > 1.1 ? 2 : 1; this.s.tend = this.s.tend.map((v) => v * 0.85); this.s.tend[i] += 0.6; }
    this.s.history.unshift({ d: Date.now(), t: k.type, r: k.goal ? 'gol' : k.saved ? 'defesa' : k.wall ? 'barreira' : k.post ? 'trave' : 'fora', m: Math.round(k.dist * 10) / 10, v: Math.round(k.kmh), fk: fk ? 1 : 0, x: Math.round(k.x * 100) / 100, y: Math.round(k.y * 100) / 100 }); this.s.history.length = Math.min(this.s.history.length, 60);
    ev.push(...this.achieve()); this.save(); return { pts, coins, parts, combo, ev };
  },
  setKeeper(id) { const k = keeperById(id), e = this.s.equip; e.keeper = id; e.gkPat = k.kit.pat; e.gkA = k.kit.a; e.gkB = k.kit.b; this.save(); },
  keepers: KEEPERS,
};
