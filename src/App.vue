<script setup lang="ts">
/** biome-ignore-all assist/source/organizeImports: <explanation> */
import { reactive } from 'vue';
import { DashboardLayout, Header } from './layout';
import AgentStatusBoard from '@components/AgentStatusBoard.vue';
import AgentLogPanel from '@components/AgentLogPanel.vue';
import {
	generateRandomAgents,
	generateRandomLogEntry
} from '@utils/generateRandomContent';
import type { Agent } from '@app-types/Agent';

const MAX_AGENT_COUNT = 50;

const data = reactive(generateRandomAgents(MAX_AGENT_COUNT));
const log = generateRandomLogEntry(data[0] as Agent);
</script>

<template>
	<Header />
	<main>
		<DashboardLayout>
			<template v-slot:main-content>
				<AgentStatusBoard :data="data" />
			</template>
			<template v-slot:aside-content>
				<AgentLogPanel :logs="[log, log, log, log]" />
			</template>
		</DashboardLayout>
	</main>
</template>
