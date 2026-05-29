import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class RocketCyberApi implements ICredentialType {
	name = 'rocketCyberApi';

	displayName = 'RocketCyber API';

	icon = 'file:../nodes/RocketCyber/rocketcyber.svg' as const;

	documentationUrl = 'https://github.com/Earney-IT/n8n-nodes-rocketcyber';

	properties: INodeProperties[] = [
		{
			displayName: 'Region',
			name: 'region',
			type: 'options',
			default: 'api-us',
			description: 'Your RocketCyber API region',
			options: [
				{ name: 'US', value: 'api-us' },
				{ name: 'EU', value: 'api-eu' },
				{ name: 'AU', value: 'api-au' },
			],
		},
		{
			displayName: 'API Token',
			name: 'apiToken',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description:
				'RocketCyber API access token (Provider Settings → API tab)',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiToken}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{"https://" + $credentials.region + ".rocketcyber.com/v3"}}',
			url: '/account',
			method: 'GET',
		},
	};
}
