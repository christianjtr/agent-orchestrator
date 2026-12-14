import type { IntegrationProfilesResponse, MetricsSummary, TracesResponse } from "./types";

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

export interface MetricsWindowParams {
	from?: string | null;
	to?: string | null;
}

export async function fetchRunMetrics(window?: MetricsWindowParams): Promise<MetricsSummary> {
	const params = new URLSearchParams();
	if (window?.from) {
		params.set("from", window.from);
	}
	if (window?.to) {
		params.set("to", window.to);
	}
	const query = params.size > 0 ? `?${params.toString()}` : "";
	const response = await fetch(`/v1/runs/metrics${query}`);
	if (!response.ok) {
		throw new Error(`GET /v1/runs/metrics failed with ${response.status}`);
	}
	return (await response.json()) as MetricsSummary;
}
