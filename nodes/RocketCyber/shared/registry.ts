import type { FilterDescriptor, ResourceDescriptor } from './types';

const accountId: FilterDescriptor = {
	displayName: 'Account ID',
	name: 'accountId',
	type: 'number',
	default: 0,
	description:
		'MSP customer account ID to scope the results to. Leave empty to return provider-level data across all customers.',
};

/**
 * RocketCyber resource registry. The API is entirely read-only (GET), and each
 * endpoint enforces a strict query-param allowlist — only filters verified
 * against the live v3 API are modelled here.
 */
export const RESOURCES: ResourceDescriptor[] = [
	{
		value: 'account',
		name: 'Account',
		description: 'Provider account profile and its customer hierarchy',
		filters: [accountId],
		operations: [
			{
				value: 'get',
				name: 'Get',
				action: 'Get the account',
				description: 'Retrieve the provider account (name, hierarchy, address, customer IDs)',
				endpoint: '/account',
				shape: 'object',
			},
		],
	},
	{
		value: 'agent',
		name: 'Agent',
		description: 'Installed RocketCyber agents (endpoints)',
		filters: [accountId],
		operations: [
			{
				value: 'getAll',
				name: 'Get Many',
				action: 'Get many agents',
				description: 'List installed RocketCyber agents (endpoints)',
				endpoint: '/agents',
				shape: 'paginated',
			},
		],
	},
	{
		value: 'incident',
		name: 'Incident',
		description: 'Managed-SOC security incidents',
		filters: [
			accountId,
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				default: 'open',
				description: 'Filter incidents by resolution status',
				options: [
					{ name: 'Open', value: 'open' },
					{ name: 'Resolved', value: 'resolved' },
				],
			},
		],
		operations: [
			{
				value: 'getAll',
				name: 'Get Many',
				action: 'Get many incidents',
				description: 'List managed-SOC security incidents',
				endpoint: '/incidents',
				shape: 'paginated',
			},
		],
	},
	{
		value: 'event',
		name: 'Event',
		description: 'Raw security events from a specific app, plus an event-count summary',
		filters: [accountId],
		operations: [
			{
				value: 'getAll',
				name: 'Get Many',
				action: 'Get many events',
				description: 'List raw security events for a given app (App is required)',
				endpoint: '/events',
				shape: 'paginated',
				filters: [
					{
						displayName: 'App Name or ID',
						name: 'appId',
						type: 'options',
						default: '',
						description:
							'The app (event source) to pull events from. Choose from the list, or specify an ID using an expression. Required by the RocketCyber API.',
						required: true,
						loadOptionsMethod: 'getApps',
					},
					{
						displayName: 'Verdict',
						name: 'verdict',
						type: 'options',
						default: 'informational',
						description: 'Filter events by verdict',
						options: [
							{ name: 'Informational', value: 'informational' },
							{ name: 'Suspicious', value: 'suspicious' },
							{ name: 'Malicious', value: 'malicious' },
						],
					},
				],
			},
			{
				value: 'summary',
				name: 'Get Summary',
				action: 'Get the event summary',
				description: 'Aggregate event counts keyed by app ID',
				endpoint: '/events/summary',
				shape: 'object',
			},
		],
	},
	{
		value: 'firewall',
		name: 'Firewall',
		description: 'Firewall-detected threat events',
		filters: [accountId],
		operations: [
			{
				value: 'getAll',
				name: 'Get Many',
				action: 'Get many firewall events',
				description: 'List firewall-detected threat events',
				endpoint: '/firewalls',
				shape: 'paginated',
			},
		],
	},
	{
		value: 'office',
		name: 'Microsoft 365',
		description: 'Microsoft 365 secure-score and security data',
		filters: [accountId],
		operations: [
			{
				value: 'getAll',
				name: 'Get Many',
				action: 'Get many Microsoft 365 records',
				description: 'List Microsoft 365 secure-score / security records',
				endpoint: '/office',
				shape: 'list',
			},
		],
	},
	{
		value: 'app',
		name: 'App',
		description: 'Available RocketCyber apps (event sources / integrations)',
		filters: [
			accountId,
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				default: 'active',
				description: 'Filter apps by activation status',
				options: [
					{ name: 'Active', value: 'active' },
					{ name: 'Inactive', value: 'inactive' },
				],
			},
		],
		operations: [
			{
				value: 'getAll',
				name: 'Get Many',
				action: 'Get many apps',
				description: 'List available RocketCyber apps (event sources)',
				endpoint: '/apps',
				shape: 'list',
			},
		],
	},
	{
		value: 'defender',
		name: 'Microsoft Defender',
		description: 'Microsoft Defender device-health and risk summary',
		filters: [accountId],
		operations: [
			{
				value: 'get',
				name: 'Get',
				action: 'Get the Defender summary',
				description: 'Retrieve the Microsoft Defender health and risk summary',
				endpoint: '/defender',
				shape: 'object',
			},
		],
	},
];

export function getResource(value: string): ResourceDescriptor | undefined {
	return RESOURCES.find((r) => r.value === value);
}

export function getOperation(resource: ResourceDescriptor, value: string) {
	return resource.operations.find((o) => o.value === value);
}

/** All filters in effect for a given operation (resource-level + operation-level). */
export function filtersFor(resource: ResourceDescriptor, operationValue: string): FilterDescriptor[] {
	const op = getOperation(resource, operationValue);
	return [...resource.filters, ...(op?.filters ?? [])];
}
