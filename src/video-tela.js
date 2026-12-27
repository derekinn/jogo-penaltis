// Compartilhar o replay: botão durante o replay e nas telas de fim, gravação e janela com o vídeo. Entra na interface por Object.assign em ui.js.
import { $ } from './util.js';
import { ehIOS } from './vibra.js';

const aceita = (f) => { try { return !!navigator.canShare?.({ files: [f] }); } catch { return false; } };
export const telaVideo = {
  // nas telas de fim: o melhor gol da partida
  vdBotao() { const s = this.g.ses; return s?.golaco ? `<button class="btn blue" data-act="vdMelhor">Compartilhar ${s.golaco.info.trave ? (s.goals === 1 ? 'o acerto' : 'o melhor acerto') : s.goals === 1 ? 'o gol' : 'o melhor gol'}</button>` : ''; },
  vdRep(t) { const grava = !!this.vd; $('#rep').classList.toggle('grava', grava); $('#hud').classList.toggle('grava', grava); $('#rep strong').textContent = grava ? 'Gravando' : 'Replay'; $('#rep span').textContent = t || (grava ? 'Toque para cancelar' : 'Toque para pular'); $('#rep .btn').hidden = grava; },
  vdGrava() { if (this.vd || this.g.phase !== 'replay') return; this.vd = {}; this.g.gravar(); this.vdRep(); },
  vdMelhor() {
    const g = this.g, m = $('#modal'); if (this.vd || g.phase !== 'over' || !g.ses?.golaco) return; this.vd = { volta: { html: m.innerHTML, cls: m.className, back: this.mBack, din: $('#wallet').hidden } };
    m.hidden = true; this.mBack = null; $('#wallet').hidden = true; $('#hud').hidden = false; g.startReplay(false, g.ses.golaco); g.gravar(); this.vdRep();
  },
  // o replay chegou ao fim: fecha o arquivo e mostra
  async vdFim() {
    const vd = this.vd, g = this.g; if (!vd || vd.fecha) return; vd.fecha = true; this.vdRep('Preparando o vídeo…'); const f = await g.grava.fecha().catch(() => null); if (this.vd !== vd) return; g.paraGravar();
    if (f) { vd.f = f; vd.url = URL.createObjectURL(f); } this.vdMostra(f);
  },
  vdMostra(f) {
    if (!f) return this.modal('<h2>Não gravou</h2><p>Este navegador não deixou gravar o replay. Tente de novo ou abra o jogo em outro navegador.</p><div class="acts"><button class="btn" data-act="vdFecha">Fechar</button></div>', () => this.vdFecha());
    const v = f.type.startsWith('video'), c = aceita(f), n = v ? 'vídeo' : 'foto', url = this.vd.url;
    this.modal(`<h2>Seu replay</h2><div class="vd">${v ? `<video src="${url}" autoplay muted loop playsinline controls></video>` : `<img src="${url}" alt="Foto do lance">`}</div>${v ? '' : '<p>Este navegador não grava vídeo, então aqui vai a foto do lance.</p>'}${ehIOS && c ? `<p class="sub">Para guardar no iPhone, compartilhe e escolha Salvar ${v ? 'Vídeo' : 'Imagem'}.</p>` : ''}<div class="acts">${c ? `<button class="btn" data-act="vdManda">Compartilhar ${n}</button>` : ''}${ehIOS && c ? '' : `<a class="btn ${c ? 'blue' : ''}" href="${url}" download="${f.name}">Salvar ${n}</a>`}<button class="btn alt" data-act="vdFecha">Fechar</button></div><p class="sub" id="vdErro" role="status"></p>`, () => this.vdFecha());
  },
  async vdManda() { const f = this.vd?.f; if (!f) return; try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError' && $('#vdErro')) $('#vdErro').textContent = 'O aparelho não abriu o compartilhamento. Toque de novo.'; } },
  vdFecha() { const vd = this.vd; if (!vd) return; if (vd.url) { $('.vd video')?.pause(); URL.revokeObjectURL(vd.url); } this.vd = null; $('#modal').hidden = true; this.mBack = null; this.vdVolta(vd); },
  // desiste da gravação. No replay normal ele continua passando; no fim de jogo, volta o resultado
  vdCancela() { const vd = this.vd; if (!vd || vd.f || !$('#modal').hidden) return; this.g.grava?.cancela(); this.g.paraGravar(); this.vd = null; if (vd.volta || this.g.rep?.parado) this.vdVolta(vd); else this.vdRep(); },
  vdVolta(vd) {
    this.vdRep(); const g = this.g, v = vd.volta; if (!v) return g.endReplay(); g.voltaFim(); $('#hud').hidden = true; $('#wallet').hidden = v.din; if (g.ses?.kind === 'amigo') return this.amEspera();
    const m = $('#modal'); m.className = v.cls; m.innerHTML = v.html; m.hidden = false; this.mBack = v.back; $('[data-act=vdMelhor]', m)?.focus({ preventScroll: true }); if (g.ses?.kind === 'dia') this.tuDepois();
  },
};
