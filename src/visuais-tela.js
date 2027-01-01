// Visuais salvos: quatro combinações completas do batedor, trocadas com um toque no Vestiário. Ficam em store.s.looks e viajam com o progresso.
// Só o que se vê no jogador entra (recorte, em store.js): nome, pé, goleiro, bola e estádio continuam como estão. Entra na interface por Object.assign em ui.js.
import { store, recorte } from './store.js';
import { sfx } from './audio.js';
import { esc } from './util.js';

export const VAGAS = 4;
const VAZIO = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', igual = (a, b) => !!a && Object.keys(b).every((k) => (a[k] ?? '') === b[k]);

export const telaVisuais = {
  vsLista() { const L = store.s.looks || []; return Array.from({ length: VAGAS }, (_, i) => L[i] || null); },
  // o que a foto e o botão Usar vestem: as peças de agora com as guardadas por cima, para um visual antigo não ficar sem um campo criado depois
  vsVeste(v) { return { ...store.s.equip, ...v }; },
  visuais() {
    const agora = recorte(store.s.equip), L = this.vsLista(), uso = L.findIndex((v) => igual(v, agora));
    return `<div><h3>Visuais salvos</h3><p class="sub">Guarde até quatro combinações completas: rosto, cabelo, uniforme, meião, chuteira e acessórios. Toque na foto para vestir.</p><div class="vis">${L.map((v, i) => {
      if (!v) return `<div class="vz"><button data-act="vsGuarda" data-v="${i}" ${uso >= 0 ? 'disabled' : ''}><b>+</b><span>${uso >= 0 ? 'Vaga livre' : 'Guardar o de agora'}</span></button></div>`;
      const e = this.vsVeste(v), t = this.g.time(e);
      return `<div class="${i === uso ? 'on' : ''}"><button data-act="vsUsa" data-v="${i}" aria-pressed="${i === uso}" aria-label="Vestir o visual ${i + 1}"><img alt="" class="mini" data-mini="corpo:${i}" src="${this.mini.de('corpo', i) || VAZIO}"><span>${esc(t.name || 'Meu time')}<small>${i === uso ? 'Vestindo' : `Visual ${i + 1}`}</small></span></button><p>${i === uso ? '' : `<button data-act="vsGuarda" data-v="${i}">Trocar pelo de agora</button>`}<button data-act="vsApaga" data-v="${i}">Apagar</button></p></div>`;
    }).join('')}</div></div>${this.vsAntes ? '<button class="btn alt" data-act="vsVolta">Desfazer</button>' : ''}${uso < 0 && L.every(Boolean) ? '<p class="sub">O visual de agora não está guardado. Para guardar, troque um dos quatro.</p>' : ''}`;
  },
  // tudo aqui pode ser desfeito: guarda como estava antes de mexer
  vsMuda(f) { this.vsAntes = { looks: this.vsLista(), e: recorte(store.s.equip) }; f(); store.save(); this.shopScreen(); },
  vsGuarda(i) { this.vsMuda(() => { const L = this.vsLista(); L[i] = recorte(store.s.equip); store.s.looks = L; sfx.coin(2); }); },
  vsApaga(i) { this.vsMuda(() => { const L = this.vsLista(); L[i] = null; store.s.looks = L; }); },
  vsPoe(v) { Object.assign(store.s.equip, v); store.vestir(); this.dressed('clube'); this.g.mostra(0, true); },
  vsUsa(i) { const v = this.vsLista()[i]; if (v && !igual(v, recorte(store.s.equip))) this.vsMuda(() => this.vsPoe(v)); },
  vsVolta() { const a = this.vsAntes; if (!a) return; this.vsAntes = null; store.s.looks = a.looks; if (!igual(a.e, recorte(store.s.equip))) this.vsPoe(a.e); store.save(); this.shopScreen(); },
};
