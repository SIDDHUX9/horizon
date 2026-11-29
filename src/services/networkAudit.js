/**
 * Real outgoing fetch wire auditor.
 * Records request metadata (URL, method, byte sizes, latency, HTTP status) and
 * scans outgoing bodies/URLs for registered sensitive witness tokens without
 * storing the sensitive values themselves.
 */

const MAX_EVENTS = 60;
const encoder = new TextEncoder();

export function scanForSensitiveTokens(text, sensitiveTokens) {
  if (!text || !Array.isArray(sensitiveTokens) || sensitiveTokens.length === 0) {
    return [];
  }
  const matched = [];
  for (const entry of sensitiveTokens) {
    if (!entry?.value) continue;
    const val = String(entry.value);
    // Avoid false positives on tiny 1-2 char numbers like "0" or "1".
    if (val.length < 4) continue;
    if (text.includes(val)) {
      matched.push(entry.label);
    }
  }
  return matched;
}

function measureBody(body) {
  if (body == null) return { text: '', bytes: 0 };
  if (typeof body === 'string') {
    return { text: body, bytes: encoder.encode(body).byteLength };
  }
  if (body instanceof Uint8Array) {
    return { text: '', bytes: body.byteLength };
  }
  if (body instanceof ArrayBuffer) {
    return { text: '', bytes: body.byteLength };
  }
  return { text: String(body), bytes: encoder.encode(String(body)).byteLength };
}

export function createNetworkWireAuditor() {
  const events = [];
  const listeners = new Set();
  const sensitiveTokens = new Map();
  let installed = false;

  const notify = () => {
    const snapshot = [...events];
    for (const listener of listeners) {
      try {
        listener(snapshot);
      } catch {
        // Ignore subscriber errors
      }
    }
  };

  const recordEvent = (event) => {
    events.unshift(event);
    if (events.length > MAX_EVENTS) {
      events.length = MAX_EVENTS;
    }
    notify();
  };

  const registerSensitiveToken = (label, value) => {
    if (!label) return;
    if (!value || String(value).length < 4) {
      sensitiveTokens.delete(label);
      return;
    }
    sensitiveTokens.set(label, { label, value: String(value) });
  };

  const wrapFetch = (fetchImpl) => {
    return async (input, init) => {
      const url = typeof input === 'string' ? input : input?.url || String(input);
      const method = (init?.method || (typeof input === 'object' && input?.method) || 'GET').toUpperCase();
      const { text: bodyText, bytes: requestBytes } = measureBody(init?.body);
      const tokenList = Array.from(sensitiveTokens.values());
      const leakedLabels = scanForSensitiveTokens(`${url}\n${bodyText}`, tokenList);
      const started = Date.now();

      try {
        const response = await fetchImpl(input, init);
        let responseBytes = 0;
        try {
          const cloned = response.clone();
          const buf = await cloned.arrayBuffer();
          responseBytes = buf.byteLength;
        } catch {
          const headerLen = response.headers?.get?.('content-length');
          responseBytes = headerLen ? Number(headerLen) || 0 : 0;
        }
        recordEvent({
          id: `${started}-${Math.random().toString(16).slice(2, 8)}`,
          timestamp: started,
          method,
          url,
          status: response.status,
          ok: response.ok,
          requestBytes,
          responseBytes,
          durationMs: Date.now() - started,
          sensitiveLeakDetected: leakedLabels.length > 0,
          leakedLabels,
        });
        return response;
      } catch (err) {
        recordEvent({
          id: `${started}-${Math.random().toString(16).slice(2, 8)}`,
          timestamp: started,
          method,
          url,
          status: 0,
          ok: false,
          requestBytes,
          responseBytes: 0,
          durationMs: Date.now() - started,
          sensitiveLeakDetected: leakedLabels.length > 0,
          leakedLabels,
          error: err instanceof Error ? err.message : 'Network error',
        });
        throw err;
      }
    };
  };

  const installOnGlobal = () => {
    if (installed || typeof globalThis.fetch !== 'function') return;
    installed = true;
    const originalFetch = globalThis.fetch.bind(globalThis);
    globalThis.fetch = wrapFetch(originalFetch);
  };

  return {
    installOnGlobal,
    wrapFetch,
    registerSensitiveToken,
    getEvents: () => [...events],
    clearEvents: () => {
      events.length = 0;
      notify();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      listener([...events]);
      return () => listeners.delete(listener);
    },
  };
}

export const networkWireAuditor = createNetworkWireAuditor();
