<script setup lang="ts">
import { ref } from "vue";
import IntegrationsPanel from "./components/IntegrationsPanel.vue";
import MetricsPanel from "./components/MetricsPanel.vue";
import TracesPanel from "./components/TracesPanel.vue";
import { useConsole } from "./composables/useConsole";

const activeView = ref<"traces" | "metrics" | "integrations">("traces");
const consoleState = useConsole();
</script>

<template>
	<div class="flex h-screen flex-col bg-slate-50 text-slate-900">
		<header class="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
			<div class="flex items-center gap-6">
				<div>
					<h1 class="text-lg font-semibold">Agent Orchestrator</h1>
					<p class="text-sm text-slate-500">OTLP traces, run metrics, and integration profiles</p>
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
						:class="activeView === 'metrics' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'"
						:aria-pressed="activeView === 'metrics'"
						@click="activeView = 'metrics'"
					>
						Metrics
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
				<span v-if="consoleState.counters.value">{{ consoleState.counters.value.storedSpans }}spans · {{ consoleState.counters.value.rejectedSpans }}rejected</span>
				<span v-if="consoleState.updatedAt.value">Updated {{ consoleState.updatedAt.value }}</span>
				<button type="button" class="rounded bg-slate-900 px-3 py-1.5 font-medium text-white disabled:opacity-50" :disabled="consoleState.loading.value" @click="consoleState.refresh()">
					{{ consoleState.loading.value ? "Refreshing…" : "Refresh" }}
				</button>
			</div>
		</header>

		<TracesPanel
			v-if="activeView === 'traces'"
			:traces="consoleState.traces.value"
			:selected-trace="consoleState.selectedTrace.value"
			:span-tree="consoleState.spanTree.value"
			:selected-span-id="consoleState.selectedSpanId.value"
			:selected-span="consoleState.selectedSpan.value"
			:error="consoleState.error.value"
			@select-trace="consoleState.selectTrace"
			@select-span="consoleState.selectSpan"
		/>

		<MetricsPanel
			v-else-if="activeView === 'metrics'"
			:metrics="consoleState.metrics.value"
			:error="consoleState.error.value"
			:window-preset="consoleState.windowPreset.value"
			:window-label="consoleState.windowLabel()"
			@set-window-preset="consoleState.setWindowPreset"
		/>

		<IntegrationsPanel
			v-else
			:profiles="consoleState.profiles.value"
			:error="consoleState.error.value"
		/>
	</div>
</template>
