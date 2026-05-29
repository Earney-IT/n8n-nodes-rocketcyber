import type { ILoadOptionsFunctions, INodePropertyOptions } from 'n8n-workflow';
import { rocketCyberApiRequest } from './transport';

/**
 * Populate the App dropdown (event source) used by the Event resource.
 * `/apps` returns `{ data: [{ id, name, description }] }` for all apps at once.
 */
export async function getApps(
	this: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
	const resp = (await rocketCyberApiRequest.call(this, 'GET', '/apps')) as {
		data?: Array<{ id: number; name: string }>;
	};
	const apps = resp?.data ?? [];
	return apps
		.map((app) => ({ name: app.name, value: app.id }))
		.sort((a, b) => a.name.localeCompare(b.name));
}
