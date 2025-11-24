<script setup lang="ts">
import { computed } from 'vue';

interface AgentStatusCardProps {
	id: string;
	status: 'Active' | 'Idle' | 'Error' | string;
	data: number;
}

const props = defineProps<AgentStatusCardProps>();

// Computed property to determine status-specific Tailwind classes
const statusClasses = computed(() => {
	switch (props.status) {
		case 'Active':
			return 'bg-green-100 text-green-700 border-green-400';
		case 'Error':
			return 'bg-red-100 text-red-700 border-red-400';
		case 'Idle':
		default:
			return 'bg-gray-100 text-gray-500 border-gray-400';
	}
});

const formattedDataValue = computed(() => props.data.toLocaleString());
</script>

<template>
	<div
		class="bg-white p-5 rounded-xl border border-gray-200 transition-all duration-200 hover:shadow-xs hover:bg-primary/5 spaca-y-3"
		:title="id"
	>
		<h3
			class="text-base font-semibold text-gray-700 truncate capitalize mb-3"
		>
			{{ id }}
		</h3>

		<div class="flex items-center justify-between mb-3">
			<span
				class="inline-flex items-center text-xs font-semibold px-3 py-1 rounded-full border"
				:class="statusClasses"
			>
				<svg class="w-2 h-2 mr-1" viewBox="0 0 8 8" fill="currentColor">
					<circle cx="4" cy="4" r="4" />
				</svg>
				{{ status }}
			</span>
		</div>
		<div class="flex flex-col">
			<span class="text-sm text-gray-500 mb-1">Data Value</span>
			<span class="text-3xl font-extrabold text-gray-900 leading-none">
				{{ formattedDataValue }}
			</span>
		</div>
	</div>
</template>

<style scoped>
/* No custom styles needed, all handled by Tailwind utilities */
</style>
