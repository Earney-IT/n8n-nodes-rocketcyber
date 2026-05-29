import type { INodeProperties } from 'n8n-workflow';
import { buildProperties } from './properties';

const props = buildProperties();
const byName = (name: string) => props.filter((p) => p.name === name);

function showsFor(p: INodeProperties, resource: string, operation?: string): boolean {
	const show = p.displayOptions?.show as Record<string, unknown[]> | undefined;
	if (!show) return false;
	if (!(show.resource ?? []).includes(resource)) return false;
	if (operation && !(show.operation ?? []).includes(operation)) return false;
	return true;
}

test('first property is the Resource selector with all 8 resources', () => {
	const resource = props[0];
	expect(resource.name).toBe('resource');
	expect((resource.options as Array<{ value: string }>).length).toBe(8);
});

test('there is one Operation selector per resource', () => {
	expect(byName('operation').length).toBe(8);
});

test('Return All / Limit only appear for list-like operations', () => {
	// account.get is an object op → no returnAll for account
	expect(byName('returnAll').some((p) => showsFor(p, 'account'))).toBe(false);
	expect(byName('returnAll').some((p) => showsFor(p, 'agent', 'getAll'))).toBe(true);
	expect(byName('returnAll').some((p) => showsFor(p, 'app', 'getAll'))).toBe(true);
	// limit is gated behind returnAll === false
	const limit = byName('limit').find((p) => showsFor(p, 'incident', 'getAll'))!;
	expect((limit.displayOptions!.show as Record<string, unknown[]>).returnAll).toEqual([false]);
});

test('appId renders as a required standalone field only for event/getAll', () => {
	const appId = byName('appId');
	expect(appId.length).toBe(1);
	expect(appId[0].required).toBe(true);
	expect(appId[0].typeOptions?.loadOptionsMethod).toBe('getApps');
	expect(showsFor(appId[0], 'event', 'getAll')).toBe(true);
	expect(showsFor(appId[0], 'event', 'summary')).toBe(false);
});

test('optional filters live in a per-operation Filters collection', () => {
	const filters = byName('filters');
	// every (resource, operation) pair has an accountId-bearing collection
	const incidentGetAll = filters.find((p) => showsFor(p, 'incident', 'getAll'))!;
	expect(incidentGetAll.type).toBe('collection');
	const optionNames = (incidentGetAll.options as INodeProperties[]).map((o) => o.name);
	expect(optionNames).toContain('accountId');
	expect(optionNames).toContain('status');
	// appId is required → must NOT be in the optional collection
	const eventGetAll = filters.find((p) => showsFor(p, 'event', 'getAll'))!;
	expect((eventGetAll.options as INodeProperties[]).map((o) => o.name)).not.toContain('appId');
});

test('no number filter leaks a sentinel default into a top-level field', () => {
	// accountId is always inside a collection, never a standalone number field
	expect(byName('accountId').length).toBe(0);
});
