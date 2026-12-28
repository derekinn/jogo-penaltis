// Conta: apelido, senha, entrar em outro aparelho. Entram na interface por Object.assign em ui.js. O bloco aparece em Ajustes.
import { gente, arroba, serve } from './gente.js';
import { nuvem } from './nuvem.js';
import { store } from './store.js';
import { setVol, music } from './audio.js';
import { voz } from './voz.js';
import { $, esc } from './util.js';

const ERRO = {
  nao_entrou: 'Apelido ou senha não conferem. Se a conta ainda não tem senha, crie em Ajustes, no aparelho onde você joga.', devagar: 'Muitas tentativas seguidas. Espere uns 15 minutos.', ocupado: 'Esse apelido já tem dono. Tente outro.', invalido: 'O apelido tem de 3 a 15 caracteres: letras sem acento, números e _.',
  curta: 'A senha precisa de pelo menos 8 caracteres.', longa: 'A senha ficou comprida demais. Use até 60 caracteres.', facil: 'Essa senha é fácil de adivinhar. Use outra.', saiu: 'A senha da conta mudou em outro aparelho. Entre de novo.', nao_achei: 'O progresso da nuvem mudou. Feche esta janela e tente de novo.',
};
export const erroConta = (e) => ERRO[e.message] || 'Não deu para falar com a nuvem. Confira a internet e tente de novo.';
export const campoApelido = (v = '') => `<label class="opt"><h3>Apelido</h3><span class="ar"><i>@</i><input id="ctA" name="username" type="text" maxlength="24" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" value="${esc(v)}"></span></label>`;
const campoSenha = (novo) => `<label class="opt"><h3>${novo === 2 ? 'Senha nova' : 'Senha'}</h3><span class="ar"><input id="ctS" name="password" type="password" maxlength="72" autocomplete="${novo ? 'new-password' : 'current-password'}" enterkeyhint="go"><button type="button" data-act="ctMostra" aria-label="Mostrar a senha">Mostrar</button></span></label>`;
const REGRA = '<p class="sub" style="margin:0">De 3 a 15 caracteres: letras sem acento, números e _. É por ele que os amigos acham você.</p>';

