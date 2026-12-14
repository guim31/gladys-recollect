// -----------------------------------------------------------------------------
// HTTP requests to the ReCollect API: a timeout on every request and a size
// cap on every body (the sandbox has 256 MB). `fetch` is injectable: the tests
// never touch the network.
// -----------------------------------------------------------------------------

export const USER_AGENT = 'gladys-recollect (+https://github.com/guim31/gladys-recollect)';
const MAX_BYTES = 2e6;

export class HttpError extends Error {
  constructor(message, status = null) {
    super(message);
    this.status = status;
  }
}

async function readCapped(response) {
  const declared = Number(response.headers?.get?.('content-length'));
  if (declared > MAX_BYTES) {
    await response.body?.cancel?.().catch(() => {});
    throw new HttpError(`response too large (${declared} bytes)`);
  }
  if (!response.body?.getReader) {
    const text = await response.text();
    if (text.length > MAX_BYTES) {
      throw new HttpError('response too large');
    }
    return text;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    size += value.length;
    if (size > MAX_BYTES) {
      await reader.cancel().catch(() => {});
      throw new HttpError('response too large');
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks, size).toString('utf8');
}

/**
 * GET a JSON document, redirects followed. A 4xx or 5xx throws an HttpError
 * with its status, a network failure one without.
 */
export async function getJson(fetchImpl, url, { timeoutMs = 20000 } = {}) {
  let response;
  try {
    response = await fetchImpl(url, {
      headers: { 'user-agent': USER_AGENT, accept: 'application/json' },
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const reason = err?.name === 'TimeoutError' ? 'timeout' : (err?.cause?.code ?? err?.message);
    throw new HttpError(String(reason));
  }
  if (!response.ok) {
    await response.body?.cancel?.().catch(() => {});
    throw new HttpError(`HTTP ${response.status}`, response.status);
  }
  const text = await readCapped(response);
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError('invalid JSON');
  }
}
