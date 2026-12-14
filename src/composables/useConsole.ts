import { computed, onMounted, ref } from "vue";
import { fetchIntegrationProfiles, fetchRunMetrics, fetchTraces, type MetricsWindowParams } from "../api";
import { buildSpanTree, flattenSpanTree } from "../tree";
import type { IntegrationProfile, MetricsSummary, StoredSpan, TracesResponse } from "../types";

export type WindowPreset = "24h" | "7d" | "30d" | "all";

export const WINDOW_PRESETS: Array<{ id: WindowPreset; label: string; hours: number | null }> = [
	{ id: "24h", label: "24h", hours: 24 },
	{ id: "7d", label: "7d", hours: 24 * 7 },
	{ id: "30d", label: "30d", hours: 24 * 30 },
	{ id: "all", label: "All", hours: null },
];

export function useConsole() {
	const traces = ref<TracesResponse["traces"]>([]);
	const counters = ref<TracesResponse["counters"] | null>(null);
	const profiles = ref<IntegrationProfile[]>([]);
	const metrics = ref<MetricsSummary | null>(null);
	const selectedTraceId = ref<string | null>(null);
	const selectedSpanId = ref<string | null>(null);
	const error = ref<string | null>(null);
	const loading = ref(false);
	const updatedAt = ref<string | null>(null);
	const windowPreset = ref<WindowPreset>("all");

	const selectedTrace = computed(() => traces.value.find((trace) => trace.traceId === selectedTraceId.value) ?? traces.value[0] ?? null);
	const spanTree = computed(() => (selectedTrace.value ? flattenSpanTree(buildSpanTree(selectedTrace.value.spans)) : []));
	const selectedSpan = computed<StoredSpan | null>(() => spanTree.value.find((node) => node.span.spanId === selectedSpanId.value)?.span ?? null);

	function metricsWindow(): MetricsWindowParams {
		const preset = WINDOW_PRESETS.find((entry) => entry.id === windowPreset.value);
		if (!preset || preset.hours === null) {
			return {};
		}
		const to = new Date();
		const from = new Date(to.getTime() - preset.hours * 60 * 60 * 1000);
		return { from: from.toISOString(), to: to.toISOString() };
	}

	function windowLabel(): string {
		if (!metrics.value) {
			return "";
		}
		const { from, to } = metrics.value.window;
		if (!from && !to) {
			return "All retained data";
		}
		const fmt = (value: string): string => new Date(value).toLocaleString();
		if (from && to) {
			return `${fmt(from)} → ${fmt(to)}`;
		}
		return from ? `From ${fmt(from)}` : `Until ${fmt(to as string)}`;
	}

	async function refresh(): Promise<void> {
		loading.value = true;
		error.value = null;
		try {
			const [traceResponse, profileResponse, metricsResponse] = await Promise.all([fetchTraces(), fetchIntegrationProfiles(), fetchRunMetrics(metricsWindow())]);
			traces.value = traceResponse.traces;
			counters.value = traceResponse.counters;
			profiles.value = profileResponse.profiles;
			metrics.value = metricsResponse;
			updatedAt.value = new Date().toLocaleTimeString();
			if (!traces.value.some((trace) => trace.traceId === selectedTraceId.value)) {
				selectedTraceId.value = traces.value[0]?.traceId ?? null;
				selectedSpanId.value = null;
			}
		} catch (cause) {
			error.value = cause instanceof Error ? cause.message : String(cause);
		} finally {
			loading.value = false;
		}
	}

	async function setWindowPreset(preset: WindowPreset): Promise<void> {
		windowPreset.value = preset;
		await refresh();
	}

	function selectTrace(traceId: string): void {
		selectedTraceId.value = traceId;
		selectedSpanId.value = null;
	}

	function selectSpan(spanId: string): void {
		selectedSpanId.value = selectedSpanId.value === spanId ? null : spanId;
	}

	onMounted(refresh);

	return {
		traces,
		counters,
		profiles,
		metrics,
		selectedTrace,
		selectedSpanId,
		selectedSpan,
		spanTree,
		error,
		loading,
		updatedAt,
		windowPreset,
		windowLabel,
		refresh,
		setWindowPreset,
		selectTrace,
		selectSpan,
	};
}