export const telaConta = {
  // ───── bloco de Ajustes ─────
  contaBloco() {
    if (!nuvem.ligada) return '<div><h3>Conta</h3><p class="sub" style="margin:0">O progresso fica salvo só neste aparelho. A conta para continuar em outro funciona em golnagaveta.vercel.app.</p></div>';
    const { apelido: a, senha } = gente.d, frase = `<p class="sub" id="nuvem" role="status">${this.nuvemFrase()}</p>${nuvem.conflito ? '<button class="btn" data-act="nuvemEscolhe">Escolher qual fica</button>' : ''}`;
    const B = nuvem.d.saiu ? `<p class="sub">A senha${a ? ` de @${a}` : ' da conta'} mudou em outro aparelho. Entre de novo para voltar a salvar na nuvem. O progresso daqui continua guardado.</p><button class="btn blue" data-act="ctEntra">Entrar</button>`
      : !a ? `<p class="sub">Crie uma conta com apelido e senha para abrir o seu progresso em outro aparelho.</p>${frase}<div class="two"><button class="btn blue" data-act="ctCria">Criar conta</button><button class="btn alt" data-act="ctEntra">Entrar</button></div>`
        : `<output class="cod" id="cod">@${a}</output><p class="sub">${senha ? 'Em outro aparelho, toque em Entrar e use este apelido e a sua senha.' : 'Só falta a senha para abrir o seu progresso em outro aparelho.'}</p>${frase}<div class="two">${senha ? '<button class="btn blue" data-act="ctCria">Trocar senha</button><button class="btn alt" data-act="ctSai">Sair da conta</button>' : '<button class="btn blue" data-act="ctCria">Criar senha</button><button class="btn alt" data-act="ctEntra">Entrar em outra</button>'}</div><button class="lk" data-act="ctApelido">Trocar apelido</button>`;
    return `<div class="nuv"><h3>Conta</h3>${B}</div>`;
  },
  ctMostra(_, b) { const i = $('#ctS'), v = i.type === 'password'; i.type = v ? 'text' : 'password'; b.textContent = v ? 'Esconder' : 'Mostrar'; i.focus(); },
  // janela com formulário: `faz` recebe os campos e devolve um erro escrito, ou nada quando deu certo
  ctForm(html, bot, faz, fim = '') {
    this.modal(`${html[0]}<form id="fct" class="opt">${html[1]}<p class="erro" id="ctE" role="alert"></p><button class="btn" type="submit">${bot}</button></form><div class="acts">${fim}<button class="btn alt" data-act="closeModal">Cancelar</button></div>`, () => this.closeModal()); const f = $('#fct'), i = [$('#ctA'), $('#ctS')].find((x) => x && !x.value); i?.focus({ preventScroll: true });
    f.onsubmit = async (e) => { e.preventDefault(); const b = $('button[type=submit]', f), t = b.textContent; if (b.disabled) return; const d = (x) => { $('#ctE').textContent = x; }; b.disabled = true; b.textContent = 'Só um instante…'; d(''); let r; try { r = await faz(arroba($('#ctA')?.value || ''), $('#ctS')?.value || ''); } catch (x) { r = erroConta(x); } if (f.isConnected && r) { d(r); b.disabled = false; b.textContent = t; } };
  },
  ctCria() {
    const { apelido: a, senha } = gente.d;
    this.ctForm([`<h2>${senha ? 'Trocar senha' : a ? 'Criar senha' : 'Criar conta'}</h2><p>${senha ? 'Os outros aparelhos saem da conta e pedem a senha nova.' : a ? `É a senha de <strong>@${a}</strong>, para entrar em outro aparelho.` : 'Com ela, o seu progresso e os seus amigos abrem em qualquer aparelho.'}</p>`, `${a ? `<input name="username" type="text" autocomplete="username" value="${a}" hidden>` : campoApelido() + REGRA}${campoSenha(senha ? 2 : 1)}<p class="sub" style="margin:0">Pelo menos 8 caracteres. Guarde bem: o jogo não pede e-mail, então senha esquecida não tem recuperação. Num aparelho que está na conta, dá para trocar.</p>`],
      senha ? 'Trocar senha' : a ? 'Criar senha' : 'Criar conta', async (v, s) => {
        if (s.length < 8) return erroConta({ message: 'curta' }); if (!a && !serve(v)) return erroConta({ message: 'invalido' }); if (!a && gente.d.apelido !== v) await gente.apelida(v); await gente.cria(s); const d = gente.d.apelido;
        this.modal(`<h2>${senha ? 'Senha trocada' : 'Conta pronta'}</h2><p>Em outro aparelho, abra Ajustes, toque em Entrar e use <strong>@${d}</strong> com a sua senha.</p><div class="acts"><button class="btn" data-act="ctPronto">Entendi</button></div>`, () => this.ctPronto());
      });
  },
  ctPronto() { this.closeModal(); if (this.stack.length) this.render(); },
  ctApelido() {
    const era = gente.d.apelido; this.ctForm([`<h2>${era ? 'Trocar apelido' : 'Seu apelido'}</h2>${era ? `<p>Os amigos continuam na lista. <strong>@${era}</strong> fica livre para outra pessoa, e você passa a entrar com o novo.</p>` : ''}`, campoApelido() + REGRA], era ? 'Trocar apelido' : 'Criar apelido', async (v) => { if (!serve(v)) return erroConta({ message: 'invalido' }); await gente.apelida(v); this.ctPronto(); });
  },
  ctEntra() {
    this.ctForm(['<h2>Entrar</h2>', campoApelido(nuvem.d.saiu ? gente.d.apelido : '') + campoSenha(0)], 'Entrar', async (v, s) => {
      if (!serve(v) || !s) return erroConta({ message: 'nao_entrou' }); const r = await gente.entra(v, s), box = $('#fct'); if (!box) return void gente.larga(r.codigo);
      const igual = nuvem.d.saiu && gente.d.apelido === r.apelido && store.marca() === nuvem.d.base; if (igual || !store.temProgresso() && !gente.d.apelido) this.escolhido(r, true); else this.escolha(r, true);
    }, '<button class="btn alt" data-act="codigoTenho">Tenho um código antigo</button>');
  },
  ctSai() { this.modal(`<h2>Sair da conta?</h2><p>O progresso fica guardado em <strong>@${gente.d.apelido}</strong>. Este aparelho volta ao zero, e para continuar é só entrar de novo.</p><p class="erro" id="ctE" role="alert"></p><div class="acts"><button class="btn blue" data-act="closeModal">Ficar na conta</button><button class="btn alt" data-act="ctSaiSim">Sair</button></div>`, () => this.closeModal()); },
  // só sai depois de o progresso subir: do contrário o que falta se perderia
  async ctSaiSim(_, b) {
    b.disabled = true; b.textContent = 'Salvando na nuvem…'; store.flush(); await nuvem.sincronizar(); if (nuvem.pendente() && !nuvem.conflito) await nuvem.sincronizar(); if (!b.isConnected) return;
    if (nuvem.pendente() || nuvem.conflito || nuvem.d.saiu) { b.disabled = false; b.textContent = 'Sair'; $('#ctE').textContent = nuvem.conflito ? 'Há dois progressos diferentes. Escolha qual fica antes de sair.' : 'O progresso ainda não subiu para a nuvem. Tente de novo com internet.'; return; }
    const c = nuvem.d.codigo; gente.larga(c); this.zera(false); this.toasts([{ kind: 'info', t: 'Você saiu da conta' }]);
  },
  zera(nuv) { gente.esquece(); nuvem.soltar(nuv); store.reset(); this.closeModal(); this.recarregar(); setVol(store.s.set); music.set(store.s.set.musicOn); voz.liga(store.s.set.voz); this.setScreen(); },
};
