import { toNodeError } from './errors';
import { NodeApiError, NodeOperationError } from 'n8n-workflow';

const fakeNode = { name: 'RocketCyber', type: 'rocketCyber', parameters: {} };
const ctx = { getNode: () => fakeNode as any };

function makeHttpError(status: number, message: string) {
  const e: any = new Error(message);
  e.response = {
    status,
    data: { name: 'ApiError', statusCode: status, message },
  };
  return e;
}

test('401 throws NodeApiError with "Authentication failed" message', () => {
  expect(() => toNodeError(ctx, makeHttpError(401, 'Unauthorized')))
    .toThrow(NodeApiError);
  try {
    toNodeError(ctx, makeHttpError(401, 'Unauthorized'));
  } catch (e) {
    expect((e as Error).message).toMatch(/Authentication failed/i);
  }
});

test('400 throws NodeApiError with "Bad request: <message>"', () => {
  expect(() => toNodeError(ctx, makeHttpError(400, 'accountId is required')))
    .toThrow(NodeApiError);
  try {
    toNodeError(ctx, makeHttpError(400, 'accountId is required'));
  } catch (e) {
    expect((e as Error).message).toMatch(/Bad request.*accountId/i);
  }
});

test('403 throws NodeApiError with "Access forbidden"', () => {
  expect(() => toNodeError(ctx, makeHttpError(403, 'Forbidden'))).toThrow(NodeApiError);
  try {
    toNodeError(ctx, makeHttpError(403, 'Forbidden'));
  } catch (e) {
    expect((e as Error).message).toMatch(/forbidden/i);
  }
});

test('404 throws NodeApiError with "Not found"', () => {
  expect(() => toNodeError(ctx, makeHttpError(404, 'Not Found'))).toThrow(NodeApiError);
  try {
    toNodeError(ctx, makeHttpError(404, 'Not Found'));
  } catch (e) {
    expect((e as Error).message).toMatch(/not found/i);
  }
});

test('429 throws NodeApiError with "Rate limited"', () => {
  expect(() => toNodeError(ctx, makeHttpError(429, 'Too Many Requests'))).toThrow(NodeApiError);
  try {
    toNodeError(ctx, makeHttpError(429, 'Too Many Requests'));
  } catch (e) {
    expect((e as Error).message).toMatch(/rate limited/i);
  }
});

test('500 throws NodeApiError with generic "RocketCyber API error (500)"', () => {
  expect(() => toNodeError(ctx, makeHttpError(500, 'Internal Server Error')))
    .toThrow(NodeApiError);
  try {
    toNodeError(ctx, makeHttpError(500, 'Internal Server Error'));
  } catch (e) {
    expect((e as Error).message).toMatch(/RocketCyber API error \(500\)/i);
  }
});

test('no response throws NodeOperationError', () => {
  // Use a non-POSIX message: NodeOperationError rewrites known codes like
  // ECONNREFUSED into friendly text, which would defeat a raw-message match.
  const networkErr = new Error('upstream unreachable');
  expect(() => toNodeError(ctx, networkErr)).toThrow(NodeOperationError);
  try {
    toNodeError(ctx, networkErr);
  } catch (e) {
    expect((e as Error).message).toMatch(/upstream unreachable|request failed/i);
  }
});
