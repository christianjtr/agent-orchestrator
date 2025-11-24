<script setup lang="ts">
/** biome-ignore-all assist/source/organizeImports: <explanation> */
import { DashboardLayout, Header } from './layout';
import AgentStatusBoard from '@components/AgentStatusBoard.vue';
import AgentLogPanel from '@components/AgentLogPanel.vue';
import { useAgentData } from '@composables/useAgentData';

const {
	agents,
	logs,
	toggleBurstMode,
	startSimulation,
	stopSimulation,
	isRunning,
	isBurstActive
} = useAgentData();
</script>

<template>
	<Header />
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
