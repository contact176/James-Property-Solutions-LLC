// POST /api/quote: instant photo quote for jamespropertysolution.com.
// Flow: same-origin check -> Turnstile -> rate limit -> validate -> store photos -> AI -> price -> save -> owner email.
// Any failure after validation still saves the request for Patrick and tells the customer he will text a price.
import { priceQuote, adminLineItems, PRICING, EXTRA_KEYS } from './pricing.mjs';
import { assessPhotos, VISION_MODEL, VISION_VERSION } from './vision.mjs';

export const LIMITS = Object.freeze({
  maxBodyBytes: 9 * 1024 * 1024,
  maxPhotos: 4,
  maxPhotoBytes: 2 * 1024 * 1024,
  perIpPerHour: 5
});
const OWNER_EMAIL = 'contact@jamespropertysolution.com';
const ADMIN_URL = 'https://jps-quote-worker-turnstile-staging.contact-f52.workers.dev/admin';
const PHONE_DISPLAY = '(463) 465-6704';
const PHONE_SMS = '+14634656704';

const API_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin'
};
const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...API_HEADERS, ...extra } });
const fail = (status, error, extra) => json({ ok: false, error }, status, extra);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function photoType(bytes) {
  const b = bytes;
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: 'image/jpeg', ext: 'jpg' };
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { type: 'image/png', ext: 'png' };
  if (b.length > 12 && String.fromCharCode(...b.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...b.subarray(8, 12)) === 'WEBP') return { type: 'image/webp', ext: 'webp' };
  return null;
}

const clean = (value, max) => (typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max) : '');

export function phoneDigits(value) {
  const d = String(value || '').replace(/\D/g, '');
  const ten = d.length === 11 && d.startsWith('1') ? d.slice(1) : d;
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(ten) ? ten : null;
}

/** Validates the form. Returns { fields } or { error }. */
export async function readForm(request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > LIMITS.maxBodyBytes) return { error: [413, 'Those photos are too large. Try fewer or smaller photos.'] };
  if (!/^multipart\/form-data/i.test(request.headers.get('content-type') || '')) return { error: [415, 'Send the form as multipart/form-data.'] };
  let form;
  try { form = await request.formData(); } catch { return { error: [400, 'The form could not be read. Please try again.'] }; }

  const name = clean(form.get('name'), 80);
  const phone = phoneDigits(form.get('phone'));
  const address = clean(form.get('address'), 200);
  const description = clean(form.get('description'), 1000);
  const requestKey = clean(form.get('request_key'), 64);
  const token = clean(form.get('cf-turnstile-response'), 2048);
  const errors = {};
  if (name.length < 2) errors.name = 'Enter your name.';
  if (!phone) errors.phone = 'Enter a 10-digit US phone number.';
  if (address.length < 5) errors.address = 'Enter the pickup address or at least the street and town.';
  if (!UUID.test(requestKey)) return { error: [400, 'Reload the page and try again.'] };
  if (form.get('consent') !== 'yes') errors.consent = 'Please agree so Patrick can text or call you about this request.';

  const files = form.getAll('photos').filter((f) => typeof f === 'object' && f && typeof f.arrayBuffer === 'function' && f.size > 0);
  const photos = [];
  if (!files.length) errors.photos = 'Add at least one photo of the items.';
  else if (files.length > LIMITS.maxPhotos) errors.photos = `Add up to ${LIMITS.maxPhotos} photos.`;
  else {
    for (const file of files) {
      if (file.size > LIMITS.maxPhotoBytes) { errors.photos = 'One of the photos is too large.'; break; }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const kind = photoType(bytes);
      if (!kind) { errors.photos = 'Photos must be JPG, PNG or WebP images.'; break; }
      photos.push({ bytes, ...kind });
    }
  }
  if (Object.keys(errors).length) return { error: [422, 'Please fix the highlighted fields.', errors] };

  const extras = {};
  for (const key of EXTRA_KEYS) {
    const n = Number(form.get(`extra_${key}`) || 0);
    extras[key] = Number.isSafeInteger(n) && n > 0 ? Math.min(n, 20) : 0;
  }
  return { fields: { name, phone, address, description, requestKey, token, photos, declared: { extras, heavy: form.get('heavy') === 'yes' } } };
}

export async function verifyTurnstile(env, token, ip, fetchImpl = fetch) {
  if (!token) return false;
  const body = new FormData();
  body.set('secret', env.TURNSTILE_SECRET_KEY);
  body.set('response', token);
  if (ip) body.set('remoteip', ip);
  try {
    const res = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, signal: AbortSignal.timeout(8000) });
    const data = await res.json();
    const allowed = String(env.TURNSTILE_HOSTNAMES || '').split(',').map((h) => h.trim()).filter(Boolean);
    return data.success === true && (!allowed.length || allowed.includes(data.hostname)) && (!data.action || data.action === 'quote');
  } catch {
    return false;
  }
}

