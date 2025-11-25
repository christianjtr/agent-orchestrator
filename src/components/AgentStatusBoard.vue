<script setup lang="ts">
import { computed } from 'vue';
import AgentStatusCard from './AgentStatusCard.vue';
import StatusMetric from './common/StatusMetric.vue';
import type { Status } from '@app-types/Status';
import type { Agent } from '@app-types/Agent';

interface AgentStatusBoardProps {
	data: Agent[];
}

const { data } = defineProps<AgentStatusBoardProps>();

const statusSummary = computed(() => {
	const statusCounts: Record<Status | 'Total', number> = data.reduce(
		(summary, agent) => {
			const statusKey = agent.status;
			summary[statusKey] = (summary[statusKey] || 0) + 1;
			return summary;
		},
		{} as Record<Status | 'Total', number>
	);
	statusCounts.Total = data.length;

	return statusCounts;
});
</script>

<template>
	<div class="agent-board">
		<div class="grid-container mb-6">
			<StatusMetric
				title="Total Agents"
				:value="statusSummary.Total ?? 0"
				text-color-class="text-primary/80"
			/>
			<StatusMetric title="Idle" :value="statusSummary.Idle ?? 0" />
			<StatusMetric
				title="Active"
				:value="statusSummary.Active ?? 0"
				text-color-class="color--green"
			/>
			<StatusMetric
				title="Error"
				:value="statusSummary.Error ?? 0"
				text-color-class="color--red"
			/>
		</div>
		<div class="grid-container scrollable-content px-1">
			<div v-if="data.length === 0" class="empty-state-container">
				<div class="empty-state-content">
					<h2 class="text-orange-500 uppercase text-sm font-semibold">
						No Agents Found
					</h2>
					<p class="text-gray-500 text-sm">
						There are currently no agents running or available to
						display. Please start the simulation or check the
						connection status.
					</p>
				</div>
			</div>
			<div v-else v-for="agent in data" :key="agent.id">
				<AgentStatusCard :="agent" />
			</div>
		</div>
	</div>
</template>

<style scoped>
@reference "@styles/style.css";

.agent-board {
	@apply flex flex-col;
	height: calc(100vh - 17rem);
}

.grid-container {
	@apply grid grid-cols-2 sm:grid-cols-4 gap-4;
}

.scrollable-content {
	@apply overflow-y-auto min-h-0;
}

.empty-state-container {
	@apply flex justify-center h-full w-full items-center text-center p-10 lg:p-52 text-sm;
	grid-column: 1 / -1;
}
</style>
