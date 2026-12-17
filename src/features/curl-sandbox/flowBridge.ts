import type { FlowDiagram, FlowEdgeDef, FlowStep } from '../flow-visualizer/types';
import type { CurlExecutionResult } from './types';

export function curlToFlowDiagram(result: CurlExecutionResult): FlowDiagram {
  const hop = result.finalHop;
  const firstHop = result.hops[0] ?? hop;

  const method = firstHop?.method || result.parsed.method || 'GET';
  const path = firstHop?.path || '/';
  const host = firstHop?.host || 'api.haydermuhib.me';
  const status = hop?.status ?? 0;
  const isHttps = firstHop?.protocol === 'https:';
  const httpProto = isHttps ? 'HTTP/2' : 'HTTP/1.1';

  const statusTone: 'ok' | 'warn' | 'danger' =
    status >= 200 && status < 300 ? 'ok' : status >= 300 && status < 400 ? 'warn' : 'danger';

  const reqHeaderEntries = Object.entries(firstHop?.requestHeaders || {})
    .filter(([k]) => !['User-Agent', 'Accept'].includes(k))
    .slice(0, 3)
    .map(([key, value]) => ({ key, value, highlight: true, tone: 'info' as const }));

  const resHeaderEntries = Object.entries(hop?.responseHeaders || {})
    .filter(([k]) => ['content-type', 'location', 'set-cookie', 'etag', 'access-control-allow-origin', 'retry-after'].includes(k))
    .slice(0, 3)
    .map(([key, value]) => ({ key, value, highlight: true, tone: statusTone }));

  const nodes = [
    {
      id: 'cli',
      kind: 'dom' as const,
      title: 'Terminal (curl CLI)',
      subtitle: `${method} ${path}`,
      badge: 'Client CLI',
      x: 20,
      y: 95,
      w: 225,
      fields: [
        { key: 'Method', value: method },
        { key: 'Target', value: host },
        ...(result.parsed.body ? [{ key: 'Body', value: result.parsed.body.slice(0, 26) }] : [])
      ]
    },
    {
      id: 'tls',
      kind: 'tls' as const,
      title: firstHop?.protocol === 'https:' ? 'DNS & TLS 1.3 Tunnel' : 'Plaintext TCP Socket',
      subtitle: firstHop?.protocol === 'https:' ? 'Encrypted HTTP/2 wire' : 'Unencrypted HTTP/1.1',
      badge: firstHop?.protocol === 'https:' ? 'HTTPS' : 'HTTP',
      x: 315,
      y: 25,
      w: 230,
      fields: [
        { key: 'Host', value: host },
        { key: 'Cipher', value: firstHop?.protocol === 'https:' ? 'TLS_AES_256_GCM' : 'None (plaintext)' }
      ]
    },
    {
      id: 'server',
      kind: 'server' as const,
      title: 'API Router & Gate',
      subtitle: hop?.gateNote || `Handles ${method} ${path}`,
      badge: 'Origin Server',
      x: 620,
      y: 95,
      w: 240,
      fields: [
        { key: 'Route', value: `${method} ${hop?.path || path}` },
        { key: 'Status', value: `${status} ${hop?.statusText || ''}`.trim() }
      ]
    },
    {
      id: 'output',
      kind: 'api' as const,
      title: 'CLI Output & Headers',
      subtitle: result.parsed.verbose ? 'Verbose wire trace (-v)' : 'stdout + exit code',
      badge: `Exit ${result.exitCode}`,
      x: 315,
      y: 215,
      w: 230,
      fields: [
        { key: 'HTTP Status', value: String(status) },
        { key: 'Duration', value: `${hop?.durationMs ?? 0} ms` }
      ]
    }
  ];

  const steps: FlowStep[] = [
    {
      id: 'build',
      label: 'Parse Flags',
      stage: '1. CLI Request',
      title: `curl builds ${method} ${path}`,
      explanation: `curl parses your flags into an HTTP ${method} request targeting ${host}${path}${
        result.parsed.body ? ' with a request body payload' : ''
      }.`,
      snippetLabel: 'curl',
      snippet: result.parsed.raw,
      activeNodeIds: ['cli'],
      nodeOverrides: {
        cli: {
          status: 'active',
          fields: [
            { key: 'Method', value: method, highlight: true, tone: 'info' },
            ...reqHeaderEntries
          ]
        }
      },
      edges: []
    },
    {
      id: 'wire',
      label: 'Send Over Wire',
      stage: '2. Transport',
      title: firstHop?.protocol === 'https:' ? 'TLS 1.3 encrypts headers & body in transit' : 'Request travels over TCP',
      explanation:
        firstHop?.protocol === 'https:'
          ? 'curl negotiates TLS 1.3 with the server, verifies the certificate, and streams your HTTP request headers and body over the encrypted tunnel.'
          : 'The request travels over unencrypted TCP. Always prefer https:// for credentials and tokens.',
      snippetLabel: 'Request Wire',
      snippet: `> ${method} ${path} ${httpProto}\n> Host: ${host}${
        reqHeaderEntries.length > 0
          ? '\n' + reqHeaderEntries.map((h) => `> ${h.key}: ${h.value}`).join('\n')
          : ''
      }`,
      activeNodeIds: ['cli', 'tls', 'server'],
      edges: [
        {
          id: 'e1',
          from: 'cli',
          fromSide: 'r',
          to: 'tls',
          toSide: 'l',
          packet: `${method} ${path}`,
          tone: 'info',
          active: true
        },
        {
          id: 'e2',
          from: 'tls',
          fromSide: 'r',
          to: 'server',
          toSide: 'l',
          packet: isHttps ? 'Encrypted HTTP/2' : 'Plaintext HTTP/1.1',
          tone: isHttps ? 'ok' : 'warn',
          active: true
        }
      ]
    },
    {
      id: 'server-handle',
      label: `Server (${status})`,
      stage: '3. Route & Gate',
      title: hop?.gateNote || `Server responded ${status} ${hop?.statusText || ''}`,
      explanation:
        result.hops.length > 1
          ? `Because you passed -L, curl followed ${result.hops.length - 1} redirect hop(s) automatically until reaching ${hop?.path} (${status}).`
          : `The API inspected your method (${method}), path (${path}), and headers, returning HTTP ${status} ${hop?.statusText || ''}.`,
      snippetLabel: 'Response Headers',
      snippet: `< ${httpProto} ${status} ${hop?.statusText || ''}\n${Object.entries(hop?.responseHeaders || {})
        .slice(0, 4)
        .map(([k, v]) => `< ${k}: ${v}`)
        .join('\n')}`,
      activeNodeIds: ['server', 'output'],
      nodeOverrides: {
        server: {
          status: statusTone,
          fields: [
            { key: 'Status', value: `${status} ${hop?.statusText || ''}`, highlight: true, tone: statusTone },
            ...resHeaderEntries
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'server',
          fromSide: 'b',
          to: 'output',
          toSide: 'r',
          packet: `${httpProto} ${status}`,
          tone: statusTone,
          active: true
        }
      ]
    },
    {
      id: 'cli-return',
      label: 'CLI Output',
      stage: '4. Complete',
      title: `curl prints response (exit code ${result.exitCode})`,
      explanation:
        result.exitCode === 0
          ? 'curl writes the response body to stdout (plus headers with -i/-I and wire trace to stderr with -v), making it easy to pipe into jq or CI scripts.'
          : result.exitCode === 22
            ? 'Because -f (--fail) was set on a 4xx/5xx status, curl exited with code 22 so scripts detect the HTTP failure immediately.'
            : `curl exited with code ${result.exitCode} before completing the HTTP transfer (${result.stderr || 'invalid flag or malformed URL'}).`,
      snippetLabel: 'Body Preview',
      snippet: (hop?.responseBody || '(empty response body)').slice(0, 180),
      activeNodeIds: ['server', 'output', 'cli'],
      nodeOverrides: {
        server: { status: statusTone },
        output: {
          status: statusTone,
          fields: [
            { key: 'Status', value: `${status} ${hop?.statusText || ''}`, highlight: true, tone: statusTone },
            { key: 'Exit Code', value: String(result.exitCode), highlight: true, tone: result.exitCode === 0 ? 'ok' : 'danger' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'server',
          fromSide: 'b',
          to: 'output',
          toSide: 'r',
          label: `${hop?.durationMs ?? 0}ms`,
          tone: statusTone,
          active: true
        },
        {
          id: 'e4',
          from: 'output',
          fromSide: 'l',
          to: 'cli',
          toSide: 'b',
          packet: result.exitCode === 0 ? 'stdout ✓' : 'exit 22 ✕',
          tone: result.exitCode === 0 ? 'ok' : 'danger',
          active: true
        }
      ] satisfies FlowEdgeDef[]
    }
  ];

  return {
    id: `live_curl_${method}_${path}`,
    title: `Live curl Trace: ${method} ${path}`,
    subtitle: `Executed offline against ${host}`,
    category: 'http',
    nodes,
    steps
  };
}
