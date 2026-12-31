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

const SERIF = "Georgia,'Times New Roman',serif";
const SANS = 'Helvetica,Arial,sans-serif';

// The images live in /assets/email. Everything still reads fine with images turned off.
const shell = (origin, preview, inner, foot) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head><body style="margin:0;padding:0;background:#E5E0D6">
<div style="display:none;max-height:0;overflow:hidden">${preview}</div>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#E5E0D6"><tr><td align="center" style="padding:32px 14px">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:580px;text-align:left;font-family:${SANS};color:#2D231F">
    <tr><td style="background:#1C2A44;padding:24px 32px 20px"><img src="${origin}/assets/email/wordmark.png" width="173" alt="Chaos to Clarity" style="display:block;border:0;font:400 24px/1.2 ${SERIF};color:#E5E0D6"></td></tr>
    <tr><td style="background:#A03A2B;font-size:0;line-height:0"><img src="${origin}/assets/email/rug.jpg" width="580" alt="" style="display:block;width:100%;height:auto;border:0"></td></tr>
    <tr><td style="background:#FFFFFF;padding:36px 32px 32px">${inner}</td></tr>
    <tr><td style="padding:20px 32px 0;font-size:13px;line-height:1.55;color:#62564E">${foot}</td></tr>
  </table>
</td></tr></table></body></html>`;

const h1 = (t) => `<h1 style="margin:0 0 14px;font:400 32px/1.12 ${SERIF};letter-spacing:-.01em;color:#1C2A44">${t}</h1>`;
const p = (t) => `<p style="margin:0 0 16px;font-size:16.5px;line-height:1.6">${t}</p>`;

function notifyHtml(d, origin) {
  const row = (label, value) =>
    `<tr><td style="padding:11px 14px 11px 0;border-top:1px solid #D9D2C4;width:84px;font-size:14px;color:#62564E;vertical-align:top">${label}</td><td style="padding:11px 0;border-top:1px solid #D9D2C4;word-break:break-word">${value}</td></tr>`;
  const link = 'color:#1C2A44;text-decoration:underline';
  const tel = d.phone.replace(/[^\d+]/g, '');
  const inner = `${h1(`${esc(d.name)} sent you a note.`)}
    <p style="margin:0 0 26px;font-size:14px;color:#62564E">${esc(d.when)}</p>
    <div style="margin:0 0 28px;padding:2px 0 2px 18px;border-left:3px solid #C99236;font:400 19px/1.5 ${SERIF};white-space:pre-line">${esc(d.message) || 'No message, only their details.'}</div>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="font-size:16px;line-height:1.45;border-bottom:1px solid #D9D2C4">
      ${row('Email', `<a href="mailto:${esc(d.email)}" style="${link}">${esc(d.email)}</a>`)}
      ${row('Phone', d.phone ? `<a href="tel:${esc(tel)}" style="${link}">${esc(d.phone)}</a>` : 'Not given')}
      ${row('Lives in', esc(d.state) || 'Not given')}
    </table>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:28px"><tr><td style="background:#A03A2B"><a href="mailto:${esc(d.email)}?subject=${encodeURIComponent('Re: your note')}" style="display:inline-block;padding:14px 22px;font-size:16px;color:#FFFFFF;text-decoration:none">Write back to ${esc(d.name)}</a></td></tr></table>`;
  return shell(origin, `Lives in: ${esc(d.state) || 'not given'}`, inner, `Sent from the contact form on ${SITE}. You can also just hit reply.`);
}

function confirmHtml(d, copy, origin) {
  const inner = `${h1(`Got it, ${esc(d.name)}.`)}${copy.map((t) => p(t)).join('')}
    <p style="margin:26px 0 0;font-size:16.5px;line-height:1.6">Talk soon,</p>
    <img src="${origin}/assets/email/signature.png" width="150" alt="Brooke" style="display:block;margin:4px 0 0;border:0;font:400 24px/1.3 ${SERIF};color:#2D231F">`;
  return shell(origin, 'I’ll get back to you within two business days.', inner, FOOT);
}

// Kept plain on purpose: other people may see the visitor's inbox.
function confirmCopy(d) {
  return [
    'Your note reached me, and I’ll get back to you within two business days to find a time to talk.',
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

  const { origin } = new URL(request.url);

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
      html: notifyHtml(d, origin),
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
      html: confirmHtml(d, copy, origin),
      text: `Got it, ${d.name}.\n\n${copy.join('\n\n')}\n\nTalk soon,\nBrooke\n\n${FOOT}`,
    });
  } catch (err) {
    console.error('Confirmation failed:', err.message);
  }
  return json({ ok: true });
}

export const onRequest = () => json({ ok: false, error: 'method_not_allowed' }, 405);
