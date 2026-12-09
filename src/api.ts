import type { TracesResponse } from "./types";

export async function fetchTraces(): Promise<TracesResponse> {
	const response = await fetch("/v1/traces");
	if (!response.ok) {
		throw new Error(`GET /v1/traces failed with ${response.status}`);
	}
	return (await response.json()) as TracesResponse;
}
