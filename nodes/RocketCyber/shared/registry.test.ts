import { RESOURCES, getResource, getOperation, filtersFor } from './registry';

test('exposes the 8 RocketCyber resources', () => {
	expect(RESOURCES.map((r) => r.value).sort()).toEqual(
		['account', 'agent', 'app', 'defender', 'event', 'firewall', 'incident', 'office'].sort(),
	);
});

test('every resource has at least one operation with a non-empty endpoint', () => {
	for (const r of RESOURCES) {
		expect(r.operations.length).toBeGreaterThan(0);
		for (const op of r.operations) {
			expect(op.endpoint.startsWith('/')).toBe(true);
			expect(['paginated', 'list', 'object']).toContain(op.shape);
		}
	}
});

test('event exposes Get Many + Get Summary, and summary hits /events/summary', () => {
	const event = getResource('event')!;
	expect(event.operations.map((o) => o.value).sort()).toEqual(['getAll', 'summary']);
	expect(getOperation(event, 'summary')!.endpoint).toBe('/events/summary');
	expect(getOperation(event, 'summary')!.shape).toBe('object');
});

test('event Get Many requires the appId filter via loadOptions', () => {
	const event = getResource('event')!;
	const filters = filtersFor(event, 'getAll');
	const appId = filters.find((f) => f.name === 'appId');
	expect(appId).toBeDefined();
	expect(appId!.required).toBe(true);
	expect(appId!.loadOptionsMethod).toBe('getApps');
	// summary must NOT carry appId (the API rejects it there)
	expect(filtersFor(event, 'summary').some((f) => f.name === 'appId')).toBe(false);
});

test('accountId is an optional filter on every resource', () => {
	for (const r of RESOURCES) {
		const accountId = r.filters.find((f) => f.name === 'accountId');
		expect(accountId).toBeDefined();
		expect(accountId!.required).toBeFalsy();
	}
});

test('only incident + app carry a status filter; agent does not', () => {
	expect(getResource('incident')!.filters.some((f) => f.name === 'status')).toBe(true);
	expect(getResource('app')!.filters.some((f) => f.name === 'status')).toBe(true);
	expect(getResource('agent')!.filters.some((f) => f.name === 'status')).toBe(false);
});
