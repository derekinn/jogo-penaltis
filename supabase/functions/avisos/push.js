// Web Push sem biblioteca: cifra do conteúdo (RFC 8291, aes128gcm) e assinatura de quem manda (VAPID, RFC 8292). Só usa o WebCrypto, então roda igual no Supabase e nos testes.
const S = crypto.subtle, EC = { name: 'ECDH', namedCurve: 'P-256' }, txt = (s) => new TextEncoder().encode(s);
export const de64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const em64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const junta = (...p) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
const hkdf = async (sal, chave, info, n) => new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, await S.importKey('raw', chave, 'HKDF', false, ['deriveBits']), n * 8));

// par e sal só vêm de fora nos testes; de verdade, nascem a cada aviso
export async function cifra(texto, p256dh, auth, par, sal = crypto.getRandomValues(new Uint8Array(16))) {
  par ||= await S.generateKey(EC, true, ['deriveBits']); const dele = de64(p256dh), meu = new Uint8Array(await S.exportKey('raw', par.publicKey));
  const comum = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', dele, EC, false, []) }, par.privateKey, 256));
  const ikm = await hkdf(de64(auth), comum, junta(txt('WebPush: info\0'), dele, meu), 32), cek = await hkdf(sal, ikm, txt('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(sal, ikm, txt('Content-Encoding: nonce\0'), 12);
  const corpo = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, await S.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), junta(txt(texto), new Uint8Array([2]))));
  return junta(sal, new Uint8Array([0, 0, 16, 0, meu.length]), meu, corpo);
}

export async function parNovo() { const p = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), j = await S.exportKey('jwk', p.privateKey); return { pub: em64(await S.exportKey('raw', p.publicKey)), jwk: { kty: j.kty, crv: j.crv, x: j.x, y: j.y, d: j.d } }; }
// vale 12 horas (o limite é 24) e serve para todos os endereços do mesmo servidor
export async function assina(origem, par, contato, agora = Date.now()) {
  const corpo = `${em64(txt('{"typ":"JWT","alg":"ES256"}'))}.${em64(txt(JSON.stringify({ aud: origem, exp: Math.floor(agora / 1000) + 43200, sub: contato })))}`;
  const chave = await S.importKey('jwk', par.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return `vapid t=${corpo}.${em64(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, txt(corpo)))}, k=${par.pub}`;
}

// só os servidores de aviso dos navegadores: um endereço inventado não faz a função bater em outro lugar
export const serve = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && !x.port && !x.username && (['web.push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com'].includes(x.hostname) || /^[a-z0-9-]+\.notify\.windows\.com$/.test(x.hostname)); } catch { return false; } };

// entrega a fila e diz o que saiu e que endereço morreu. O que falhar por outro motivo fica para a próxima vez
export async function entrega(fila, par, contato, busca = fetch) {
  const foi = [], morto = [], falhou = [], passe = {};
  await Promise.all(fila.map(async (a) => {
    try {
      if (!serve(a.endereco)) return morto.push(a.id); const o = new URL(a.endereco).origin;
      const r = await busca(a.endereco, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { authorization: await (passe[o] ||= assina(o, par, contato)), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: String(a.vale), urgency: 'normal' }, body: await cifra(JSON.stringify(a.corpo), a.p256dh, a.auth) });
      await r.body?.cancel(); if (r.status >= 200 && r.status < 300) foi.push(a.id); else if (r.status === 404 || r.status === 410) morto.push(a.id); else falhou.push(`${new URL(a.endereco).hostname} ${r.status}`);
    } catch (e) { falhou.push(e.name); }
  }));
  return { foi, morto, falhou };
}
