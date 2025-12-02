<script setup lang="ts">
/** biome-ignore-all assist/source/organizeImports: <explanation> */
import { DashboardLayout, Header } from './layout';
import AgentStatusBoard from '@components/AgentStatusBoard.vue';
import AgentLogPanel from '@components/AgentLogPanel.vue';
import { useAgentData } from '@composables/useAgentData';
import Switch from '@components/common/Switch.vue';
import BurstModeButton from '@components/BurstModeButton.vue';

const {
	agents,
	logs,
	isRunning,
	isBurstActive,
	startSimulation,
	stopSimulation,
	toggleBurstMode
} = useAgentData({
	initialAgentCount: 10,
	isBatchUpdate: false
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
			<BurstModeButton
				:is-burst-active="isBurstActive"
				:is-simulation-running="isRunning"
				@click="toggleBurstMode"
			/>
		</template>
	</Header>
	<main>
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
