<script setup lang="ts">
/** biome-ignore-all assist/source/organizeImports: <explanation> */
import { ref } from 'vue';
import { DashboardLayout, Header } from './layout';
import AgentStatusBoard from '@components/AgentStatusBoard.vue';
import {
	generateSimpleAgentName,
	generateRandomStatus,
	generateRandomNumber
} from '@utils/generateRandomContent';

const MAX_AGENT_COUNT = 100;

const data = ref(
	Array.from({ length: MAX_AGENT_COUNT }).map(() => ({
		id: generateSimpleAgentName(),
		status: generateRandomStatus(),
		data: generateRandomNumber()
	}))
);
</script>

<template>
	<Header />
	<main>
		<DashboardLayout>
			<template v-slot:main-content>
				<AgentStatusBoard :agentData="data" />
			</template>
			<template v-slot:aside-content>ASIDE CONTENT...</template>
		</DashboardLayout>
	</main>
</template>
