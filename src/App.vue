<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { fetchIntegrationProfiles, fetchTraces } from "./api";
import { buildSpanTree, flattenSpanTree, formatAttributeValue, formatDuration, formatTimestamp, isErrorStatus } from "./tree";
import type { IntegrationProfile, SignalCapability, StoredSpan, TracesResponse } from "./types";

const SIGNALS = ["traces", "metrics", "logs"] as const;
const CAPABILITY_CLASS: Record<SignalCapability, string> = {
	supported: "bg-emerald-100 text-emerald-800",
	beta: "bg-amber-100 text-amber-800",
	unverified: "bg-slate-100 text-slate-600",
	unsupported: "bg-rose-100 text-rose-700",
};

const activeView = ref<"traces" | "integrations">("traces");
const traces = ref<TracesResponse["traces"]>([]);
const counters = ref<TracesResponse["counters"] | null>(null);
const profiles = ref<IntegrationProfile[]>([]);
const selectedTraceId = ref<string | null>(null);
const selectedSpanId = ref<string | null>(null);
const error = ref<string | null>(null);
const loading = ref(false);
const updatedAt = ref<string | null>(null);

const selectedTrace = computed(() => traces.value.find((trace) => trace.traceId === selectedTraceId.value) ?? traces.value[0] ?? null);
const spanTree = computed(() => (selectedTrace.value ? flattenSpanTree(buildSpanTree(selectedTrace.value.spans)) : []));
const selectedSpan = computed<StoredSpan | null>(() => spanTree.value.find((node) => node.span.spanId === selectedSpanId.value)?.span ?? null);

