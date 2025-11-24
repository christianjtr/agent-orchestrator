<script setup lang="ts">
import { ref, computed } from 'vue';
import AgentStatusCard from './AgentStatusCard.vue';
import StatusMetric from './common/StatusMetric.vue';
import {
	generateSimpleAgentName,
	generateRandomNumber,
	generateRandomStatus
} from '@utils/generateRandomContent';

const MAX_AGENT_COUNT = 10;

const agentData = ref(
	Array.from({ length: MAX_AGENT_COUNT }).map(() => ({
		id: generateSimpleAgentName(),
		status: generateRandomStatus(),
		data: generateRandomNumber()
	}))
);

const statusSummary = computed(() => {
	const statusCounts = agentData.value.reduce(
		(summary, agent) => {
			const statusKey = agent.status;
			summary[statusKey] = (summary[statusKey] || 0) + 1;
			return summary;
		},
		{} as Record<string, number>
	);
	statusCounts.Total = agentData.value.length;

	return statusCounts;
});
</script>

<template>
	<div class="p-4">
		<div class="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
			<StatusMetric
				title="Total Agents"
				:value="statusSummary.Total ?? 0"
				text-color-class="text-primary/70"
			/>
			<StatusMetric title="Idle" :value="statusSummary.Idle ?? 0" />
			<StatusMetric
				title="Active"
				:value="statusSummary.Active ?? 0"
				text-color-class="text-green-700"
			/>
			<StatusMetric
				title="Error"
				:value="statusSummary.Error ?? 0"
				text-color-class="text-red-700"
			/>
		</div>

		<div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
			<div v-for="agent in agentData" :key="agent.id">
				<AgentStatusCard :="agent" />
			</div>
		</div>
	</div>
</template>

<style scoped></style>
