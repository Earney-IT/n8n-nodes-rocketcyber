import type { INodeProperties } from 'n8n-workflow';
import type { FilterDescriptor, ResourceDescriptor } from './types';
import { RESOURCES } from './registry';

const LIST_SHAPES = new Set(['paginated', 'list']);

function isListLike(resource: ResourceDescriptor): string[] {
	return resource.operations.filter((o) => LIST_SHAPES.has(o.shape)).map((o) => o.value);
}

/** A filter that must be sent on every request → rendered as a standalone (often required) field. */
function requiredFilterProp(
	f: FilterDescriptor,
	resourceValue: string,
	operationValue: string,
): INodeProperties {
	const prop: INodeProperties = {
		displayName: f.displayName,
		name: f.name,
		type: f.type === 'options' ? 'options' : f.type,
		default: f.default ?? (f.type === 'number' ? 0 : ''),
		description: f.description,
		displayOptions: { show: { resource: [resourceValue], operation: [operationValue] } },
	};
	if (f.required) prop.required = true;
	if (f.type === 'options') {
		if (f.loadOptionsMethod) {
			prop.typeOptions = { loadOptionsMethod: f.loadOptionsMethod };
		} else {
			prop.options = f.options;
		}
	}
	return prop;
}

/** Turn an optional filter into a `collection` option entry (itself an INodeProperties). */
function collectionOption(f: FilterDescriptor): INodeProperties {
	const opt: INodeProperties = {
		displayName: f.displayName,
		name: f.name,
		type: f.type === 'options' ? 'options' : f.type,
		default: f.default ?? (f.type === 'number' ? 0 : f.type === 'boolean' ? false : ''),
		description: f.description,
	};
	if (f.type === 'options' && f.options) opt.options = f.options;
	return opt;
}

/**
 * Generate the full node property list from the resource registry:
 * a Resource selector, a per-resource Operation selector, Return All / Limit
 * for list-like operations, required filters as standalone fields, and all
 * optional filters grouped into a per-operation `Filters` collection.
 */
export function buildProperties(): INodeProperties[] {
	const props: INodeProperties[] = [];

	// eslint-disable-next-line n8n-nodes-base/node-param-default-missing -- default is set below from the registry
	props.push({
		displayName: 'Resource',
		name: 'resource',
		type: 'options',
		noDataExpression: true,
		options: RESOURCES.map((r) => ({ name: r.name, value: r.value, description: r.description })),
		default: RESOURCES[0].value,
	});

	for (const r of RESOURCES) {
		// eslint-disable-next-line n8n-nodes-base/node-param-default-missing -- default is set below per resource
		props.push({
			displayName: 'Operation',
			name: 'operation',
			type: 'options',
			noDataExpression: true,
			displayOptions: { show: { resource: [r.value] } },
			options: r.operations.map((o) => ({
				name: o.name,
				value: o.value,
				action: o.action,
				description: o.description,
			})),
			default: r.operations[0].value,
		});
	}

	for (const r of RESOURCES) {
		const listOps = isListLike(r);
		if (listOps.length === 0) continue;
		props.push({
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			default: false,
			description: 'Whether to return all results or only up to a given limit',
			displayOptions: { show: { resource: [r.value], operation: listOps } },
		});
		props.push({
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			default: 50,
			typeOptions: { minValue: 1 },
			description: 'Max number of results to return',
			displayOptions: {
				show: { resource: [r.value], operation: listOps, returnAll: [false] },
			},
		});
	}

	for (const r of RESOURCES) {
		for (const op of r.operations) {
			const all: FilterDescriptor[] = [...r.filters, ...(op.filters ?? [])];
			const required = all.filter((f) => f.required);
			const optional = all.filter((f) => !f.required);

			for (const f of required) {
				props.push(requiredFilterProp(f, r.value, op.value));
			}

			if (optional.length > 0) {
				props.push({
					displayName: 'Filters',
					name: 'filters',
					type: 'collection',
					placeholder: 'Add Filter',
					default: {},
					displayOptions: { show: { resource: [r.value], operation: [op.value] } },
					options: optional.map(collectionOption),
				});
			}
		}
	}

	return props;
}
