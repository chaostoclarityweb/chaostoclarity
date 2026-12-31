/**
 * Contact form handler, POST /api/contact
 * Settings it needs are listed in README.md.
 */

const SITE = 'chaostoclarityllc.com';
const BROOKE = 'brookebloker@chaostoclarityllc.com';
const PHONE = '719.508.3085';
const LICENSED = ['Colorado', 'Iowa', 'Arizona'];

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const line = (s, max) => String(s || '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
const validEmail = (e) => /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/.test(e);

const shell = (inner, foot) => `<!doctype html><html lang="en"><body style="margin:0;padding:0;background:#E5E0D6">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#E5E0D6"><tr><td style="padding:32px 16px;font-family:Helvetica,Arial,sans-serif;color:#2D231F">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;margin:0 auto">
    <tr><td style="background:#1C2A44;border-bottom:4px solid #A03A2B;padding:18px 32px;font:400 20px/1.2 Georgia,'Times New Roman',serif;color:#E5E0D6">Chaos to Clarity</td></tr>
    <tr><td style="background:#FFFFFF;padding:30px 32px 28px">${inner}</td></tr>
    <tr><td style="padding:18px 8px 0;font-size:13px;line-height:1.5;color:#62564E">${foot}</td></tr>
  </table>
</td></tr></table></body></html>`;

const h1 = (t) => `<h1 style="margin:0 0 14px;font:400 27px/1.2 Georgia,'Times New Roman',serif;color:#1C2A44">${t}</h1>`;
const p = (t) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.55">${t}</p>`;

function notifyHtml(d) {
  const row = (label, value) =>
    `<tr><td style="padding:10px 12px 10px 0;border-top:1px solid #D9D2C4;width:30%;color:#62564E">${label}</td><td style="padding:10px 0;border-top:1px solid #D9D2C4">${value}</td></tr>`;
  const inner = `${h1(`A note from ${esc(d.name)}`)}
    <p style="margin:0 0 22px;font-size:14px;color:#62564E">Sent from ${SITE} on ${esc(d.when)}</p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="font-size:16px;line-height:1.45;border-bottom:1px solid #D9D2C4">
      ${row('Email', `<a href="mailto:${esc(d.email)}" style="color:#1C2A44">${esc(d.email)}</a>`)}
      ${row('Phone', d.phone ? `<a href="tel:${esc(d.phone.replace(/[^\d+]/g, ''))}" style="color:#1C2A44">${esc(d.phone)}</a>` : 'Not given')}
      ${row('Lives in', esc(d.state) || 'Not given')}
    </table>
    <p style="margin:24px 0 0;font-size:16px;line-height:1.55;white-space:pre-line">${esc(d.message) || 'No message.'}</p>`;
  return shell(inner, `Hit reply to answer ${esc(d.name)} directly.`);
}

// Kept plain on purpose: other people may see the visitor's inbox.
function confirmCopy(d) {
  return [
    'I got your note, and I’ll get back to you within two business days to find a time to talk.',
    `If you’d rather call, my number is ${PHONE}.`,
    ...(d.state && !LICENSED.includes(d.state)
      ? ['I’m licensed in Colorado, Iowa, and Arizona. If you live somewhere else, I may not be the right person, but I’ll still write back.']
      : []),
  ];
}
const FOOT = 'I don’t watch this inbox around the clock. In an emergency, call 911. You can also call or text 988 any time.';

async function send(env, msg) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify(msg),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}`);
}

export async function onRequestPost({ request, env }) {
  let data;
  try {
    data = await request.json();
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400);
  }
  if (!data || typeof data !== 'object') return json({ ok: false, error: 'bad_request' }, 400);
  if (data.website) return json({ ok: true }); // hidden field that only bots fill in

  const d = {
    name: line(data.name, 120),
    email: line(data.email, 200),
    phone: line(data.phone, 60),
    state: line(data.state, 40),
    message: String(data.message || '').trim().slice(0, 5000),
    when: new Date().toLocaleString('en-US', { timeZone: 'America/Denver', dateStyle: 'full', timeStyle: 'short' }),
  };
  if (!d.name || !validEmail(d.email)) return json({ ok: false, error: 'missing_fields' }, 400);
  if (!env.RESEND_API_KEY || !env.TO_EMAIL || !env.FROM_EMAIL) return json({ ok: false, error: 'not_configured' }, 503);

  // A test run goes to HEALTH_TO instead of Brooke.
  const token = request.headers.get('x-health-token');
  if (token && (!env.HEALTH_TOKEN || !env.HEALTH_TO || token !== env.HEALTH_TOKEN)) return json({ ok: false, error: 'bad_token' }, 403);
  const tag = token ? '[Test] ' : '';

  try {
    await send(env, {
      from: `Chaos to Clarity website <${env.FROM_EMAIL}>`,
      to: [token ? env.HEALTH_TO : env.TO_EMAIL],
      reply_to: d.email,
      subject: `${tag}New website note from ${d.name}`,
      html: notifyHtml(d),
      text: `A note from ${d.name}\n\nEmail: ${d.email}\nPhone: ${d.phone || 'Not given'}\nLives in: ${d.state || 'Not given'}\n\n${d.message || 'No message.'}\n\nSent from ${SITE} on ${d.when}`,
    });
  } catch (err) {
    console.error('Message to Brooke failed:', err.message);
    return json({ ok: false, error: 'send_failed' }, 502);
  }

  // If the confirmation fails, Brooke still has the message.
  try {
    const copy = confirmCopy(d);
    await send(env, {
      from: `Brooke Bloker <${env.FROM_EMAIL}>`,
      to: [token ? env.HEALTH_TO : d.email],
      reply_to: BROOKE,
      subject: `${tag}I got your note`,
      html: shell(`${h1(`Hi ${esc(d.name)},`)}${copy.map((t) => p(t)).join('')}${p('Talk soon,<br>Brooke')}`, FOOT),
      text: `Hi ${d.name},\n\n${copy.join('\n\n')}\n\nTalk soon,\nBrooke\n\n${FOOT}`,
    });
  } catch (err) {
    console.error('Confirmation failed:', err.message);
  }
  return json({ ok: true });
}

export const onRequest = () => json({ ok: false, error: 'method_not_allowed' }, 405);
