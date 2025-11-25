<script setup lang="ts">
/** biome-ignore-all assist/source/organizeImports: <explanation> */
import { DashboardLayout, Header } from './layout';
import AgentStatusBoard from '@components/AgentStatusBoard.vue';
import AgentLogPanel from '@components/AgentLogPanel.vue';
import { useAgentData } from '@composables/useAgentData';
import Switch from '@components/common/Switch.vue';

const { agents, logs, isRunning, startSimulation, stopSimulation } =
	useAgentData({
		initialAgentCount: 10
	});

function handleOnChange(value: boolean) {
	if (value) {
		startSimulation();
		return;
	}
	stopSimulation();
}
</script>

<template>
	<Header :animate-brand-icon="isRunning">
		<template v-slot:end-controls>
			<Switch
				on-label="Start simulation"
				off-label="Stop simulation"
				@on-change="handleOnChange"
			/>
		</template>
	</Header>
	<main>
		<!-- 🎯 2. Burst Mode Toggle Button -->
		<!-- <button
			@click="() => {}"
			:disabled="!isRunning"
			:class="[
				'px-4 py-2 rounded-lg font-bold transition-colors shadow-md text-sm',
				isBurstActive
					? 'bg-yellow-600 hover:bg-yellow-700 text-white'
					: 'bg-yellow-300 hover:bg-yellow-400 text-gray-800',
				!isRunning && 'opacity-50 cursor-not-allowed'
			]"
			title="Toggles between 1000ms (Normal) and 20ms (Burst) update intervals"
		>
			{{ isBurstActive ? '🐌 Normal Rate' : '🚀 Burst Rate' }}
		</button> -->
		<DashboardLayout>
			<template v-slot:main-content>
				<AgentStatusBoard :data="agents" />
			</template>
			<template v-slot:aside-content>
				<AgentLogPanel :logs="logs" />
			</template>
		</DashboardLayout>
	</main>
</template>
