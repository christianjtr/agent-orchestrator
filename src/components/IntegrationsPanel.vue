<script setup lang="ts">
import type { IntegrationProfile, SignalCapability } from "../types";

const SIGNALS = ["traces", "metrics", "logs"] as const;
const CAPABILITY_CLASS: Record<SignalCapability, string> = {
	supported: "bg-emerald-100 text-emerald-800",
	beta: "bg-amber-100 text-amber-800",
	unverified: "bg-slate-100 text-slate-600",
	unsupported: "bg-rose-100 text-rose-700",
};

defineProps<{
	profiles: IntegrationProfile[];
	error: string | null;
}>();
</script>

<template>
	<main class="flex-1 overflow-y-auto p-6">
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
</template>
