import {
	IDataObject,
	IExecuteFunctions,
	IExecuteSingleFunctions,
	IHookFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	IPollFunctions,
	NodeOperationError,
} from 'n8n-workflow';
import { toNodeError } from './errors';

export type RcCtx =
	| IExecuteFunctions
	| IExecuteSingleFunctions
	| ILoadOptionsFunctions
	| IPollFunctions
	| IHookFunctions;

/**
 * Core HTTP transport for all RocketCyber API requests.
 *
 * - Reads `region` from the `rocketCyberApi` credential and builds the base URL
 *   as `https://<region>.rocketcyber.com/v3`.
 * - Normalises leading slashes on the resource path (no double-slash).
 * - Delegates auth to n8n's `httpRequestWithAuthentication` — the credential's
 *   `authenticate` block sets `Authorization: Bearer <token>`.
 * - Maps RocketCyber error envelopes (`{ name, statusCode, message }`) to typed
 *   NodeApiError / NodeOperationError via `toNodeError`.
 *
 * Returns the parsed response body as-is.
 */
export async function rocketCyberApiRequest(
	this: RcCtx,
	method: IHttpRequestMethods,
	resource: string,
	qs: IDataObject = {},
): Promise<unknown> {
	const creds = await this.getCredentials('rocketCyberApi');

	const region = String(creds.region ?? 'api-us');
	const baseUrl = `https://${region}.rocketcyber.com/v3`;
	const path = String(resource).replace(/^\/+/, '');
	const url = `${baseUrl}/${path}`;

	const options: IHttpRequestOptions = {
		method,
		url,
		qs,
		json: true,
		headers: {
			Accept: 'application/json',
		},
	};

	try {
		return await this.helpers.httpRequestWithAuthentication.call(
			this,
			'rocketCyberApi',
			options,
		);
	} catch (error) {
		throw toNodeError(this, error);
	}
}

/**
 * Fetches all pages of a RocketCyber paginated list endpoint.
 *
 * RocketCyber list responses: `{ totalCount, currentPage, totalPages, dataCount, data: [...] }`.
 * Pagination via `page` + `pageSize` query params.
 *
 * Stops when `currentPage >= totalPages`, the page's `data` array is shorter
 * than `pageSize`, or `data` is empty.  Throws NodeOperationError after 200
 * pages to prevent runaway loops.
 *
 * @param resource  - API path, e.g. `'agents'`.
 * @param qs        - Additional query params (e.g. `{ accountId: 123, status: 'open' }`).
 * @param pageSize  - Records per page (default 100; RocketCyber max is 100).
 */
export async function rocketCyberApiRequestAllItems(
	this: RcCtx,
	resource: string,
	qs: IDataObject = {},
	pageSize = 100,
): Promise<IDataObject[]> {
	const MAX_PAGES = 200;
	const out: IDataObject[] = [];

	for (let page = 1; ; page++) {
		if (page > MAX_PAGES) {
			throw new NodeOperationError(
				(this as IExecuteFunctions).getNode(),
				`RocketCyber returned more than ${MAX_PAGES} pages. Add filters (e.g. accountId, dateRange) to narrow the result set.`,
			);
		}

		const pageQs: IDataObject = { ...qs, page, pageSize };
		const resp = await rocketCyberApiRequest.call(this, 'GET', resource, pageQs);

		const envelope = resp as {
			data?: IDataObject[];
			currentPage?: number;
			totalPages?: number;
		};

		const data = envelope?.data ?? [];
		out.push(...data);

		const currentPage = envelope?.currentPage ?? page;
		const totalPages = envelope?.totalPages ?? 1;

		if (currentPage >= totalPages || data.length < pageSize || data.length === 0) {
			break;
		}
	}

	return out;
}
