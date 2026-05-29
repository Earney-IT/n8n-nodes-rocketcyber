import { IDataObject, IExecuteFunctions, NodeOperationError } from 'n8n-workflow';
import { rocketCyberApiRequest, rocketCyberApiRequestAllItems } from './transport';
import { getOperation, getResource } from './registry';

/** Normalise the three RocketCyber response shapes into a flat array of items. */
export function extractList(resp: unknown): IDataObject[] {
	if (Array.isArray(resp)) return resp as IDataObject[];
	const env = resp as { data?: unknown } | null;
	if (env && Array.isArray(env.data)) return env.data as IDataObject[];
	return [resp as IDataObject];
}

/** Page through a paginated endpoint until `limit` items are collected (bounded). */
async function fetchPaginatedLimited(
	this: IExecuteFunctions,
	endpoint: string,
	qs: IDataObject,
	limit: number,
): Promise<IDataObject[]> {
	const collected: IDataObject[] = [];
	const pageSize = Math.min(Math.max(limit, 1), 100);

	for (let page = 1; collected.length < limit; page++) {
		const resp = await rocketCyberApiRequest.call(this, 'GET', endpoint, { ...qs, page, pageSize });
		const env = resp as { data?: IDataObject[]; currentPage?: number; totalPages?: number };
		const data = env?.data ?? [];
		collected.push(...data);

		const currentPage = env?.currentPage ?? page;
		const totalPages = env?.totalPages ?? 1;
		if (data.length < pageSize || data.length === 0 || currentPage >= totalPages) break;
	}

	return collected.slice(0, limit);
}

/**
 * Execute a single RocketCyber operation for input item `i` and return the
 * resulting rows. All operations are read-only GETs; filters are read from the
 * optional `filters` collection plus any required standalone fields (e.g. App
 * for events), and only non-empty values are sent (the API rejects unknown or
 * empty params).
 */
export async function executeRocketCyber(
	this: IExecuteFunctions,
	i: number,
): Promise<IDataObject[]> {
	const resourceValue = this.getNodeParameter('resource', i) as string;
	const operationValue = this.getNodeParameter('operation', i) as string;

	const resource = getResource(resourceValue);
	if (!resource) {
		throw new NodeOperationError(this.getNode(), `Unknown resource: ${resourceValue}`, {
			itemIndex: i,
		});
	}
	const op = getOperation(resource, operationValue);
	if (!op) {
		throw new NodeOperationError(
			this.getNode(),
			`Unknown operation "${operationValue}" for resource "${resourceValue}"`,
			{ itemIndex: i },
		);
	}

	const qs: IDataObject = {};
	const collection = this.getNodeParameter('filters', i, {}) as IDataObject;
	for (const [key, value] of Object.entries(collection)) {
		if (value !== undefined && value !== null && value !== '') qs[key] = value;
	}
	for (const f of [...resource.filters, ...(op.filters ?? [])]) {
		if (!f.required) continue;
		const value = this.getNodeParameter(f.name, i) as IDataObject[string];
		if (value !== undefined && value !== null && value !== '') qs[f.name] = value;
	}

	if (op.shape === 'object') {
		const resp = await rocketCyberApiRequest.call(this, 'GET', op.endpoint, qs);
		return extractList(resp);
	}

	const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;

	if (op.shape === 'list') {
		const resp = await rocketCyberApiRequest.call(this, 'GET', op.endpoint, qs);
		const items = extractList(resp);
		if (returnAll) return items;
		const limit = this.getNodeParameter('limit', i, 50) as number;
		return items.slice(0, limit);
	}

	// paginated
	if (returnAll) {
		return await rocketCyberApiRequestAllItems.call(this, op.endpoint, qs);
	}
	const limit = this.getNodeParameter('limit', i, 50) as number;
	return await fetchPaginatedLimited.call(this, op.endpoint, qs, limit);
}