async function rateLimited(env, ipHash, now) {
  const hour = new Date(now).toISOString().slice(0, 13);
  const row = await env.QUOTES_DB.prepare(
    `INSERT INTO quote_rate_buckets (bucket_key, count, created_at) VALUES (?, 1, ?)
     ON CONFLICT(bucket_key) DO UPDATE SET count = count + 1 RETURNING count`
  ).bind(`instant:${ipHash}:${hour}`, new Date(now).toISOString()).first();
  return Number(row?.count) > LIMITS.perIpPerHour;
}

export function customerResult(id, result) {
  const ref = id.slice(0, 8).toUpperCase();
  if (result.status === 'priced') {
    return {
      ok: true, status: 'priced', ref, display: result.display,
      lines: adminLineItems(result).map((line) => ({ label: line.item, amount: typeof line.price === 'number' ? `$${line.price}` : `$${line.price.replace('–', '–$')}` })),
      sms: `Hi Patrick, I'd like to book quote ${ref} (${result.display}).`
    };
  }
  return {
    ok: true, status: 'review', ref, message: result.message,
    sms: `Hi Patrick, I sent quote request ${ref} with photos.`
  };
}

function ownerEmail(id, f, result, photoCount) {
  const ref = id.slice(0, 8).toUpperCase();
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const headline = result.status === 'priced' ? `Instant price shown: ${result.display}` : `Needs your price: ${result.message}`;
  const lines = adminLineItems(result).map((l) => `<li>${esc(l.item)}: ${esc(l.price)}</li>`).join('');
  const check = (result.unconfirmedExtras || []).map((e) => `${e.label}: photos may show ${e.seen}, customer said ${e.declared}`);
  const phone = `(${f.phone.slice(0, 3)}) ${f.phone.slice(3, 6)}-${f.phone.slice(6)}`;
  return {
    from: OWNER_EMAIL,
    to: OWNER_EMAIL,
    subject: `${result.status === 'priced' ? 'New quote' : 'Price needed'} ${ref}: ${f.name.slice(0, 40)} ${result.status === 'priced' ? result.display : ''}`.trim(),
    html: `<h2>${esc(headline)}</h2>
<p><strong>${esc(f.name)}</strong> &middot; <a href="tel:+1${f.phone}">${phone}</a> &middot; <a href="sms:+1${f.phone}">text</a></p>
<p>${esc(f.address)}</p><p>${esc(f.description || 'No description')}</p>
${lines ? `<ul>${lines}</ul>` : ''}${check.length ? `<p><strong>Check before pickup:</strong> ${esc(check.join('; '))}. Not charged.</p>` : ''}<p>${photoCount} photo(s). Ref ${ref}.</p>
<p><a href="${ADMIN_URL}?quote=${id}">Open in admin</a></p>`,
    text: `${headline}\n${f.name} ${phone}\n${f.address}\n${f.description}\n${check.length ? 'Check before pickup: ' + check.join('; ') + '\n' : ''}Ref ${ref}\n${ADMIN_URL}?quote=${id}`
  };
}

