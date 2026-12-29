const { randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');
const Ajv = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
const { parsePhoneNumberFromString } = require('libphonenumber-js/max');
const contract = require('../../../contracts/identity.openapi.json');
const ajv = new Ajv({ strict: false, allErrors: true }); addFormats(ajv); ajv.addFormat('password', true);
ajv.addSchema({ $id: 'identity-extra', components: contract.components });
const validators = new Map();
function valid(name, value) {
  if (!validators.has(name)) validators.set(name, ajv.compile({ $ref: `identity-extra#/components/schemas/${name}` }));
  return validators.get(name)(value);
}
const random = () => randomBytes(32).toString('hex');
const providers = ['google', 'facebook', 'x'];
const origins = { google: 'https://accounts.google.com/o/oauth2/v2/auth', facebook: 'https://www.facebook.com/dialog/oauth', x: 'https://x.com/i/oauth2/authorize' };
const samePassword = (body) => body.password === body.password_confirmation;
const empty = (body) => body && typeof body === 'object' && !Array.isArray(body) && !Object.keys(body).length;

/** Local-only faithful subset. Proof delivery is inspectable only through /__mock/identity/mailbox. */
async function handleIdentityExtra({ req, res, url, body, session, context, send, problem, rotate, versioned }) {
  const path = url.pathname, method = req.method;
  // Simulate opening the latest delivery in a controlled mailbox. No signed links in mock data.
  if (versioned && method === 'POST' && (path === '/__mock/identity/open-verification' || path === '/api/v1/auth/email/verify')) {
    const account = context.users.get(session.userId);
    if (!empty(body)) { problem(422, 'validation'); return true; }
    if (path === '/__mock/identity/open-verification') {
      if (!session.delivery) { problem(404, 'missing_delivery'); return true; }
      session.emailIntent = session.delivery;
    } else {
      if (!account || account.deleted) { problem(401, 'unauthenticated'); return true; }
      const intent = session.emailIntent;
      if (!intent || intent !== account.delivery || intent.email !== account.account.email || intent.expires < Date.now()) {
        problem(403, 'verification_denied'); return true;
      }
      account.account.email_verified = true;
    }
    res.setHeader('Referrer-Policy', 'no-referrer');
    send(204); return true;
  }
  const relevant = path.startsWith('/api/v1/auth/social/') || path.startsWith('/api/v1/users/me/social-accounts') || path.startsWith('/api/v1/auth/sessions') ||
    ['/api/v1/auth/password/confirm','/api/v1/auth/password','/api/v1/auth/password/recovery','/api/v1/auth/password/reset','/api/v1/auth/account/restoration','/api/v1/auth/account/restore','/api/v1/auth/email/verification-notification','/api/v1/users/me','/api/v1/users/me/email'].includes(path) || path.startsWith('/api/v1/users/me/phones') || path === '/__mock/identity/mailbox';
  if (!relevant) return false;
  context.identityExtra ??= { oauth: new Map(), proofs: new Map(), mailbox: [], nextPhone: 1, nextSocial: 1 };
  const extra = context.identityExtra;
  const user = context.users.get(session?.userId);
  const fail = (status, code, errors) => { problem(status, code, errors); return true; };
  const ok = (status, data) => { send(status, data); return true; };
  const recent = () => user && session.confirmedAt && Date.now() - session.confirmedAt < 900000;
  const clearProofs = (id) => {
    for (const [key, item] of extra.proofs) if (item.userId === id) extra.proofs.delete(key);
  };
  const revoke = () => {
    clearProofs(session.userId);
    for (const [key, item] of context.sessions) if (item.userId === session.userId) context.sessions.delete(key);
    rotate();
  };
  const check = (name) => valid(name, body);
  const page = (data) => {
    const current = Number(url.searchParams.get('page') || 1), perPage = Number(url.searchParams.get('per_page') || 20);
    if (!Number.isSafeInteger(current) || current < 1 || !Number.isSafeInteger(perPage) || perPage < 1 || perPage > 100 || [...url.searchParams.keys()].some((key) => !['page','per_page'].includes(key))) return fail(422, 'validation');
    return ok(200, { data: data.slice((current - 1) * perPage, current * perPage), meta: { current_page: current, per_page: perPage, total: data.length } });
  };
  if (path === '/__mock/identity/mailbox' && method === 'GET') return ok(200, { data: extra.mailbox.filter((entry) => entry.session === session).map(({ kind, email, token }) => ({ kind, email, token })) });
  const start = path.match(/^\/api\/v1\/(auth\/social|users\/me\/social-accounts)\/(google|facebook|x)\/(authorization|confirmation|restoration)$/);
  if (start && method === 'POST') {
    if (!empty(body)) return fail(422, 'validation');
    const provider = start[2], purpose = start[1].startsWith('users') ? 'link' : start[3] === 'confirmation' ? 'confirm' : start[3] === 'restoration' ? 'restore' : 'login';
    if ((purpose === 'login' || purpose === 'restore') && user) return fail(409, 'guest_required');
    if ((purpose === 'link' || purpose === 'confirm') && !user) return fail(401, 'unauthenticated');
    if (purpose === 'link' && !recent()) return fail(423, 'confirmation_required');
    if (purpose === 'confirm' && !(user.socialAccounts || []).some((entry) => entry.provider === provider)) return fail(409, 'social_method_unavailable');
    const state = random(); extra.oauth.set(state, { provider, purpose, session, userId: session.userId, expires: Date.now() + 600000 });
    const authorization = new URL(origins[provider]); authorization.searchParams.set('state', state); authorization.searchParams.set('client_id', 'naturally-local-mock');
    authorization.searchParams.set('redirect_uri', `http://${req.headers.host}/api/v1/auth/social/${provider}/callback`);
    return ok(200, { data: { authorization_url: authorization.toString() } });
  }
  const callback = path.match(/^\/api\/v1\/auth\/social\/(google|facebook|x)\/callback$/);
  if (callback && method === 'GET') {
    const state = url.searchParams.get('state'), flow = extra.oauth.get(state); extra.oauth.delete(state);
    const validFlow = flow && flow.session === session && flow.provider === callback[1] && flow.expires >= Date.now();
    const rejectCallback = (status, code, cancelled = false) => {
      if (!versioned || req.headers['sec-fetch-mode'] !== 'navigate' || req.headers['sec-fetch-dest'] !== 'document') return fail(status, code);
      const destination = cancelled && ['link','confirm'].includes(flow.purpose) ? '/settings/security' : '/auth/complete';
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.setHeader('Location', destination + '?result=' + (cancelled ? 'cancelled' : status === 409 ? 'conflict' : 'invalid'));
      return ok(303);
    };
    if (!validFlow || url.searchParams.has('error') || !url.searchParams.get('code')) {
      const cancelled = validFlow && url.searchParams.get('error') === 'access_denied' && !url.searchParams.has('code');
      return rejectCallback(401, 'oauth_denied', cancelled);
    }
    const provider = callback[1]; const existing = [...context.users.values()].find((entry) => (entry.socialAccounts || []).some((account) => account.provider === provider && account.subject === 'mock-subject'));
    let destination = '/auth/complete';
    if (flow.purpose === 'confirm') {
      if (!user || existing !== user) return rejectCallback(401, 'oauth_denied');
      session.confirmedAt = Date.now();
      session.confirmedProvider = provider;
      destination = '/settings/security';
    }
    else if (flow.purpose === 'link') {
      if (existing && existing !== user) return rejectCallback(409, 'social_conflict');
      user.socialAccounts ??= [];
      if (!user.socialAccounts.some((entry) => entry.provider === provider)) user.socialAccounts.push({ id: extra.nextSocial++, provider, linked_at: new Date().toISOString(), subject: 'mock-subject' });
      destination = '/settings/security';
    } else if (existing) {
      if (flow.purpose === 'restore') {
        if (!existing.deleted || existing.digest) return rejectCallback(409, 'restoration_unavailable');
        clearProofs(existing.account.id);
        existing.deleted = false;
      } else if (existing.deleted) return rejectCallback(409, 'account_deleted');
      rotate(existing.account.id);
    } else {
      if (flow.purpose === 'restore') return rejectCallback(401, 'oauth_denied');
      session.pendingSocial = { provider, email: provider === 'x' ? null : `${provider}@example.test`, email_verified: provider === 'google', subject: 'mock-subject' };
      destination = '/auth/social/complete';
    }
    res.statusCode = 303; res.setHeader('Location', destination); res.end(); return true;
  }
  if (path.startsWith('/api/v1/auth/social/registration')) {
    if (user) return fail(409, 'guest_required');
    const pending = session?.pendingSocial;
    if (!pending) return fail(401, 'pending_registration_required');
    if (path === '/api/v1/auth/social/registration' && method === 'GET') return ok(200, {
      data: { provider: pending.provider, email: pending.verifiedEmail ?? pending.email, email_verified: Boolean(pending.verifiedEmail) || pending.email_verified },
    });
    if (path === '/api/v1/auth/social/registration' && method === 'DELETE') { if (!empty(body)) return fail(422, 'validation'); rotate(); return ok(204); }
    if (path === '/api/v1/auth/social/registration/email' && method === 'POST') {
      if (!check('MailboxEmailInput')) return fail(422, 'validation'); const token = random();
      extra.proofs.set(token, { kind: 'mailbox', email: body.email, session, expires: Date.now() + 900000 }); extra.mailbox.push({ kind: 'mailbox', email: body.email, token, session }); return ok(202);
    }
    if (path === '/api/v1/auth/social/registration/email/verify' && method === 'POST') {
      const proof = extra.proofs.get(body.token);
      if (!check('MailboxVerificationInput') || !proof || proof.kind !== 'mailbox' || proof.session !== session || proof.expires < Date.now()) return fail(401, 'mailbox_proof_invalid');
      extra.proofs.delete(body.token); pending.verifiedEmail = proof.email; return ok(204);
    }
    if (path === '/api/v1/auth/social/registration' && method === 'POST') {
      if (!check('SocialRegistrationInput') || !body.name.trim() || !/^[a-zA-Z0-9]+(?:[._][a-zA-Z0-9]+)?$/.test(body.username)) return fail(422, 'validation');
      if ([...context.users.values()].some((entry) => entry.account.email.toLowerCase() === body.email.toLowerCase() || entry.account.username.toLowerCase() === body.username.toLowerCase())) return fail(409, 'account_conflict');
      if (!(pending.email_verified && pending.email === body.email) && pending.verifiedEmail !== body.email) return fail(422, 'mailbox_proof_required');
      const id = context.nextId++; context.users.set(id, { account: { id, name: body.name.trim(), username: body.username, email: body.email, email_verified: true, birthday: null }, digest: null, salt: null, socialAccounts: [{ id: extra.nextSocial++, provider: pending.provider, subject: pending.subject, linked_at: new Date().toISOString() }] }); rotate(id); return ok(201, { data: { id } });
    }
  }
  if (['/api/v1/auth/password/recovery','/api/v1/auth/account/restoration'].includes(path) && method === 'POST') {
    if (user) return fail(409, 'guest_required'); if (!check('Recovery')) return fail(422, 'validation');
    const email = body.email.toLowerCase();
    const account = [...context.users.values()].find((entry) => entry.account.email.toLowerCase() === email);
    const restoring = path.endsWith('/restoration');
    if (account?.digest && Boolean(account.deleted) === restoring) {
      const token = random(), kind = restoring ? 'restoration' : 'recovery';
      extra.proofs.set(token, { kind, email, userId: account.account.id, expires: Date.now() + 900000 });
      extra.mailbox.push({ kind, email, token, session });
    }
    return ok(202);
  }
  if (['/api/v1/auth/password/reset','/api/v1/auth/account/restore'].includes(path) && method === 'POST') {
    if (user) return fail(409, 'guest_required'); const kind = path.endsWith('/restore') ? 'restoration' : 'recovery', proof = extra.proofs.get(body.token);
    const owner = context.users.get(proof?.userId);
    if (!check('Reset') || !samePassword(body) || !proof || proof.kind !== kind ||
        proof.email !== body.email.toLowerCase() || proof.expires <= Date.now() ||
        !owner?.digest || owner.account.email.toLowerCase() !== proof.email ||
        Boolean(owner.deleted) !== (kind === 'restoration')) return fail(422, 'invalid_proof');
    clearProofs(proof.userId);
    owner.salt = random(); owner.digest = scryptSync(body.password, owner.salt, 32); owner.deleted = false;
    for (const [key, item] of context.sessions) if (item.userId === proof.userId) context.sessions.delete(key); rotate(); return ok(204);
  }
  if (!user || user.deleted) return fail(401, 'unauthenticated');
  user.phones ??= []; user.socialAccounts ??= [];
  if (path === '/api/v1/auth/password/confirm' && method === 'POST') {
    if (!check('Confirmation') || !user.digest || !timingSafeEqual(scryptSync(body.password, user.salt, 32), user.digest)) return fail(422, 'invalid_credentials');
    session.confirmedAt = Date.now(); delete session.confirmedProvider; return ok(204);
  }
  if (path === '/api/v1/auth/email/verification-notification' && method === 'POST') {
    if (!empty(body)) return fail(422, 'validation');
    if (versioned && !user.account.email_verified) {
      user.delivery = { email: user.account.email, expires: Date.now() + 3600000 };
      session.delivery = user.delivery;
    }
    return ok(202);
  }
  if (path === '/api/v1/auth/sessions' && method === 'GET') {
    const data = []; for (const item of context.sessions.values()) if (item.userId === session.userId) { item.reference ??= random(); data.push({ reference: item.reference, last_seen_at: new Date().toISOString(), current: item === session }); }
    return page(data);
  }
  if (path === '/api/v1/users/me/social-accounts' && method === 'GET') return page(user.socialAccounts.map(({ id, provider, linked_at }) => ({ id, provider, linked_at })));
  if (path === '/api/v1/users/me/phones' && method === 'GET') return ok(200, { data: user.phones });
  if (!recent()) return fail(423, 'confirmation_required');
  if (path === '/api/v1/auth/password' && ['POST','PUT'].includes(method)) {
    if (!check('PasswordChange') || !samePassword(body)) return fail(422, 'password_unavailable');
    if (method === 'POST') {
      if (!user.socialAccounts.some((entry) => entry.provider === session.confirmedProvider)) return fail(401, 'unauthenticated');
      if (user.digest || !user.account.email_verified) return fail(409, 'password_unavailable');
    }
    user.salt = random(); user.digest = scryptSync(body.password, user.salt, 32); revoke(); return ok(204);
  }
  if (path === '/api/v1/users/me/email' && method === 'PUT') {
    if (!check('EmailChange')) return fail(422, 'validation');
    if (body.email !== user.account.email) { if ([...context.users.values()].some((entry) => entry.account.email === body.email)) return fail(422, 'email_unavailable'); user.account.email = body.email; user.account.email_verified = false; revoke(); } return ok(204);
  }
  if (path === '/api/v1/users/me' && method === 'PATCH') {
    if (!check('ProfilePatch')) return fail(422, 'validation');
    if (body.username && ([...context.users.values()].some((entry) => entry !== user && entry.account.username === body.username) || !/^[a-zA-Z0-9]+(?:[._][a-zA-Z0-9]+)?$/.test(body.username))) return fail(422, 'profile_unavailable');
    if (body.birthday) { const born = new Date(body.birthday), now = new Date(); const maximum = new Date(Date.UTC(now.getUTCFullYear() - 7, now.getUTCMonth(), now.getUTCDate())); if (born <= new Date('1920-01-01') || born > maximum) return fail(422, 'profile_unavailable'); }
    Object.assign(user.account, body); return ok(204);
  }
  if (path === '/api/v1/users/me' && method === 'DELETE') { if (!empty(body)) return fail(422, 'validation'); user.deleted = true; revoke(); return ok(204); }
  if (path.startsWith('/api/v1/auth/sessions/') && method === 'DELETE') {
    if (!empty(body)) return fail(422, 'validation'); const reference = path.split('/').pop();
    if (reference === 'others') { for (const [key, item] of context.sessions) if (item.userId === session.userId && item !== session) context.sessions.delete(key); return ok(204); }
    const found = [...context.sessions].find(([, item]) => item.userId === session.userId && item.reference === reference); if (!found) return fail(404, 'session_missing');
    context.sessions.delete(found[0]); if (found[1] === session) rotate(); return ok(204);
  }
  const social = path.match(/^\/api\/v1\/users\/me\/social-accounts\/(\d+)$/);
  if (social && method === 'DELETE') {
    if (!empty(body)) return fail(422, 'validation'); const index = user.socialAccounts.findIndex((entry) => entry.id === Number(social[1]));
    if (index < 0) return fail(404, 'social_account_missing'); if (!user.digest && user.socialAccounts.length === 1) return fail(409, 'last_login_method');
    user.socialAccounts.splice(index, 1); return ok(204);
  }
  if (path === '/api/v1/users/me/phones' && method === 'POST') {
    if (!check('PhoneContactInput') || user.phones.length >= 2 || (!user.phones.length && !body.main) || user.phones.some((entry) => entry.number === body.number)) return fail(422, 'phone_unavailable');
    const parsed = parsePhoneNumberFromString(body.number);
    if (!parsed || !parsed.isValid() || parsed.country !== body.country_code.toUpperCase() || !['MOBILE', 'FIXED_LINE_OR_MOBILE'].includes(parsed.getType())) return fail(422, 'phone_unavailable');
    if (body.main) user.phones.forEach((entry) => { entry.main = false; }); const phone = { id: extra.nextPhone++, ...body, country_code: body.country_code.toUpperCase() }; user.phones.push(phone); return ok(201, { data: phone });
  }
  const phone = path.match(/^\/api\/v1\/users\/me\/phones\/(\d+)$/);
  if (phone && ['PATCH','DELETE'].includes(method)) {
    const index = user.phones.findIndex((entry) => entry.id === Number(phone[1])); if (index < 0) return fail(404, 'phone_missing');
    if (method === 'DELETE') { if (!empty(body)) return fail(422, 'validation'); const wasMain = user.phones[index].main; user.phones.splice(index, 1); if (wasMain && user.phones.length) user.phones[0].main = true; return ok(204); }
    if (!check('PhoneContactPatch') || (body.main === false && user.phones[index].main)) return fail(422, 'phone_unavailable');
    if (body.main) user.phones.forEach((entry) => { entry.main = false; }); Object.assign(user.phones[index], body); return ok(200, { data: user.phones[index] });
  }
  return false;
}
module.exports = { handleIdentityExtra };
