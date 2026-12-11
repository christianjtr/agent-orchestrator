import type { IntegrationProfilesResponse, TracesResponse } from "./types";

export async function fetchTraces(): Promise<TracesResponse> {
	const response = await fetch("/v1/traces");
	if (!response.ok) {
		throw new Error(`GET /v1/traces failed with ${response.status}`);
	}
	return (await response.json()) as TracesResponse;
}

export async function fetchIntegrationProfiles(): Promise<IntegrationProfilesResponse> {
	const response = await fetch("/v1/integrations/profiles");
	if (!response.ok) {
		throw new Error(`GET /v1/integrations/profiles failed with ${response.status}`);
	}
	return (await response.json()) as IntegrationProfilesResponse;
}
