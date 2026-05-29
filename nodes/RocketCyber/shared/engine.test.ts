import type { IExecuteFunctions } from 'n8n-workflow';
import { executeRocketCyber, extractList } from './engine';
import { makeCtx } from '../__testutils__/makeCtx';

type Ctx = ReturnType<typeof makeCtx> & { _calls: Array<{ url: string; qs: Record<string, unknown> }> };

const run = (ctx: ReturnType<typeof makeCtx>) =>
	executeRocketCyber.call(ctx as unknown as IExecuteFunctions, 0);

describe('extractList', () => {
	test('bare array passes through', () => {
		expect(extractList([{ a: 1 }, { a: 2 }])).toHaveLength(2);
	});
	test('envelope unwraps data', () => {
		expect(extractList({ totalCount: 2, data: [{ a: 1 }] })).toEqual([{ a: 1 }]);
	});
	test('plain object is wrapped', () => {
		expect(extractList({ name: 'EarneyIT' })).toEqual([{ name: 'EarneyIT' }]);
	});
});

test('object op (account.get) returns the single object and hits /account', async () => {
	const ctx = makeCtx({
		params: { resource: 'account', operation: 'get', filters: {} },
		httpResponses: [{ name: 'EarneyIT', customers: [1, 2] }],
	});
	const rows = await run(ctx);
	expect(rows).toEqual([{ name: 'EarneyIT', customers: [1, 2] }]);
	expect((ctx as Ctx)._calls[0].url).toMatch(/\/account$/);
});

test('paginated getAll with a limit fetches a single bounded page', async () => {
	const ctx = makeCtx({
		params: { resource: 'agent', operation: 'getAll', returnAll: false, limit: 2, filters: {} },
		httpResponses: [
			{ data: [{ id: 1 }, { id: 2 }, { id: 3 }], currentPage: 1, totalPages: 5 },
		],
	});
	const rows = await run(ctx);
	expect(rows.map((r) => r.id)).toEqual([1, 2]);
	expect((ctx as Ctx)._calls).toHaveLength(1);
	expect((ctx as Ctx)._calls[0].qs.pageSize).toBe(2);
});

test('paginated getAll spanning multiple pages stops at the limit', async () => {
	const ctx = makeCtx({
		params: { resource: 'agent', operation: 'getAll', returnAll: false, limit: 150, filters: {} },
		httpResponses: [
			{ data: Array.from({ length: 100 }, (_, i) => ({ id: i })), currentPage: 1, totalPages: 2 },
			{ data: Array.from({ length: 100 }, (_, i) => ({ id: 100 + i })), currentPage: 2, totalPages: 2 },
		],
	});
	const rows = await run(ctx);
	expect(rows).toHaveLength(150);
	expect((ctx as Ctx)._calls).toHaveLength(2);
	expect((ctx as Ctx)._calls[0].qs.pageSize).toBe(100);
});

test('paginated getAll returnAll auto-paginates until a short page', async () => {
	const ctx = makeCtx({
		params: { resource: 'incident', operation: 'getAll', returnAll: true, filters: {} },
		httpResponses: [
			{ data: Array.from({ length: 100 }, (_, i) => ({ id: i })), currentPage: 1, totalPages: 2 },
			{ data: [{ id: 100 }], currentPage: 2, totalPages: 2 },
		],
	});
	const rows = await run(ctx);
	expect(rows).toHaveLength(101);
});

test('list op (apps envelope) returns data, sliced by limit, with no page params', async () => {
	const ctx = makeCtx({
		params: { resource: 'app', operation: 'getAll', returnAll: false, limit: 1, filters: {} },
		httpResponses: [{ totalCount: 43, data: [{ id: 10 }, { id: 2 }] }],
	});
	const rows = await run(ctx);
	expect(rows).toEqual([{ id: 10 }]);
	expect((ctx as Ctx)._calls).toHaveLength(1);
	expect((ctx as Ctx)._calls[0].qs.page).toBeUndefined();
	expect((ctx as Ctx)._calls[0].qs.pageSize).toBeUndefined();
});

test('list op (office bare array) returns the array', async () => {
	const ctx = makeCtx({
		params: { resource: 'office', operation: 'getAll', returnAll: true, filters: {} },
		httpResponses: [[{ accountId: 1 }, { accountId: 2 }]],
	});
	const rows = await run(ctx);
	expect(rows).toHaveLength(2);
});

test('event getAll sends the required appId plus optional filters, dropping empties', async () => {
	const ctx = makeCtx({
		params: {
			resource: 'event',
			operation: 'getAll',
			returnAll: false,
			limit: 1,
			appId: 2,
			filters: { accountId: 52171, verdict: '' },
		},
		httpResponses: [{ data: [{ id: 'e1' }], currentPage: 1, totalPages: 10 }],
	});
	await run(ctx);
	const qs = (ctx as Ctx)._calls[0].qs;
	expect(qs.appId).toBe(2);
	expect(qs.accountId).toBe(52171);
	expect('verdict' in qs).toBe(false); // empty value dropped
});

test('event summary hits /events/summary and returns the count map object', async () => {
	const ctx = makeCtx({
		params: { resource: 'event', operation: 'summary', filters: {} },
		httpResponses: [{ '2': '33,111', '4': '179' }],
	});
	const rows = await run(ctx);
	expect(rows).toEqual([{ '2': '33,111', '4': '179' }]);
	expect((ctx as Ctx)._calls[0].url).toMatch(/\/events\/summary$/);
});

test('unknown resource throws', async () => {
	const ctx = makeCtx({ params: { resource: 'nope', operation: 'get', filters: {} } });
	await expect(run(ctx)).rejects.toThrow(/Unknown resource/);
});