async function refresh(): Promise<void> {
	loading.value = true;
	error.value = null;
	try {
		const [traceResponse, profileResponse] = await Promise.all([fetchTraces(), fetchIntegrationProfiles()]);
		traces.value = traceResponse.traces;
		counters.value = traceResponse.counters;
		profiles.value = profileResponse.profiles;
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

function selectTrace(traceId: string): void {
	selectedTraceId.value = traceId;
	selectedSpanId.value = null;
}

function selectSpan(spanId: string): void {
	selectedSpanId.value = selectedSpanId.value === spanId ? null : spanId;
}

onMounted(refresh);
</script>

<template>
	<div class="flex h-screen flex-col bg-slate-50 text-slate-900">
		<header class="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
			<div class="flex items-center gap-6">
				<div>
					<h1 class="text-lg font-semibold">Agent Orchestrator</h1>
					<p class="text-sm text-slate-500">OTLP traces and integration profiles</p>
				</div>
				<nav class="flex gap-1 rounded bg-slate-100 p-1 text-sm" aria-label="Views">
					<button
						type="button"
						class="rounded px-3 py-1.5 font-medium"
						:class="activeView === 'traces' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'"
						:aria-pressed="activeView === 'traces'"
						@click="activeView = 'traces'"
					>
						Traces
					</button>
					<button
						type="button"
						class="rounded px-3 py-1.5 font-medium"
						:class="activeView === 'integrations' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'"
						:aria-pressed="activeView === 'integrations'"
						@click="activeView = 'integrations'"
					>
						Integrations
					</button>
				</nav>
			</div>
			<div class="flex items-center gap-4 text-sm text-slate-500">
				<span v-if="counters">{{ counters.storedSpans }}spans · {{ counters.rejectedSpans }}rejected</span>
				<span v-if="updatedAt">Updated {{ updatedAt }}</span>
				<button type="button" class="rounded bg-slate-900 px-3 py-1.5 font-medium text-white disabled:opacity-50" :disabled="loading" @click="refresh">
					{{ loading ? "Refreshing…" : "Refresh" }}
				</button>
			</div>
		</header>

		<main v-if="activeView === 'traces'" class="grid flex-1 grid-cols-[320px_1fr] overflow-hidden">
			<aside class="overflow-y-auto border-r border-slate-200 bg-white">
				<p v-if="traces.length === 0" class="p-6 text-sm text-slate-500">
					No traces yet. Send the deterministic mock with <code class="font-mono">pnpm server:mock</code>.
				</p>
				<button
					v-for="trace in traces"
					:key="trace.traceId"
					type="button"
					class="block w-full border-b border-slate-100 px-4 py-3 text-left hover:bg-slate-50"
					:class="{ 'bg-slate-100': trace.traceId === selectedTrace?.traceId }"
					@click="selectTrace(trace.traceId)"
				>
					<span class="block truncate font-mono text-xs text-slate-500">{{ trace.traceId }}</span>
					<span class="block text-sm">{{ formatTimestamp(trace.startTimeUnixNano) }}</span>
					<span class="block text-xs text-slate-500">{{ trace.spans.length }}spans · {{ formatDuration(trace.startTimeUnixNano, trace.endTimeUnixNano) }}</span>
				</button>
			</aside>

			<section class="overflow-y-auto p-6">
				<p v-if="error" class="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>

				<div v-if="selectedTrace" class="space-y-1">
					<div v-for="node in spanTree" :key="node.span.spanId">
						<button
							type="button"
							class="flex w-full items-center gap-2 rounded px-2 py-1 text-left font-mono text-sm hover:bg-slate-100"
							:class="{ 'bg-slate-100': node.span.spanId === selectedSpanId }"
							:style="{ paddingLeft: `${node.depth * 20 + 8}px` }"
							@click="selectSpan(node.span.spanId)"
						>
							<span class="h-2 w-2 shrink-0 rounded-full" :class="isErrorStatus(node.span) ? 'bg-red-500' : 'bg-emerald-500'"></span>
							<span class="flex-1 truncate">{{ node.span.name }}</span>
							<span class="text-xs text-slate-500">{{ formatDuration(node.span.startTimeUnixNano, node.span.endTimeUnixNano) }}</span>
						</button>
					</div>
				</div>
				<p v-else-if="!error" class="text-sm text-slate-500">Select a trace to inspect its spans.</p>

				<div v-if="selectedSpan" class="mt-6 rounded border border-slate-200 bg-white p-4">
					<h2 class="text-sm font-semibold">{{ selectedSpan.name }}</h2>
					<dl class="mt-3 grid grid-cols-[140px_1fr] gap-x-4 gap-y-1 font-mono text-xs">
						<dt class="text-slate-500">trace</dt>
						<dd class="truncate">{{ selectedSpan.traceId }}</dd>
						<dt class="text-slate-500">span</dt>
						<dd class="truncate">{{ selectedSpan.spanId }}</dd>
						<dt class="text-slate-500">parent</dt>
						<dd class="truncate">{{ selectedSpan.parentSpanId ?? "—" }}</dd>
						<dt class="text-slate-500">status</dt>
						<dd>
							{{ selectedSpan.status.code ?? "unset" }}
							{{ selectedSpan.status.message ? ` · ${selectedSpan.status.message}` : "" }}
						</dd>
						<dt class="text-slate-500">start</dt>
						<dd>{{ formatTimestamp(selectedSpan.startTimeUnixNano) }}</dd>
						<dt class="text-slate-500">duration</dt>
						<dd>{{ formatDuration(selectedSpan.startTimeUnixNano, selectedSpan.endTimeUnixNano) }}</dd>
						<template v-for="attribute in selectedSpan.attributes" :key="attribute.key">
							<dt class="truncate text-slate-500">{{ attribute.key }}</dt>
							<dd class="truncate">{{ formatAttributeValue(attribute.value) }}</dd>
						</template>
					</dl>
					<p v-if="selectedSpan.attributes.length === 0" class="mt-2 text-xs text-slate-500">No span attributes.</p>
				</div>
			</section>
		</main>

		<main v-else class="flex-1 overflow-y-auto p-6">
			<p v-if="error" class="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>
			<p v-if="profiles.length === 0 && !error" class="text-sm text-slate-500">
				No integration profiles configured. Add them to <code class="font-mono">config/integration-profiles.json</code>.
			</p>

			<div class="space-y-4">
				<article v-for="profile in profiles" :key="`${profile.id}@${profile.version}`" class="rounded border border-slate-200 bg-white p-5">
					<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
						<h2 class="text-base font-semibold">{{ profile.name }}</h2>
						<span class="font-mono text-xs text-slate-500">{{ profile.id }}@{{ profile.version }}</span>
						<a v-if="profile.docsUrl" :href="profile.docsUrl" target="_blank" rel="noreferrer" class="text-xs font-medium text-emerald-700 hover:underline">
							Documentation
						</a>
					</div>
					<p class="mt-1 text-sm text-slate-600">{{ profile.description }}</p>

					<div class="mt-3 flex flex-wrap gap-2 text-xs">
						<span v-for="signal in SIGNALS" :key="signal" class="rounded px-2 py-0.5 font-medium" :class="CAPABILITY_CLASS[profile.signals[signal]]">
							{{ signal }} · {{ profile.signals[signal] }}
						</span>
					</div>

					<h3 class="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Setup</h3>
					<ol class="mt-1 list-decimal space-y-1 pl-5 text-sm text-slate-700">
						<li v-for="(step, index) in profile.setupSteps" :key="index">{{ step }}</li>
					</ol>

					<template v-if="profile.mappingSuggestions.length > 0">
						<h3 class="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Mapping suggestions</h3>
						<div class="mt-1 overflow-x-auto">
							<table class="w-full text-left text-sm">
								<thead class="text-xs uppercase tracking-wide text-slate-500">
									<tr>
										<th class="py-1 pr-4 font-medium">Source attribute</th>
										<th class="py-1 pr-4 font-medium">Target field</th>
										<th class="py-1 pr-4 font-medium">Required</th>
										<th class="py-1 font-medium">Note</th>
									</tr>
								</thead>
								<tbody>
									<tr v-for="mapping in profile.mappingSuggestions" :key="mapping.sourceAttribute + mapping.targetField" class="border-t border-slate-100">
										<td class="py-1 pr-4 font-mono text-xs">{{ mapping.sourceAttribute }}</td>
										<td class="py-1 pr-4 font-mono text-xs">{{ mapping.targetField }}</td>
										<td class="py-1 pr-4 text-xs">{{ mapping.required ? "yes" : "no" }}</td>
										<td class="py-1 text-xs text-slate-600">{{ mapping.note ?? "—" }}</td>
									</tr>
								</tbody>
							</table>
						</div>
					</template>

					<template v-if="profile.limitations.length > 0">
						<h3 class="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Limitations</h3>
						<ul class="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
							<li v-for="(limitation, index) in profile.limitations" :key="index">{{ limitation }}</li>
						</ul>
					</template>
				</article>
			</div>
		</main>
	</div>
</template>
