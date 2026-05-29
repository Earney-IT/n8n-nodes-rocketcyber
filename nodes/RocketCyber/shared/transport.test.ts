import { rocketCyberApiRequest, rocketCyberApiRequestAllItems } from './transport';
import { makeCtx } from '../__testutils__/makeCtx';

// ── URL construction ──────────────────────────────────────────────────────────

test('builds url from region + /v3 + resource', async () => {
  const ctx = makeCtx({ httpResponses: [{ id: '1' }] });
  const res = await rocketCyberApiRequest.call(ctx, 'GET', 'agents', { a: 1 });
  const call = (ctx._calls as any[])[0];
  expect(call.url).toBe('https://api-us.rocketcyber.com/v3/agents');
  expect(call.method).toBe('GET');
  expect(call.qs).toEqual({ a: 1 });
  expect(res).toEqual({ id: '1' });
});

test('leading slash on resource does not produce double slash', async () => {
  const ctx = makeCtx({ httpResponses: [{}] });
  await rocketCyberApiRequest.call(ctx, 'GET', '/agents');
  expect((ctx._calls as any[])[0].url).toBe('https://api-us.rocketcyber.com/v3/agents');
});

test('eu region builds correct base url', async () => {
  const ctx = makeCtx({
    credentials: { region: 'api-eu', apiToken: 't' },
    httpResponses: [{}],
  });
  await rocketCyberApiRequest.call(ctx, 'GET', 'account');
  expect((ctx._calls as any[])[0].url).toBe('https://api-eu.rocketcyber.com/v3/account');
});

// ── Bearer auth header is delegated to n8n credential ────────────────────────

test('passes credential name rocketCyberApi to httpRequestWithAuthentication', async () => {
  const calls: string[] = [];
  const ctx = makeCtx({ httpResponses: [{}] });
  const origHelper = (ctx.helpers as any).httpRequestWithAuthentication;
  (ctx.helpers as any).httpRequestWithAuthentication = async (credName: string, o: unknown) => {
    calls.push(credName);
    return origHelper(credName, o);
  };
  await rocketCyberApiRequest.call(ctx, 'GET', 'account');
  expect(calls[0]).toBe('rocketCyberApi');
});

// ── Query-string forwarding ───────────────────────────────────────────────────

test('passes qs params through to the request', async () => {
  const ctx = makeCtx({ httpResponses: [{}] });
  await rocketCyberApiRequest.call(ctx, 'GET', 'incidents', { accountId: 42, status: 'open' });
  expect((ctx._calls as any[])[0].qs).toEqual({ accountId: 42, status: 'open' });
});

// ── Pagination ────────────────────────────────────────────────────────────────

test('allItems paginates until currentPage >= totalPages', async () => {
  const page1 = { data: Array.from({ length: 100 }, (_, i) => ({ id: String(i) })), currentPage: 1, totalPages: 2, totalCount: 101, dataCount: 100 };
  const page2 = { data: [{ id: '100' }], currentPage: 2, totalPages: 2, totalCount: 101, dataCount: 1 };
  const ctx = makeCtx({ httpResponses: [page1, page2] });
  const all = await rocketCyberApiRequestAllItems.call(ctx, 'incidents', { accountId: 1 });
  expect(all).toHaveLength(101);
  expect((ctx._calls as any[])[0].qs.page).toBe(1);
  expect((ctx._calls as any[])[0].qs.pageSize).toBe(100);
  expect((ctx._calls as any[])[1].qs.page).toBe(2);
});

test('allItems stops early when data shorter than pageSize', async () => {
  const page1 = { data: Array.from({ length: 5 }, (_, i) => ({ id: String(i) })), currentPage: 1, totalPages: 10, totalCount: 5, dataCount: 5 };
  const ctx = makeCtx({ httpResponses: [page1] });
  const all = await rocketCyberApiRequestAllItems.call(ctx, 'agents', {}, 100);
  expect(all).toHaveLength(5);
  expect((ctx._calls as any[]).length).toBe(1);
});

test('allItems stops when data is empty', async () => {
  const page1 = { data: [], currentPage: 1, totalPages: 5, totalCount: 0, dataCount: 0 };
  const ctx = makeCtx({ httpResponses: [page1] });
  const all = await rocketCyberApiRequestAllItems.call(ctx, 'events', { appId: 9 });
  expect(all).toHaveLength(0);
  expect((ctx._calls as any[]).length).toBe(1);
});

test('allItems throws NodeOperationError after 200 pages (safety cap)', async () => {
  // Each page is full (100 items, totalPages: 999) — should blow up at page 201
  const fullPage = { data: Array.from({ length: 100 }, (_, i) => ({ id: String(i) })), currentPage: 1, totalPages: 999, totalCount: 99900, dataCount: 100 };
  // Queue 201 identical pages (safety cap fires on page 201 attempt)
  const responses = Array.from({ length: 201 }, (_, i) => ({
    ...fullPage,
    currentPage: i + 1,
  }));
  const ctx = makeCtx({ httpResponses: responses });
  await expect(rocketCyberApiRequestAllItems.call(ctx, 'events', { appId: 9 })).rejects.toThrow(
    /200 pages|narrow the result/i,
  );
}, 15000);

// ── Error mapping ─────────────────────────────────────────────────────────────

test('maps 401 response to "Authentication failed" error', async () => {
  const ctx = makeCtx();
  (ctx.helpers as any).httpRequestWithAuthentication = async () => {
    const e: any = new Error('Unauthorized');
    e.response = { status: 401, data: { name: 'UnauthorizedError', statusCode: 401, message: 'Invalid token' } };
    throw e;
  };
  await expect(rocketCyberApiRequest.call(ctx, 'GET', 'account')).rejects.toThrow(
    /Authentication failed/i,
  );
});

test('maps 400 response to "Bad request: <message>" error', async () => {
  const ctx = makeCtx();
  (ctx.helpers as any).httpRequestWithAuthentication = async () => {
    const e: any = new Error('Bad Request');
    e.response = { status: 400, data: { name: 'BadRequestError', statusCode: 400, message: 'accountId is required' } };
    throw e;
  };
  await expect(rocketCyberApiRequest.call(ctx, 'GET', 'events')).rejects.toThrow(
    /Bad request.*accountId is required/i,
  );
});

test('maps 404 response to "Not found" error', async () => {
  const ctx = makeCtx();
  (ctx.helpers as any).httpRequestWithAuthentication = async () => {
    const e: any = new Error('Not Found');
    e.response = { status: 404, data: { statusCode: 404, message: 'Resource not found' } };
    throw e;
  };
  await expect(rocketCyberApiRequest.call(ctx, 'GET', 'firewalls')).rejects.toThrow(
    /Not found/i,
  );
});

test('throws NodeOperationError when no response (network failure)', async () => {
  const ctx = makeCtx();
  (ctx.helpers as any).httpRequestWithAuthentication = async () => {
    // Non-POSIX message: NodeOperationError rewrites known codes like
    // ECONNREFUSED into friendly text, which would defeat a raw-message match.
    throw new Error('upstream unreachable');
  };
  await expect(rocketCyberApiRequest.call(ctx, 'GET', 'account')).rejects.toThrow(
    /upstream unreachable|request failed/i,
  );
});
