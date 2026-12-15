<script setup lang="ts">
import { WINDOW_PRESETS, type WindowPreset } from "../composables/useConsole";
import { formatBucketDay, formatCost, formatErrorRate, formatNumber } from "../utils/format";
import type { MetricsSummary } from "../types";

defineProps<{
	metrics: MetricsSummary | null;
	error: string | null;
	windowPreset: WindowPreset;
	windowLabel: string;
}>();

const emit = defineEmits<{
	setWindowPreset: [preset: WindowPreset];
}>();
</script>

<template>
	<main class="flex-1 overflow-y-auto p-6">
		<p v-if="error" class="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>
		<p v-if="!metrics && !error" class="text-sm text-slate-500">Loading metrics…</p>
		<template v-else-if="metrics">
			<div class="mb-4 flex flex-wrap items-center gap-3">
				<div class="flex gap-1 rounded bg-slate-100 p-1 text-sm" aria-label="Metrics time window">
					<button
						v-for="preset in WINDOW_PRESETS"
						:key="preset.id"
						type="button"
						class="rounded px-3 py-1.5 font-medium"
						:class="windowPreset === preset.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'"
						:aria-pressed="windowPreset === preset.id"
						@click="emit('setWindowPreset', preset.id)"
					>
						{{ preset.label }}
					</button>
				</div>
				<p class="text-xs text-slate-500">{{ windowLabel }}</p>
			</div>

			<p v-if="metrics.totals.runs === 0" class="rounded border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
				No runs in this window. Send the deterministic mock with <code class="font-mono">pnpm server:mock</code> or pick a wider window.
			</p>

			<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
				<article class="rounded border border-slate-200 bg-white p-4">
					<h2 class="text-xs font-semibold uppercase tracking-wide text-slate-500">Runs</h2>
					<p class="mt-1 text-2xl font-semibold">{{ formatNumber(metrics.totals.runs) }}</p>
				</article>
				<article class="rounded border border-slate-200 bg-white p-4">
					<h2 class="text-xs font-semibold uppercase tracking-wide text-slate-500">Errors</h2>
					<p class="mt-1 text-2xl font-semibold">{{ formatNumber(metrics.totals.errors) }}</p>
					<p class="text-xs text-slate-500">{{ formatErrorRate(metrics.totals.runs, metrics.totals.errors) }} of runs</p>
				</article>
				<article class="rounded border border-slate-200 bg-white p-4">
					<h2 class="text-xs font-semibold uppercase tracking-wide text-slate-500">Input tokens</h2>
					<p class="mt-1 text-2xl font-semibold">{{ formatNumber(metrics.totals.inputTokens) }}</p>
				</article>
				<article class="rounded border border-slate-200 bg-white p-4">
					<h2 class="text-xs font-semibold uppercase tracking-wide text-slate-500">Output tokens</h2>
					<p class="mt-1 text-2xl font-semibold">{{ formatNumber(metrics.totals.outputTokens) }}</p>
				</article>
				<article class="rounded border border-slate-200 bg-white p-4">
					<h2 class="text-xs font-semibold uppercase tracking-wide text-slate-500">Estimated cost</h2>
					<p class="mt-1 text-2xl font-semibold">{{ formatCost(metrics.totals.estimatedTotalCost, metrics.totals.currency) }}</p>
					<p class="text-xs text-slate-500">Estimate from pricing config</p>
				</article>
			</div>
			<p v-if="metrics.totals.unpricedModels.length > 0" class="mt-2 text-xs text-amber-700">
				Unpriced models (cost shown as —): {{ metrics.totals.unpricedModels.join(", ") }}
			</p>

			<section class="mt-6 rounded border border-slate-200 bg-white p-4">
				<h2 class="text-sm font-semibold">Providers (top)</h2>
				<p v-if="metrics.providers.length === 0" class="mt-2 text-sm text-slate-500">No providers reported.</p>
				<div v-else class="mt-2 overflow-x-auto">
					<table class="w-full text-left text-sm">
						<thead class="text-xs uppercase tracking-wide text-slate-500">
							<tr>
								<th class="py-1 pr-4 font-medium">Provider</th>
								<th class="py-1 pr-4 text-right font-medium">Runs</th>
								<th class="py-1 pr-4 text-right font-medium">Error rate</th>
								<th class="py-1 pr-4 text-right font-medium">Input</th>
								<th class="py-1 pr-4 text-right font-medium">Output</th>
								<th class="py-1 pr-4 text-right font-medium">Total tokens</th>
								<th class="py-1 text-right font-medium">Est. cost</th>
							</tr>
						</thead>
						<tbody>
							<tr v-for="provider in metrics.providers" :key="provider.key ?? 'unknown-provider'" class="border-t border-slate-100">
								<td class="py-1 pr-4">{{ provider.key ?? "(unknown)" }}</td>
								<td class="py-1 pr-4 text-right">{{ formatNumber(provider.runs) }}</td>
								<td class="py-1 pr-4 text-right">{{ formatErrorRate(provider.runs, provider.errors) }}</td>
								<td class="py-1 pr-4 text-right">{{ formatNumber(provider.inputTokens) }}</td>
								<td class="py-1 pr-4 text-right">{{ formatNumber(provider.outputTokens) }}</td>
								<td class="py-1 pr-4 text-right">{{ formatNumber(provider.inputTokens + provider.outputTokens) }}</td>
								<td class="py-1 text-right">{{ formatCost(provider.estimatedCost, metrics.totals.currency) }}</td>
							</tr>
						</tbody>
					</table>
				</div>
			</section>

			<div class="mt-4 grid gap-4 xl:grid-cols-2">
				<section class="rounded border border-slate-200 bg-white p-4">
					<h2 class="text-sm font-semibold">Agents</h2>
					<p v-if="metrics.agents.length === 0" class="mt-2 text-sm text-slate-500">No agent names reported.</p>
					<div v-else class="mt-2 overflow-x-auto">
						<table class="w-full text-left text-sm">
							<thead class="text-xs uppercase tracking-wide text-slate-500">
								<tr>
									<th class="py-1 pr-4 font-medium">Agent</th>
									<th class="py-1 pr-4 text-right font-medium">Runs</th>
									<th class="py-1 pr-4 text-right font-medium">Errors</th>
									<th class="py-1 pr-4 text-right font-medium">Input</th>
									<th class="py-1 text-right font-medium">Output</th>
								</tr>
							</thead>
							<tbody>
								<tr v-for="agent in metrics.agents" :key="agent.key ?? 'unknown-agent'" class="border-t border-slate-100">
									<td class="py-1 pr-4">{{ agent.key ?? "(unknown)" }}</td>
									<td class="py-1 pr-4 text-right">{{ formatNumber(agent.runs) }}</td>
									<td class="py-1 pr-4 text-right">{{ formatNumber(agent.errors) }}</td>
									<td class="py-1 pr-4 text-right">{{ formatNumber(agent.inputTokens) }}</td>
									<td class="py-1 text-right">{{ formatNumber(agent.outputTokens) }}</td>
								</tr>
							</tbody>
						</table>
					</div>
				</section>

				<section class="rounded border border-slate-200 bg-white p-4">
					<h2 class="text-sm font-semibold">Models</h2>
					<p v-if="metrics.models.length === 0" class="mt-2 text-sm text-slate-500">No models reported.</p>
					<div v-else class="mt-2 overflow-x-auto">
						<table class="w-full text-left text-sm">
							<thead class="text-xs uppercase tracking-wide text-slate-500">
								<tr>
									<th class="py-1 pr-4 font-medium">Model</th>
									<th class="py-1 pr-4 text-right font-medium">Runs</th>
									<th class="py-1 pr-4 text-right font-medium">Errors</th>
									<th class="py-1 pr-4 text-right font-medium">Input</th>
									<th class="py-1 text-right font-medium">Output</th>
								</tr>
							</thead>
							<tbody>
								<tr v-for="model in metrics.models" :key="model.key ?? 'unknown-model'" class="border-t border-slate-100">
									<td class="py-1 pr-4">{{ model.key ?? "(unknown)" }}</td>
									<td class="py-1 pr-4 text-right">{{ formatNumber(model.runs) }}</td>
									<td class="py-1 pr-4 text-right">{{ formatNumber(model.errors) }}</td>
									<td class="py-1 pr-4 text-right">{{ formatNumber(model.inputTokens) }}</td>
									<td class="py-1 text-right">{{ formatNumber(model.outputTokens) }}</td>
								</tr>
							</tbody>
						</table>
					</div>
				</section>
			</div>

			<section class="mt-4 rounded border border-slate-200 bg-white p-4">
				<h2 class="text-sm font-semibold">Tools</h2>
				<p v-if="metrics.tools.length === 0" class="mt-2 text-sm text-slate-500">No tool calls reported.</p>
				<div v-else class="mt-2 overflow-x-auto">
					<table class="w-full text-left text-sm">
						<thead class="text-xs uppercase tracking-wide text-slate-500">
							<tr>
								<th class="py-1 pr-4 font-medium">Tool</th>
								<th class="py-1 pr-4 text-right font-medium">Calls</th>
								<th class="py-1 text-right font-medium">Errors</th>
							</tr>
						</thead>
						<tbody>
							<tr v-for="tool in metrics.tools" :key="tool.key ?? 'unknown-tool'" class="border-t border-slate-100">
								<td class="py-1 pr-4">{{ tool.key ?? "(unknown)" }}</td>
								<td class="py-1 pr-4 text-right">{{ formatNumber(tool.calls) }}</td>
								<td class="py-1 text-right">{{ formatNumber(tool.errors) }}</td>
							</tr>
						</tbody>
					</table>
				</div>
			</section>

			<section class="mt-4 rounded border border-slate-200 bg-white p-4">
				<h2 class="text-sm font-semibold">Trend (daily, UTC)</h2>
				<p v-if="metrics.buckets.length === 0" class="mt-2 text-sm text-slate-500">No runs in this window.</p>
				<div v-else class="mt-2 overflow-x-auto">
					<table class="w-full text-left text-sm">
						<thead class="text-xs uppercase tracking-wide text-slate-500">
							<tr>
								<th class="py-1 pr-4 font-medium">Day</th>
								<th class="py-1 pr-4 text-right font-medium">Runs</th>
								<th class="py-1 pr-4 text-right font-medium">Errors</th>
								<th class="py-1 pr-4 text-right font-medium">Input</th>
								<th class="py-1 pr-4 text-right font-medium">Output</th>
								<th class="py-1 text-right font-medium">Est. cost</th>
							</tr>
						</thead>
						<tbody>
							<tr v-for="bucket in metrics.buckets" :key="bucket.bucketStart" class="border-t border-slate-100">
								<td class="py-1 pr-4">{{ formatBucketDay(bucket.bucketStart) }}</td>
								<td class="py-1 pr-4 text-right">{{ formatNumber(bucket.runs) }}</td>
								<td class="py-1 pr-4 text-right">{{ formatNumber(bucket.errors) }}</td>
								<td class="py-1 pr-4 text-right">{{ formatNumber(bucket.inputTokens) }}</td>
								<td class="py-1 pr-4 text-right">{{ formatNumber(bucket.outputTokens) }}</td>
								<td class="py-1 text-right">{{ formatCost(bucket.estimatedCost, metrics.totals.currency) }}</td>
							</tr>
						</tbody>
					</table>
				</div>
			</section>

			<p class="mt-4 text-xs text-slate-500">
				Token totals cover runs that reported usage. Cost is an estimate from configured pricing; unpriced usage is shown as —.
			</p>
		</template>
	</main>
</template>
