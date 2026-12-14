<script setup lang="ts">
import { formatAttributeValue, formatDuration, formatTimestamp, isErrorStatus } from "../tree";
import type { SpanNode } from "../tree";
import type { StoredSpan, TraceSummary } from "../types";

defineProps<{
	traces: TraceSummary[];
	selectedTrace: TraceSummary | null;
	spanTree: SpanNode[];
	selectedSpanId: string | null;
	selectedSpan: StoredSpan | null;
	error: string | null;
}>();

const emit = defineEmits<{
	selectTrace: [traceId: string];
	selectSpan: [spanId: string];
}>();
</script>

<template>
	<main class="grid flex-1 grid-cols-[320px_1fr] overflow-hidden">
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
				@click="emit('selectTrace', trace.traceId)"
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
						@click="emit('selectSpan', node.span.spanId)"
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
</template>
