<script setup lang="ts">
import { computed } from 'vue';
import type { Status } from '@app-types/Status';

interface AgentStatusCardProps {
	id: string;
	status: Status;
	data: number;
}

const { id, status, data } = defineProps<AgentStatusCardProps>();

const statusClasses = computed(() => {
	const statusClassesMap: Record<Status, string> = {
		Active: 'status--active',
		Error: 'status--error',
		Idle: 'status--idle'
	};

	return statusClassesMap[status] ?? 'status--idle';
});
</script>

<template>
	<div class="status-card" :title="id">
		<h3>{{ id }}</h3>
		<div class="flex items-center justify-between mb-3">
			<span class="status" :class="statusClasses">
				<svg
					class="mr-1"
					width="8"
					height="8"
					viewBox="0 0 8 8"
					fill="currentColor"
				>
					<circle cx="4" cy="4" r="4" />
				</svg>
				{{ status }}
			</span>
		</div>
		<div class="flex flex-col">
			<span class="status-card__data-title">Data Value</span>
			<span class="status-card__data-value">
				{{ data }}
			</span>
		</div>
	</div>
</template>

<style scoped>
@reference "@styles/style.css";

.status-card {
	@apply bg-white p-5 rounded-xl border border-gray-200 hover:shadow-xs hover:bg-primary/5;
}

.status-card h3 {
	@apply text-base font-semibold text-gray-700 truncate capitalize mb-3;
}

.status {
	@apply inline-flex items-center text-xs font-semibold px-3 py-1 rounded-full border;
}

.status-card__data-title {
	@apply text-sm text-gray-500 mb-1;
}

.status-card__data-value {
	@apply text-3xl font-extrabold text-gray-900 leading-none;
}

.status--active {
	@apply color--green;
	background: --alpha(var(--color-status-active) / 5%);
}
.status--error {
	@apply color--red;
	background: --alpha(var(--color-status-error) / 5%);
}
.status--idle {
	@apply color--neutral bg-gray-100/5;
}
</style>
