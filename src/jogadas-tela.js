// Telas das jogadas de falta. Entram na interface por Object.assign em ui.js.
import { jogadas, VIDAS, VOLTA } from './jogadas.js';
import { store } from './store.js';
import { $, $$, fmt } from './util.js';

const gols = (n) => (n === 1 ? '1 gol' : n + ' gols');
export const telaJogadas = {
  jogCorpo() {
    const t = jogadas.s(); return `<div class="big"><div><b>${t.rec}</b><span>recorde</span></div><div><b>${fmt(t.pts)}</b><span>mais pontos</span></div><div><b>${fmt(t.cab)}</b><span>de cabeça</span></div></div>
      <div><h3>Role para o companheiro bater</h3><p class="sub">Toque em Rolar e chute pelo lado da barreira. Um marcador corre até a bola: bata antes que ele chegue.</p></div>
      <div><h3>Cruze para a cabeçada</h3><p class="sub">Escolha quem vai subir. Quando o aro fechar, toque no canto do gol em que você quer a bola.</p></div>
      <div><h3>São ${VIDAS} vidas</h3><p class="sub">Quem está sem marcador tem mais tempo para acertar. A cada ${VOLTA} gols seguidos, uma vida volta.</p></div>`;
  },
  jogJoga() { this.play({ kind: 'jogada' }); },
  jogPlacar(s) { return `<div class="sb"><div class="n">${s.goals}</div><div><small>${s.goals === 1 ? 'gol' : 'gols'}</small></div><div><span class="dots" role="img" aria-label="${s.lives} de ${VIDAS} vidas">${Array.from({ length: VIDAS }, (_, i) => `<i class="${i < s.lives ? 'g' : ''}"></i>`).join('')}</span></div><div>${fmt(s.points)}<small>pontos</small></div></div>`; },
  jogFim(s) { const t = jogadas.s(); return `<h2>${s.record ? 'Novo recorde' : 'Fim das jogadas'}</h2><div class="res"><b>${gols(s.goals)}</b><span>${fmt(s.points)} pontos</span></div><p>${s.record ? `Em ${s.kicks} jogadas.` : t.rec > s.goals ? `Seu recorde é ${t.rec}.` : t.rec ? 'Você igualou o seu recorde.' : 'Dica: comece cruzando para quem está sem marcador.'}</p>`; },
  // botões em cima de cada companheiro
  jogPoe(g) {
    const e = $('#jog'), L = g.jg.op; if (e.hidden || e.dataset.n !== String(g.ses.stage)) { e.innerHTML = L.map((o, i) => `<button data-act="jogVai" data-v="${i}" class="${o.tipo}">${o.tipo === 'rola' ? 'Rolar' : 'Cruzar'}${o.marcado ? '<small>marcado</small>' : ''}</button>`).join(''); e.dataset.n = g.ses.stage; e.hidden = false; }
    const postos = []; $$('button', e).forEach((b, i) => { /* nos cruzamentos, o botão fica nos pés: em cima da cabeça taparia o gol */ const q = L[i].k.group.position, pe = L[i].tipo === 'cruza', p = g.proj({ x: q.x, y: pe ? 0 : 2.05, z: q.z }), m = b.offsetWidth / 2 + 4; let x = Math.min(g.w - m, Math.max(m, p.x)); const H = b.offsetHeight, bate = (o, x, y) => Math.abs(o.x - x) < o.m + m && Math.abs(o.y - y) < H + 4; let y = Math.min(g.h - H - 64, pe ? p.y + 8 : p.y - 6 - H); for (const o of postos) if (bate(o, x, y)) { const lado = o.x + (x < o.x ? -1 : 1) * (o.m + m + 1); if (Math.abs(lado - x) < 45 && lado >= m && lado <= g.w - m && !postos.some((q) => bate(q, lado, y))) x = lado; else y = o.y + H + 5; } postos.push({ x, y, m }); b.style.transform = `translate(-50%,0) translate(${x}px,${y}px)`; b.classList.toggle('on', g.jg.sel === i); });
  },
  jogVai(i) { this.g.jgToca(+i); },
  jogFora() { const e = $('#jog'); if (e) e.hidden = true; },
  // dica e faixa de baixo em cada passo. Devolve true quando a dica da vez é destas
  jogFase(p) {
    const j = this.g.jg, esc = !!j && p === 'aim' && j.p === 'escolhe', cab = !!j && p === 'passa' && j.p === 'cruza', bate = !!j && p === 'aim' && j.p === 'bate'; $('#hud').classList.toggle('jog', esc); if (!esc) this.jogFora();
    if (esc) { $('#tip').textContent = 'Toque em quem vai receber a bola'; this.camTip = false; } if (bate) { $('#tip').textContent = 'Chute antes que o marcador chegue'; this.camTip = false; $('#bReplay').hidden = true; }
    if (cab && (store.s.tutJ || 0) < 4) { store.s.tutJ = (store.s.tutJ || 0) + 1; this.hintOn = this.hintDef = true; $('#hint').hidden = false; $('#hint span').textContent = 'Toque no gol quando o aro fechar'; return; }
    if (esc) { this.hintOn = false; $('#hint').hidden = true; $('#tip').hidden = false; }
  },
};
