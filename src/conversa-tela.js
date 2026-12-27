// Conversa entre amigos e o "online" que aparece ao lado de cada um. Entram na interface por Object.assign em ui.js.
import { gente } from './gente.js';
import { $, esc } from './util.js';

const PRONTAS = ['Bora jogar?', 'Golaço!', 'Boa defesa!', 'Quero revanche', 'Foi na gaveta!'];
const tempo = (m) => (m == null ? 'Offline' : m < 2 ? 'Saiu agora há pouco' : m < 60 ? `Visto há ${m} min` : m < 1440 ? `Visto há ${Math.floor(m / 60)} h` : m < 2880 ? 'Visto ontem' : `Visto há ${Math.floor(m / 1440)} dias`);
const diz = (e) => (!e ? '' : e.s === 'on' ? 'Online' : e.s === 'jogo' ? 'Jogando agora' : tempo(e.m));
const classe = (e) => 'ol ' + ({ on: 'on', jogo: 'emc' }[e?.s] || '');
export const estado = (a) => { const e = gente.estado(a); return `<small class="${classe(e)}" data-on="${a}">${diz(e)}</small>`; };
const hora = (d) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), diaDe = (d) => d.toDateString();
const nomeDia = (d) => { const h = new Date(), o = new Date(h); o.setDate(h.getDate() - 1); return diaDe(d) === diaDe(h) ? 'Hoje' : diaDe(d) === diaDe(o) ? 'Ontem' : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }); };

