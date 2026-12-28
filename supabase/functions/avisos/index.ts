// Entrega os avisos que estão na fila. Quem chama é o banco, a cada minuto e só quando há algo (private.avisos_chama), com a senha que só ele conhece: por isso verify_jwt fica desligado.
import { entrega, parNovo } from './push.js';

const URL_ = Deno.env.get('SUPABASE_URL')!, NOVAS = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
const CHAVE: string = NOVAS.default || Object.values(NOVAS)[0] || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
async function banco(f: string, b: unknown) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: CHAVE, 'content-type': 'application/json', ...(CHAVE.startsWith('eyJ') ? { authorization: `Bearer ${CHAVE}` } : {}) }, body: JSON.stringify(b) });
  if (!r.ok) throw new Error(`${f}: ${r.status}`); return await r.json();
}

Deno.serve(async (req) => {
  const p_senha = req.headers.get('x-avisos') || ''; if (req.method !== 'POST' || !/^[0-9a-f]{64}$/.test(p_senha)) return new Response(null, { status: 401 });
  try {
    let r = await banco('avisos_pega', { p_senha }); if (r.erro) return new Response(null, { status: 401 });
    if (!r.par) r = await banco('avisos_pega', { p_senha, p_par: await parNovo() });   // primeira vez: o par nasce aqui e fica só no banco
    if (!r.fila.length) return Response.json({ foi: 0 });
    const e = await entrega(r.fila, r.par, 'https://golnagaveta.vercel.app'); await banco('avisos_fim', { p_senha, p_foi: e.foi, p_morto: e.morto });
    if (e.falhou.length) console.warn('não saíram:', e.falhou.join(', ')); return Response.json({ foi: e.foi.length, morto: e.morto.length, falhou: e.falhou.length });
  } catch (e) { console.error(String(e)); return new Response(null, { status: 500 }); }
});
