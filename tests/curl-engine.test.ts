import { describe, expect, it } from 'vitest';
import {
  buildCurlFromRequest,
  createOfflineContainerState,
  curlToFlowDiagram,
  executeCurl,
  parseCurlCommand,
  tokenizeShellArgs
} from '../src/features/curl-sandbox';

describe('Offline curl Engine & Live Flow Trace Generator', () => {
  it('tokenizes quoted shell arguments and parses combined curl flags accurately', () => {
    const tokens = tokenizeShellArgs(
      `curl -fsSL -X POST -H "Content-Type: application/json" -d '{"title":"Hello World"}' https://api.haydermuhib.me/tasks`
    );

    expect(tokens).toEqual([
      'curl',
      '-fsSL',
      '-X',
      'POST',
      '-H',
      'Content-Type: application/json',
      '-d',
      '{"title":"Hello World"}',
      'https://api.haydermuhib.me/tasks'
    ]);

    const parsed = parseCurlCommand(
      `curl -fsSL -H "Content-Type: application/json" -d '{"title":"Ship"}' https://api.haydermuhib.me/tasks`
    );

    expect(parsed.method).toBe('POST');
    expect(parsed.failOnError).toBe(true);
    expect(parsed.silent).toBe(true);
    expect(parsed.showError).toBe(true);
    expect(parsed.followRedirects).toBe(true);
    expect(parsed.headers['Content-Type']).toBe('application/json');
    expect(parsed.body).toBe('{"title":"Ship"}');
  });

  it('executes GET, HEAD (-I), verbose (-v), POST JSON, PUT/DELETE, ETag 304, and redirects (-L)', () => {
    const health = executeCurl('curl -i https://api.haydermuhib.me/health');

    expect(health.ok).toBe(true);
    expect(health.finalHop?.status).toBe(200);
    expect(health.stdout).toContain('HTTP/2 200 OK');
    expect(health.stdout).toContain('"weblove-api"');

    const headOnly = executeCurl('curl -I https://api.haydermuhib.me/health');

    expect(headOnly.finalHop?.method).toBe('HEAD');
    expect(headOnly.stdout).toContain('HTTP/2 200 OK');
    expect(headOnly.stdout).not.toContain('"weblove-api"');

    const verbose = executeCurl('curl -v https://api.haydermuhib.me/users');

    expect(verbose.stderr).toContain('* TLSv1.3');
    expect(verbose.stderr).toContain('> GET /users HTTP/2');
    expect(verbose.stderr).toContain('< HTTP/2 200 OK');

    const cached = executeCurl(`curl -i -H 'If-None-Match: "users-v1-a8f3"' https://api.haydermuhib.me/users`);

    expect(cached.finalHop?.status).toBe(304);
    expect(cached.finalHop?.responseBody).toBe('');

    const created = executeCurl(
      `curl -i -X POST https://api.haydermuhib.me/tasks -H "Content-Type: application/json" -d '{"title":"DevTools"}'`
    );

    expect(created.finalHop?.status).toBe(201);
    expect(created.stdout).toContain('"created": true');

    const deleted = executeCurl('curl -i -X DELETE https://api.haydermuhib.me/tasks/101');

    expect(deleted.finalHop?.status).toBe(204);

    const stopRedirect = executeCurl('curl -i https://api.haydermuhib.me/redirect');

    expect(stopRedirect.hops.length).toBe(1);
    expect(stopRedirect.finalHop?.status).toBe(301);

    const followed = executeCurl('curl -i -L https://api.haydermuhib.me/redirect');

    expect(followed.hops.length).toBe(2);
    expect(followed.finalHop?.status).toBe(200);
    expect(followed.finalHop?.path).toBe('/health');
  });

  it('supports Bearer/Basic auth, cookie jar sessions (-c/-b), CORS OPTIONS, and -f exit 22', () => {
    const unauth = executeCurl('curl -f https://api.haydermuhib.me/protected');

    expect(unauth.ok).toBe(false);
    expect(unauth.exitCode).toBe(22);
    expect(unauth.finalHop?.status).toBe(401);

    const bearer = executeCurl('curl -H "Authorization: Bearer demo-token" https://api.haydermuhib.me/protected');

    expect(bearer.ok).toBe(true);
    expect(bearer.finalHop?.status).toBe(200);

    const basic = executeCurl('curl -u admin:secret https://api.haydermuhib.me/protected');

    expect(basic.ok).toBe(true);
    expect(basic.finalHop?.status).toBe(200);

    const login = executeCurl('curl -i -X POST -c cookies.txt https://api.haydermuhib.me/auth/login');

    expect(login.finalHop?.status).toBe(200);
    expect(login.cookies.session_id).toBeTruthy();

    const withCookie = executeCurl('curl -b cookies.txt https://api.haydermuhib.me/protected', login.cookies);

    expect(withCookie.ok).toBe(true);
    expect(withCookie.finalHop?.status).toBe(200);
    expect(withCookie.stdout).toContain('HttpOnly Session Cookie');

    const preflight = executeCurl(
      'curl -i -X OPTIONS https://api.haydermuhib.me/cors -H "Origin: https://haydermuhib.me" -H "Access-Control-Request-Method: POST"'
    );

    expect(preflight.finalHop?.status).toBe(204);
    expect(preflight.finalHop?.responseHeaders['access-control-allow-origin']).toBe('https://haydermuhib.me');

    const rateLimited = executeCurl('curl -f -w "%{http_code}" https://api.haydermuhib.me/rate-limit');

    expect(rateLimited.exitCode).toBe(22);
    expect(rateLimited.stdout).toContain('429');
  });

  it('simulates website HTML/security headers, 5xx gateway errors, timing probes (-o/-w), and full auth session lifecycle', () => {
    const website = executeCurl('curl -I https://api.haydermuhib.me/website');

    expect(website.finalHop?.status).toBe(200);
    expect(website.finalHop?.responseHeaders['content-type']).toContain('text/html');
    expect(website.finalHop?.responseHeaders['strict-transport-security']).toContain('max-age=');

    const timing = executeCurl(
      'curl -sS -o /dev/null -w "code=%{http_code} dns=%{time_namelookup} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}" https://api.haydermuhib.me/website'
    );

    expect(timing.ok).toBe(true);
    expect(timing.stdout).toContain('code=200');
    expect(timing.stdout).toContain('ttfb=');
    expect(timing.stdout).not.toContain('<!doctype html>');

    const badGw = executeCurl('curl -i https://api.haydermuhib.me/status/502');

    expect(badGw.finalHop?.status).toBe(502);
    expect(badGw.finalHop?.responseHeaders['content-type']).toContain('text/html');

    const login = executeCurl('curl -i -X POST -c cookies.txt https://api.haydermuhib.me/auth/login');
    const me = executeCurl('curl -i -b cookies.txt https://api.haydermuhib.me/auth/me', login.cookies);

    expect(me.finalHop?.status).toBe(200);
    expect(me.stdout).toContain('student@haydermuhib.me');

    const forbiddenAdmin = executeCurl('curl -i -b cookies.txt https://api.haydermuhib.me/admin/audit', login.cookies);

    expect(forbiddenAdmin.finalHop?.status).toBe(403);

    const expired = executeCurl('curl -i -H "Authorization: Bearer expired-token" https://api.haydermuhib.me/auth/me');

    expect(expired.finalHop?.status).toBe(401);
    expect(expired.finalHop?.responseHeaders['www-authenticate']).toContain('invalid_token');

    const refreshed = executeCurl(
      `curl -i -X POST https://api.haydermuhib.me/auth/refresh -H "Content-Type: application/json" -d '{"refreshToken":"wl_ref_77b4"}'`
    );

    expect(refreshed.finalHop?.status).toBe(200);
    expect(refreshed.stdout).toContain('demo-token-refreshed');

    const rotatedMe = executeCurl('curl -i -H "Authorization: Bearer demo-token-refreshed" https://api.haydermuhib.me/auth/me');

    expect(rotatedMe.finalHop?.status).toBe(200);

    const logout = executeCurl('curl -i -X POST -b cookies.txt -c cookies.txt https://api.haydermuhib.me/auth/logout', login.cookies);

    expect(logout.finalHop?.status).toBe(200);
    expect(logout.cookies.session_id).toBeUndefined();

    const afterLogout = executeCurl('curl -i -b cookies.txt https://api.haydermuhib.me/auth/me', logout.cookies);

    expect(afterLogout.finalHop?.status).toBe(401);
  });

  it('persists stateful CRUD & session revocation inside an isolated offline container and blocks external hosts', () => {
    const container = createOfflineContainerState();

    const blocked = executeCurl('curl -i https://example.com/test', {}, container);

    expect(blocked.finalHop?.status).toBe(503);
    expect(blocked.stdout).toContain('"offlineSandbox": true');
    expect(blocked.finalHop?.gateNote).toContain('example.com');

    const created = executeCurl(
      `curl -i -X POST https://api.haydermuhib.me/tasks -H "Content-Type: application/json" -d '{"title":"Persist Me"}'`,
      {},
      container
    );

    expect(created.finalHop?.status).toBe(201);
    expect(container.tasks.some((t) => t.title === 'Persist Me')).toBe(true);

    const listed = executeCurl('curl https://api.haydermuhib.me/tasks', {}, container);

    expect(listed.stdout).toContain('Persist Me');

    const deleted = executeCurl('curl -X DELETE https://api.haydermuhib.me/tasks/103', {}, container);

    expect(deleted.finalHop?.status).toBe(204);

    const afterDelete = executeCurl('curl https://api.haydermuhib.me/tasks/103', {}, container);

    expect(afterDelete.finalHop?.status).toBe(404);

    const login = executeCurl('curl -X POST -c cookies.txt https://api.haydermuhib.me/auth/login', {}, container);

    expect(container.activeSessionId).toBe('wl_sess_9f82a1');

    const logout = executeCurl('curl -X POST -b cookies.txt https://api.haydermuhib.me/auth/logout', login.cookies, container);

    expect(logout.finalHop?.status).toBe(200);
    expect(container.sessions.wl_sess_9f82a1.revoked).toBe(true);

    // Even replaying the old Bearer token fails inside this isolated container once revoked!
    const replayedBearer = executeCurl(
      'curl -i -H "Authorization: Bearer demo-token" https://api.haydermuhib.me/auth/me',
      {},
      container
    );

    expect(replayedBearer.finalHop?.status).toBe(401);
    expect(replayedBearer.stdout).toContain('Session revoked');
  });

  it('builds Copy-as-cURL commands and synthesizes valid FlowDiagrams from live curl runs', () => {
    const cmd = buildCurlFromRequest({
      method: 'POST',
      url: 'https://api.haydermuhib.me/tasks',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title":"Verify"}'
    });

    expect(cmd).toBe(
      `curl -X POST 'https://api.haydermuhib.me/tasks' -H 'Content-Type: application/json' -d '{"title":"Verify"}'`
    );

    const result = executeCurl(cmd);
    const diagram = curlToFlowDiagram(result);

    expect(diagram.nodes.length).toBe(4);
    expect(diagram.steps.length).toBe(4);

    const nodeIds = new Set(diagram.nodes.map((n) => n.id));

    for (const step of diagram.steps) {
      for (const activeId of step.activeNodeIds) {
        expect(nodeIds.has(activeId)).toBe(true);
      }

      for (const edge of step.edges) {
        expect(nodeIds.has(edge.from)).toBe(true);
        expect(nodeIds.has(edge.to)).toBe(true);
      }
    }
  });
});