export const telaConversa = {
  // troca só o texto do estado, sem redesenhar a tela: a lista não pula embaixo do dedo
  cvEstados() { for (const b of document.querySelectorAll('[data-vivo]')) b.hidden = !/on|jogo/.test(gente.estado(b.dataset.v)?.s); for (const n of document.querySelectorAll('[data-on]')) { const e = gente.estado(n.dataset.on), t = diz(e), c = classe(e); if (n.textContent !== t) n.textContent = t; if (n.className !== c) n.className = c; } },
  cvInicia() {
    gente.aberta = () => (this.cvVale() ? this.cvA : ''); gente.sinal = () => this.cvEstados();
    // com o teclado aberto, a conversa ocupa só o que sobrou da tela
    const v = window.visualViewport, p = $('#panel'), f = () => { const k = p.classList.contains('cv') && !p.hidden && innerHeight - v.height > 100; if (!k && !this.cvK) return; this.cvK = k; p.style.cssText = k ? `top:${v.offsetTop}px;height:${v.height}px;bottom:auto` : ''; if (k) this.cvFim(); }; v?.addEventListener('resize', f); v?.addEventListener('scroll', f);
  },
  cvVale() { return this.stack[this.stack.length - 1] === 'conversa' && !$('#panel').hidden && !!$('#cvL') && !this.g?.ses; },
  cvAbre(a) { if (!gente.amigo(a)) return; if (!$('#modal').hidden) this.closeModal(); this.cvA = a; this.open('conversa'); },
  cvScreen() {
    const a = this.cvA, x = gente.amigo(a); if (!x) return this.back(); this.g.menu('stadium'); const k = gente.d.de + a, M = this.cvM = (this.cvT ||= {})[k] ||= { ult: 0, m: [], p: [] };
    this.panel(esc(x.nome), '<div id="cvL" role="log" aria-label="Mensagens"></div><div id="cvP"></div>', { tabs: `<div class="cvs">${estado(a)}<span><button class="alt" data-act="geDesafia" data-v="${a}">Desafiar</button><button data-act="vvChama" data-v="${a}">Ao vivo</button></span></div>`, foot: `<div class="cvq">${PRONTAS.map((t) => `<button data-act="cvPronta" data-v="${t}">${t}</button>`).join('')}</div><form id="cvF"><input id="cvI" type="text" maxlength="200" aria-label="Mensagem para ${esc(x.nome)}" placeholder="Mensagem" autocomplete="off" enterkeyhint="send"><button class="btn blue" type="submit">Enviar</button></form>` });
    $('#panel').classList.add('cv'); if (innerWidth < innerHeight) $('#wallet').hidden = true;
    $('#cvF').onsubmit = (e) => { e.preventDefault(); const i = $('#cvI'), t = i.value.trim(); i.focus({ preventScroll: true }); if (!t) return; i.value = ''; this.cvManda(t); };
    this.cvPinta(M, true); this.cvLaco(a, M); if (gente.agora[a]?.n) { delete gente.agora[a].n; gente.mudou(); }
  },
  cvFim() { const b = $('.pb'); if (b) b.scrollTop = b.scrollHeight; },
  // só acrescenta o que falta, para o leitor de tela não repetir a conversa inteira
  cvPinta(M, fim) {
    const L = $('#cvL'), b = $('.pb'); if (!L || this.cvM !== M) return; const junto = fim || b.scrollHeight - b.scrollTop - b.clientHeight < 70, ate = +(L.lastElementChild?.dataset.i || 0); let d = L.lastElementChild?.dataset.d || '', h = '';
    for (const m of M.m) { if (m.i <= ate) continue; const q = new Date(m.q * 1000); if (diaDe(q) !== d) { d = diaDe(q); h += `<h4>${nomeDia(q)}</h4>`; } h += `<p class="${m.eu ? 'eu' : ''}" data-i="${m.i}" data-d="${d}">${esc(m.t)}<time>${hora(q)}</time></p>`; }
    if (h) L.insertAdjacentHTML('beforeend', h);
    $('#cvP').innerHTML = M.p.map((x) => `<p class="eu ${x.erro ? 'nao' : 'indo'}">${esc(x.t)}</p>${x.erro ? `<button class="lk" data-act="cvDeNovo" data-v="${x.k}">${x.erro === 'devagar' ? 'Muitas mensagens seguidas. Espere um pouco e toque aqui' : 'Não foi. Toque para mandar de novo'}</button>` : ''}`).join('') + (!M.m.length && !M.p.length ? `<p class="sub">${M.falha ? 'Sem conexão. Tentando de novo.' : M.leu ? 'Nenhuma mensagem ainda. Mande a primeira.' : 'Abrindo a conversa…'}</p>` : M.falha ? '<p class="sub">Sem conexão. Tentando de novo.</p>' : ''); if (junto) this.cvFim();
  },
  cvRecebe(a, M, r) { M.leu = true; M.falha = false; for (const m of r.msgs) if (m.i > M.ult) { M.m.push(m); M.ult = m.i; M.vivo = Date.now(); } if (M.m.length > 300) M.m.splice(0, M.m.length - 300); gente.anota(a, r); this.cvPinta(M); },
  // pergunta a cada 3 segundos; parada há dois minutos, a cada 8
  cvLaco(a, M) {
    clearTimeout(this.cvR); M.vivo = Date.now(); const vez = (this.cvN = {}), passo = async () => {
      if (this.cvN !== vez || !this.cvVale()) return;
      if (!document.hidden && !M.indo) try { const r = await gente.le(a, M.ult); if (this.cvN !== vez) return; this.cvRecebe(a, M, r); } catch (e) { if (this.cvN !== vez) return; if (e.message === 'nao_amigo') return this.cvAcabou(); M.falha = true; this.cvPinta(M); }
      if (this.cvN === vez) this.cvR = setTimeout(passo, Date.now() - M.vivo > 120000 ? 8000 : 3000);
    }; passo();
  },
  cvAcabou() { this.cvN = null; this.toasts([{ kind: 'info', t: 'Vocês não são mais amigos' }]); gente.atualiza(); if (this.cvVale()) this.back(); },
  cvPronta(t) { this.cvManda(t); },
  cvManda(t) { const M = this.cvM; for (const x of M.p) x.erro = ''; M.p.push({ t, k: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10) }); this.cvPinta(M, true); this.cvEnvia(this.cvA, M); },
  cvDeNovo(k) { const M = this.cvM; for (const x of M.p) x.erro = ''; this.cvPinta(M, true); this.cvEnvia(this.cvA, M); },
  // uma de cada vez, na ordem. A marca deixa repetir sem duplicar
  async cvEnvia(a, M) {
    if (M.indo) return; M.indo = true; M.vivo = Date.now();
    while (M.p.length && !M.p[0].erro) { const x = M.p[0]; try { const r = await gente.fala(a, x.t, x.k, M.ult); M.p.shift(); this.cvRecebe(a, M, r); } catch (e) { if (e.message === 'nao_amigo') { M.indo = false; M.p = []; return this.cvM === M && this.cvVale() && this.cvAcabou(); } for (const y of M.p) y.erro = e.message; this.cvPinta(M, true); } }
    M.indo = false;
  },
};
