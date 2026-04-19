// file: functions/_lib/http.js
export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers
    }
  });
}

export function badRequest(message) {
  return json({ error: message }, 400);
}

export function unauthorized(message = 'Unauthorized') {
  return json({ error: message }, 401);
}

export function notFound(message = 'Not found') {
  return json({ error: message }, 404);
}

export function serverError(error) {
  console.error(error);
  return json({ error: 'Internal server error' }, 500);
}

export async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    throw new Error('JSON body が不正です。');
  }
}

export function getAdminEmail(request) {
  return (
    request.headers.get('cf-access-authenticated-user-email') ||
    request.headers.get('Cf-Access-Authenticated-User-Email') ||
    ''
  ).trim().toLowerCase();
}

export function requireAdmin(request, env) {
  const email = getAdminEmail(request);
  if (!email) {
    throw new Error('Cloudflare Access 認証ユーザーのみ利用できます。');
  }

  const rawAllowed = String(env.ADMIN_ALLOWED_EMAILS || '').trim();
  if (!rawAllowed) {
    return email;
  }

  const allowed = rawAllowed
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  if (!allowed.includes(email)) {
    throw new Error('許可されていないメールアドレスです。');
  }

  return email;
}
