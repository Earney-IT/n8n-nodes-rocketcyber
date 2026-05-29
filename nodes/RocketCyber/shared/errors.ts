import { NodeApiError, NodeOperationError } from 'n8n-workflow';
import type { INode, JsonObject } from 'n8n-workflow';

type MinimalCtx = { getNode: () => INode };

/**
 * Maps a raw HTTP/transport error to an n8n NodeApiError or NodeOperationError.
 * Reads the RocketCyber error envelope: { name, statusCode, message, details? }.
 * Always throws — return type is `never`.
 */
export function toNodeError(ctx: MinimalCtx, error: unknown): never {
	const err = error as {
		response?: {
			status?: number;
			data?: { name?: string; statusCode?: number; message?: string; details?: unknown };
		};
		message?: string;
	};

	if (err.response) {
		const status: number =
			(err.response?.data?.statusCode as number | undefined) ??
			(err.response?.status as number);

		const detail: string =
			(err.response?.data?.message as string | undefined) ??
			(err?.message as string | undefined) ??
			'No detail available';

		const errorObj = error as unknown as JsonObject;

		switch (status) {
			case 400:
				throw new NodeApiError(ctx.getNode(), errorObj, {
					message: `Bad request: ${detail}`,
					httpCode: '400',
				});
			case 401:
				throw new NodeApiError(ctx.getNode(), errorObj, {
					message:
						'Authentication failed — check the RocketCyber API token and region.',
					httpCode: '401',
				});
			case 403:
				throw new NodeApiError(ctx.getNode(), errorObj, {
					message: `Access forbidden. (${detail})`,
					httpCode: '403',
				});
			case 404:
				throw new NodeApiError(ctx.getNode(), errorObj, {
					message: `Not found. (${detail})`,
					httpCode: '404',
				});
			case 429:
				throw new NodeApiError(ctx.getNode(), errorObj, {
					message: `Rate limited — slow down requests and retry. (${detail})`,
					httpCode: '429',
				});
			default:
				throw new NodeApiError(ctx.getNode(), errorObj, {
					message: `RocketCyber API error (${status}): ${detail}`,
					httpCode: String(status),
				});
		}
	}

	throw new NodeOperationError(
		ctx.getNode(),
		`RocketCyber request failed: ${(err?.message as string | undefined) ?? 'No error message available'}`,
	);
}
