// O passo do jogo: quanto se espera entre um lance e o seguinte. Lance comum anda depressa; a festa inteira fica para o que merece.
// Medido em 31/12/2026: eram quase 4 s parados por cobrança depois de o lance já ter acabado. Entra no motor por Object.assign em game.js.
import { store } from './store.js';

// comemoração que é uma sequência, e não uma pose: no gol que merece festa, a cena espera ela acabar. O segundo número é o gol comum, sem a turma: dá tempo de virar para a câmera
const CENA = { biquinho: [6.8, 1.9] };

export const passoJogo = {
  // lances históricos, estreia e partida ao vivo guardam o tempo antigo: os dois primeiros são espetáculo, e ao vivo os dois aparelhos contam juntos
  pCalmo() { const s = this.ses; return this.aoVivo || !!s?.lance || !!s?.dh || !!s?.est; },
  // o primeiro gol da partida, golaço, lance que decide, virada, comemoração escolhida
  pGrande() { const s = this.ses, k = this.k || {}; return this.grande || !!this.festaId || ['ganha', 'perde', 'ultima', 'recorde', 'dGanha', 'dPerde'].includes(s?.mom) || (this.defTurn ? this.defesaca() : k.goal && (k.big || k.gaveta || k.under || s?.goals === 1)); },
  // segundos com a bola ainda em cena, do fim do lance até o corte de câmera
  pBola(def) { if (this.pulou) return 0; const g = this.k.goal; if (this.pCalmo() || this.pGrande()) return def ? 1 : g ? 1.25 : 1; return def ? (this.done === 'out' ? 0.6 : 0.75) : g ? 0.95 : 0.75; },
  // segundos da reação de quem bateu ou defendeu, depois do corte
  pCena(def) {
    if (this.pulou) return 0; const g = this.k.goal || this.k.serve, minha = this.kmood && this.kmood.id === this.minhaDefesa();
    if (this.pCalmo() || this.pGrande()) return def ? (this.kmood && !this.aoVivo ? (this.kmood.id === 'segura' ? 1.5 : minha ? 3 : 2) : 1.2) : g ? (this.ab && CENA[this.mood?.id]?.[0]) || (this.festaId ? (this.ab ? 4 : 3.6) : this.ab ? 3 : 2.5) : 1.5;
    return def ? (this.done === 'save' ? (minha ? 1.9 : 1.2) : g ? 0.9 : 0.5) : g ? (this.aoVivo ? 0 : CENA[this.mood?.id]?.[1]) || 1.2 : this.done === 'save' ? 0.9 : 0.7;
  },
  // toque na tela com o lance já resolvido: vai direto para a próxima cobrança. A folga evita que o toque da defesa pule a própria defesa
  pPula() {
    if (this.aoVivo) { if (this.phase !== 'result') return false; if (this.t > 0.9) this.after(true); return true; }
    if (this.phase === 'result') { if (this.t > 0.25) { store.s.tutP = Math.max(store.s.tutP || 0, 4); this.after(true); } return true; }
    if ((this.phase === 'fly' || this.phase === 'defFly') && this.done) { if (this.endT > 0.6 && !(this.espR > 0)) this.pulou = true; return true; }
    return false;
  },
};
