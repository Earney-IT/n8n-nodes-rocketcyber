import { IDataObject } from 'n8n-workflow';

export function makeCtx(opts: {
  params?: Record<string, unknown>;
  credentials?: IDataObject;
  httpResponses?: unknown[];   // queued responses returned in order
  mode?: string;               // execution mode, default 'manual'
  isTool?: boolean;            // simulate AI-tool invocation
} = {}) {
  const responses = [...(opts.httpResponses ?? [])];
  const calls: unknown[] = [];
  const ctx: Record<string, unknown> = {
    getInputData: () => [{ json: {} }],
    getNode: () => ({
      name: 'RocketCyber',
      type: 'rocketCyber',
      parameters: opts.isTool ? { __isToolCall: true } : {},
    }),
    getMode: () => opts.mode ?? 'manual',
    isToolExecution: () => !!opts.isTool,
    continueOnFail: () => false,
    getNodeParameter: (n: string, _i: number, d?: unknown) =>
      (opts.params && n in opts.params) ? opts.params[n] : d,
    getCredentials: async () =>
      opts.credentials ?? { region: 'api-us', apiToken: 't' },
    helpers: {
      httpRequestWithAuthentication: async (_c: string, o: unknown) => {
        calls.push(o);
        return responses.shift() ?? {};
      },
      httpRequest: async (o: unknown) => {
        calls.push(o);
        return responses.shift() ?? {};
      },
      returnJsonArray: (d: unknown) =>
        (Array.isArray(d) ? d : [d]).map((j: unknown) => ({ json: j })),
    },
    additionalData: opts.isTool ? { isToolExecution: true } : {},
    _calls: calls,
  };
  // Returned loosely-typed: this fake stands in for several n8n context
  // interfaces (IExecuteFunctions, ILoadOptionsFunctions, ...) across tests.
  return ctx as any;
}
