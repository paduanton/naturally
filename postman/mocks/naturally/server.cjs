const http = require('node:http');
const { randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');
const Ajv = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
const contract = require('../../../contracts/identity.openapi.json');
const { handleIdentityExtra } = require('./identity-extra.cjs');
const { handleContent } = require('./content.cjs');

const ajv = new Ajv({ strict: false, allErrors: true, validateFormats: true });
addFormats(ajv);
ajv.addFormat('password', true);
ajv.addSchema({ $id: 'identity', components: contract.components });
const schema = (name) => ajv.compile({ $ref: `identity#/components/schemas/${name}` });
const validateLogin = schema('Login');
const validateRegistration = schema('Register');
const validateAccount = schema('Account');
const validateProblem = schema('Problem');
const token = () => randomBytes(32).toString('hex');
const empty = (body) => body && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length === 0;

function createMock({ origin = 'http://localhost:4200' } = {}) {
  const contexts = new Map();
  return http.createServer(async (req, res) => {
    const correlation = randomBytes(16).toString('hex');
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('X-Request-ID', correlation);
    const send = (status, data) => {
      if (status >= 400 && !validateProblem(data)) throw new Error('Mock Problem response violates contract');
      res.statusCode = status;
      if (data === undefined) return res.end();
      res.setHeader('Content-Type', status >= 400 ? 'application/problem+json' : 'application/json');
      res.end(JSON.stringify(data));
    };
    const problem = (status, code, errors) => send(status, {
      type: 'about:blank', title: 'Request could not be completed', status, code, correlation_id: correlation,
      ...(errors ? { errors } : {}),
    });
    try {
      const url = new URL(req.url, origin);
      const expected = new URL(origin);
      const callbackPath = /^\/api\/v1\/auth\/social\/(google|facebook|x)\/callback$/.test(url.pathname) || /^\/api\/v1\/auth\/email\/verify\/[^/]+\/[^/]+$/.test(url.pathname);
      const callbackNavigation = req.method === 'GET' && callbackPath && req.headers.origin === undefined && req.headers['sec-fetch-mode'] === 'navigate' && req.headers['sec-fetch-dest'] === 'document';
      if (req.headers.host !== expected.host || (req.headers.origin !== undefined && req.headers.origin !== origin) || (req.headers['sec-fetch-site'] === 'cross-site' && !callbackNavigation)) return problem(403, 'browser_origin');
      const contextId = String(req.headers['x-mock-session'] || 'development');
      if (!contexts.has(contextId)) contexts.set(contextId, { sessions: new Map(), users: new Map(), nextId: 1 });
      const context = contexts.get(contextId);
      const versioned = req.headers['x-mock-identity'] === 'versioned';
      const cookies = Object.fromEntries(String(req.headers.cookie || '').split(';').filter((item) => item.includes('=')).map((item) => {
        const index = item.indexOf('='); return [item.slice(0, index).trim(), decodeURIComponent(item.slice(index + 1))];
      }));
      let sessionId = cookies.naturally_session;
      let session = context.sessions.get(sessionId);
      const secure = expected.protocol === 'https:' ? '; Secure' : '';
      const setCookies = () => res.setHeader('Set-Cookie', [
        `naturally_session=${sessionId}; Path=/; HttpOnly; SameSite=Lax${secure}`,
        `XSRF-TOKEN=${encodeURIComponent(session.csrf)}; Path=/; SameSite=Lax${secure}`,
      ]);
      const rotate = (userId = null) => {
        context.sessions.delete(sessionId); sessionId = token(); session = { csrf: token(), userId };
        context.sessions.set(sessionId, session); setCookies();
      };
      const writing = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
      let body = {};
      if (writing) {
        if (url.search) return problem(400, 'unexpected_query');
        if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return problem(415, 'json_required');
        if (req.body !== undefined) body = req.body;
        else {
          // Match the local gateway for recipe bodies and images. Keep small limits for identity.
          const recipeWrite = /^\/api\/v1\/recipes(?:\/[1-9]\d*(?:\/(?:ingredients|instructions|tags))?)?$/.test(url.pathname);
          const limit = recipeWrite || /\/images(?:\/\d+)?$/.test(url.pathname) ? 6 * 1024 * 1024 : 16384;
          const chunks = [];
          let bytes = 0;
          for await (const chunk of req) {
            bytes += chunk.length;
            if (bytes > limit) return problem(413, 'body_too_large');
            chunks.push(chunk);
          }
          const raw = Buffer.concat(chunks).toString('utf8');
          if (versioned && url.pathname === '/api/v1/auth/email/verify' && !raw) return problem(400, 'malformed_json');
          try { body = JSON.parse(raw || '{}'); } catch { return problem(400, 'malformed_json'); }
        }
        if (!body || typeof body !== 'object' || Array.isArray(body)) return problem(422, 'validation', { body: ['Invalid payload.'] });
      }
      // Test controls exist only in this loopback mock, outside /api/v1.
      if (req.method === 'POST' && url.pathname === '/__mock/reset') { contexts.delete(contextId); return send(204); }
      if (req.method === 'POST' && url.pathname === '/__mock/expire') { context.sessions.delete(sessionId); return send(204); }
      const scenario = req.headers['x-mock-scenario'];
      const scenarios = { unavailable: 503, unauthorized: 401, validation: 422, 'csrf-expired': 419, 'rate-limited': 429 };
      if (scenario) {
        if (!(scenario in scenarios)) return problem(400, 'unknown_mock_scenario');
        if (scenario === 'rate-limited') res.setHeader('Retry-After', '1');
        return problem(scenarios[scenario], `mock_${scenario}`);
      }
      if (req.method === 'GET' && url.pathname === '/api/v1/auth/csrf-cookie') {
        if (!session) rotate(); else setCookies();
        return send(204);
      }
      if (writing && (!session || req.headers['x-xsrf-token'] !== session.csrf)) return problem(419, 'csrf_mismatch');
      if (req.method === 'GET' && url.pathname === '/api/v1/auth/me') {
        const user = session && context.users.get(session.userId);
        if (!user || user.deleted) return problem(401, 'unauthenticated');
        const result = { data: user.account };
        if (!validateAccount(result)) throw new Error('Mock account violates contract');
        return send(200, result);
      }
      if (req.method === 'POST' && url.pathname === '/api/v1/auth/register') {
        if (session.userId) return problem(409, 'guest_required');
        if (!validateRegistration(body) || Object.keys(body).some((key) => !['name', 'username', 'email', 'password', 'password_confirmation'].includes(key)) || body.password !== body.password_confirmation || !body.name.trim()) return problem(422, 'validation', { registration: ['Invalid account details.'] });
        if ([...context.users.values()].some((user) => user.account.email.toLowerCase() === body.email.toLowerCase() || user.account.username.toLowerCase() === body.username.toLowerCase())) return problem(422, 'validation', { email: ['Account details unavailable.'] });
        const id = context.nextId++; const salt = token();
        context.users.set(id, { account: { id, name: body.name.trim(), username: body.username, email: body.email, email_verified: false, birthday: null }, salt, digest: scryptSync(body.password, salt, 32) });
        rotate(id); return send(201, { data: { id } });
      }
      if (req.method === 'POST' && url.pathname === '/api/v1/auth/login') {
        if (session.userId) return problem(409, 'guest_required');
        if (!validateLogin(body) || Object.keys(body).some((key) => !['login', 'email', 'password'].includes(key))) return problem(422, 'validation', { login: ['Invalid credentials.'] });
        const identifier = (body.login || body.email).toLowerCase();
        const user = [...context.users.values()].find((item) => item.account.username.toLowerCase() === identifier || item.account.email.toLowerCase() === identifier);
        const digest = scryptSync(body.password, user?.salt ?? 'synthetic-comparison', 32);
        if (!user?.digest || user.deleted || !timingSafeEqual(digest, user.digest)) return problem(422, 'validation', { login: ['Invalid credentials.'] });
        rotate(user.account.id); return send(204);
      }
      if (req.method === 'POST' && url.pathname === '/api/v1/auth/logout') {
        if (!session.userId) return problem(401, 'unauthenticated');
        if (!empty(body)) return problem(422, 'validation', { body: ['Expected an empty object.'] });
        rotate(); return send(204);
      }
      const requestContext = { req, res, url, body, session, context, send, problem, rotate, versioned };
      if (await handleIdentityExtra(requestContext)) return;
      if (await handleContent(requestContext)) return;
      return problem(501, 'mock_operation_not_implemented');
    } catch {
      if (!res.headersSent) problem(500, 'mock_internal_error'); else res.end();
    }
  });
}
module.exports = { createMock };
