// Ping giornaliero a Supabase per evitare che il progetto gratuito vada in pausa.
// Viene chiamato in automatico da Vercel ogni giorno (vedi vercel.json).
// Puoi provarlo anche a mano aprendo: https://<tuo-sito>.vercel.app/api/keepalive
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://tdbbexywopyoxmimyinf.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_publishable_LAh0LE31GmEdp1Nnze-23A_XrA_pt-h';

module.exports = async (req, res) => {
  const started = Date.now();
  try {
    const r = await fetch(SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/rpc/cdom_status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY },
      body: '{}'
    });
    const body = await r.text();
    const ok = r.ok;
    res.setHeader('Cache-Control', 'no-store');
    res.status(ok ? 200 : 502).json({
      ok,
      supabase_status: r.status,
      risposta: ok ? JSON.parse(body) : body.slice(0, 200),
      ms: Date.now() - started,
      ora: new Date().toISOString()
    });
  } catch (e) {
    res.status(502).json({ ok: false, errore: String(e && e.message || e), ora: new Date().toISOString() });
  }
};
