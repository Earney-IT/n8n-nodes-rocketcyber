import type { INodePropertyOptions } from 'n8n-workflow';

/** How a resource's list/detail endpoint returns and paginates its payload. */
export type ResponseShape =
	// `{ totalCount, currentPage, totalPages, data: [...] }` with page/pageSize support
	| 'paginated'
	// returns the whole collection in one request (apps: `{ data: [...] }`, office: bare `[...]`) — no page params
	| 'list'
	// returns a single object (account, defender, events/summary)
	| 'object';

export type FilterType = 'string' | 'number' | 'boolean' | 'options';

/** A query-string filter exposed in the UI. Only params verified against the live API are modelled. */
export interface FilterDescriptor {
	/** Query param name sent to the API, e.g. `accountId`. */
	name: string;
	displayName: string;
	type: FilterType;
	description: string;
	required?: boolean;
	default?: string | number | boolean;
	/** Static choices for `type: 'options'`. */
	options?: INodePropertyOptions[];
	/** loadOptions method name (mutually exclusive with `options`). */
	loadOptionsMethod?: string;
}

export interface OperationDescriptor {
	/** Operation key, e.g. `getAll` | `get` | `summary`. */
	value: string;
	name: string;
	action: string;
	description: string;
	/** Path relative to the API base, e.g. `/incidents`. Overrides the resource endpoint. */
	endpoint: string;
	/** Response shape for this specific operation. */
	shape: ResponseShape;
	/** Filters applicable to this operation only (in addition to the resource-level filters). */
	filters?: FilterDescriptor[];
}

export interface ResourceDescriptor {
	value: string;
	name: string;
	description: string;
	operations: OperationDescriptor[];
	/** Filters shared by every operation of the resource. */
	filters: FilterDescriptor[];
}
