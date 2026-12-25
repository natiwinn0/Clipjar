// Password lock so strangers can't use your deployment
export function middleware(req) {
  const [, b64] = (req.headers.get('authorization') || '').split(' ');
  const pass = b64 ? atob(b64).split(':').slice(1).join(':') : '';
  if (process.env.APP_PASSWORD && pass === process.env.APP_PASSWORD) return;
  return new Response('Password needed', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Clipjar"' } });
}
export const config = { matcher: ['/((?!_next|manifest|icon).*)'] };
