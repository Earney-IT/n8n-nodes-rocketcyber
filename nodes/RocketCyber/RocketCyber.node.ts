import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	NodeConnectionTypes,
	NodeOperationError,
} from 'n8n-workflow';

export class RocketCyber implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'RocketCyber',
		name: 'rocketCyber',
		icon: 'file:rocketcyber.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Query RocketCyber managed-SOC data: incidents, agents, events, firewalls, M365, Defender status, and accounts.',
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
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Incident', value: 'incident' },
				],
				default: 'incident',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['incident'],
					},
				},
				options: [
					{
						name: 'Get Many',
						value: 'getAll',
						action: 'Get many incidents',
					},
				],
				default: 'getAll',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const out: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				// TODO: wire dispatch to resource/operation handlers
				out.push({
					json: {
						message: 'RocketCyber node scaffold — operations not yet implemented.',
						resource: this.getNodeParameter('resource', i, ''),
						operation: this.getNodeParameter('operation', i, ''),
					},
					pairedItem: { item: i },
				});
			} catch (err) {
				if (this.continueOnFail()) {
					out.push({ json: { error: (err as Error).message }, pairedItem: i });
				} else {
					const e = err as { context?: { itemIndex?: number } };
					if (e.context) e.context.itemIndex = i;
					throw new NodeOperationError(this.getNode(), err as Error, { itemIndex: i });
				}
			}
		}

		return [out];
	}
}
