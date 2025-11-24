<script setup lang="ts">
import { computed, defineProps } from 'vue';
import AgentStatusCard from './AgentStatusCard.vue';
import StatusMetric from './common/StatusMetric.vue';
import type { Status } from '@app-types/Status';
import type { Agent } from '@app-types/Agent';

interface AgentStatusBoardProps {
	agentData: Agent[];
}

const { agentData } = defineProps<AgentStatusBoardProps>();

const statusSummary = computed(() => {
	const statusCounts: Record<Status | 'Total', number> = agentData.reduce(
		(summary, agent) => {
			const statusKey = agent.status;
			summary[statusKey] = (summary[statusKey] || 0) + 1;
			return summary;
		},
		{} as Record<Status | 'Total', number>
	);
	statusCounts.Total = agentData.length;

	return statusCounts;
});
</script>

<template>
	<div class="agent-board-wrapper">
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
			<div v-for="agent in agentData" :key="agent.id">
				<AgentStatusCard :="agent" />
			</div>
		</div>
	</div>
</template>

<style scoped>
@reference "@styles/style.css";

.agent-board-wrapper {
	@apply flex flex-col;
	height: calc(100vh - 17rem);
}

.grid-container {
	@apply grid grid-cols-2 sm:grid-cols-4 gap-4;
}

.scrollable-content {
	@apply overflow-y-auto min-h-0;
}
</style>
