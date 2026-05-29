import {
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
	NodeConnectionTypes,
	NodeOperationError,
} from 'n8n-workflow';
import { buildProperties } from './shared/properties';
import { executeRocketCyber } from './shared/engine';
import { getApps } from './shared/methods';

export class RocketCyber implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'RocketCyber',
		name: 'rocketCyber',
		icon: 'file:rocketcyber.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Query RocketCyber managed-SOC data: incidents, agents, events, firewalls, Microsoft 365, Defender status, apps, and accounts',
		defaults: {
			name: 'RocketCyber',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'rocketCyberApi',
				required: true,
			},
		],
		properties: buildProperties(),
	};

	methods = {
		loadOptions: {
			async getApps(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				return getApps.call(this);
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const out: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const rows = await executeRocketCyber.call(this, i);
				for (const row of rows) {
					out.push({ json: row, pairedItem: { item: i } });
				}
			} catch (err) {
				if (this.continueOnFail()) {
					out.push({ json: { error: (err as Error).message }, pairedItem: { item: i } });
					continue;
				}
				// Engine/transport already raise NodeApiError/NodeOperationError; wrapping
				// preserves their message while attaching the failing item index.
				throw new NodeOperationError(this.getNode(), err as Error, { itemIndex: i });
			}
		}

		return [out];
	}
}