export async function handleQuote(request, env, ctx, { now = Date.now(), fetchImpl = fetch } = {}) {
  const url = new URL(request.url);
  if (request.method !== 'POST') return fail(405, 'Use POST.', { Allow: 'POST' });
  if (request.headers.get('origin') !== url.origin) return fail(403, 'This form only works on jamespropertysolution.com.');
  if (!env.QUOTES_DB || !env.QUOTE_IMAGES || !env.TURNSTILE_SECRET_KEY) {
    return fail(503, `Online quotes are paused. Text photos to ${PHONE_DISPLAY} instead.`);
  }

  const parsed = await readForm(request);
  if (parsed.error) {
    const [status, error, fields] = parsed.error;
    return json({ ok: false, error, fields: fields || {} }, status);
  }
  const f = parsed.fields;
  const ip = request.headers.get('cf-connecting-ip') || '';
  if (!(await verifyTurnstile(env, f.token, ip, fetchImpl))) return fail(403, 'The spam check didn\'t pass. Please try again.');
  const ipHash = await sha256Hex(`${env.RATE_LIMIT_KEY || env.TURNSTILE_SECRET_KEY}:${ip}`);
  if (await rateLimited(env, ipHash, now)) return fail(429, `Too many requests. Text photos to ${PHONE_DISPLAY} instead.`, { 'Retry-After': '3600' });

  // A repeated submit (double tap, retry) returns the first answer.
  const keyHash = await sha256Hex(`instant-quote:${f.requestKey}`);
  const existing = await env.QUOTES_DB.prepare('SELECT id, quote_details FROM quotes WHERE submission_key_hash = ?').bind(keyHash).first();
  if (existing) {
    try { return json(JSON.parse(existing.quote_details).customerResult); } catch { return fail(409, 'This request was already sent.'); }
  }

  const id = crypto.randomUUID();
  const iso = new Date(now).toISOString();
  const keys = [];
  try {
    for (const [i, photo] of f.photos.entries()) {
      const key = `${id}/${i}.${photo.ext}`;
      await env.QUOTE_IMAGES.put(key, photo.bytes, { httpMetadata: { contentType: photo.type } });
      keys.push(key);
    }
  } catch {
    return fail(503, `The photos couldn't be saved. Text them to ${PHONE_DISPLAY} instead.`);
  }

  let assessment = null;
  let visionError = null;
  try {
    assessment = await assessPhotos(env.AI, f.photos, f.description);
  } catch (error) {
    visionError = String(error?.message || error).slice(0, 120);
  }
  const result = assessment ? priceQuote(assessment, f.declared) : priceQuote(null);
  const answer = customerResult(id, result);
  const details = {
    source: 'instant_ai',
    pricingVersion: PRICING.version,
    visionModel: VISION_MODEL,
    visionVersion: VISION_VERSION,
    visionError,
    display: result.display || null,
    total: result.total || null,
    base: result.base || null,
    extras: result.extras || [],
    unconfirmedExtras: result.unconfirmedExtras || [],
    reasons: result.reasons || [],
    estimate: result.estimate || null,
    declared: f.declared,
    line_items: adminLineItems(result),
    customerResult: answer
  };
  const priced = result.status === 'priced';
  try {
    await env.QUOTES_DB.prepare(
      `INSERT INTO quotes (id, client_name, client_phone, client_address, description, photo_keys, vision_result,
        quote_amount, quote_details, status, created_at, phone_verified, verification_method, estimated_truckloads,
        scope_uncertainty, estimator_version, human_check_method, human_checked_at, submission_key_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'none', ?, ?, ?, 'turnstile', ?, ?)`
    ).bind(
      id, f.name, f.phone, f.address, f.description, JSON.stringify(keys), assessment ? JSON.stringify(assessment) : null,
      priced ? result.total.low : null, JSON.stringify(details), priced ? 'quote_sent' : 'pending_review', iso,
      result.estimate ? result.estimate.high : null, priced ? (result.total.low === result.total.high ? 'firm' : 'range') : result.reasons.join(','),
      'instant-ai-v1', iso, keyHash
    ).run();
  } catch {
    // Two taps of the same request can pass the duplicate check together; the database keeps one.
    // The later tap shows the saved answer and removes its own copy of the photos.
    const saved = await env.QUOTES_DB.prepare('SELECT quote_details FROM quotes WHERE submission_key_hash = ?').bind(keyHash).first().catch(() => null);
    if (saved) {
      ctx?.waitUntil?.(Promise.resolve(env.QUOTE_IMAGES.delete?.(keys)).catch(() => {}));
      try { return json(JSON.parse(saved.quote_details).customerResult); } catch { return fail(409, 'This request was already sent.'); }
    }
    return fail(503, `Your request couldn't be saved. Text photos to ${PHONE_DISPLAY} instead.`);
  }

  ctx?.waitUntil?.(notifyOwner(env, id, f, result, keys.length, now));
  return json(answer);
}

export async function notifyOwner(env, id, f, result, photoCount, now = Date.now()) {
  const db = env.QUOTES_DB;
  const iso = new Date(now).toISOString();
  if (!env.EMAIL?.send) {
    await db.prepare("INSERT OR IGNORE INTO quote_owner_notifications (quote_id, status, created_at) VALUES (?, 'unconfigured', ?)").bind(id, iso).run().catch(() => {});
    return;
  }
  try {
    await db.prepare("INSERT OR IGNORE INTO quote_owner_notifications (quote_id, status, created_at, attempted_at) VALUES (?, 'attempting', ?, ?)").bind(id, iso, iso).run();
    const sent = await env.EMAIL.send(ownerEmail(id, f, result, photoCount));
    await db.prepare("UPDATE quote_owner_notifications SET status = 'accepted', accepted_at = ?, provider_message_id = ? WHERE quote_id = ?")
      .bind(new Date().toISOString(), String(sent?.messageId || '').slice(0, 200) || null, id).run();
  } catch (error) {
    await db.prepare("UPDATE quote_owner_notifications SET status = 'failed', error_code = ? WHERE quote_id = ?")
      .bind(String(error?.code || error?.message || 'send_failed').slice(0, 80), id).run().catch(() => {});
  }
}

export { PHONE_SMS, PHONE_DISPLAY };
