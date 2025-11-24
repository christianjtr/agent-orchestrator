<script setup lang="ts">
/** biome-ignore-all assist/source/organizeImports: <explanation> */
import { DashboardLayout, Header } from './layout';
import AgentStatusBoard from '@components/AgentStatusBoard.vue';
import AgentLogPanel from '@components/AgentLogPanel.vue';
import { useAgentData } from '@composables/useAgentData';

// const { agents, logs } = useAgentData();
</script>

<template>
	<Header />
	<main>
		<DashboardLayout>
			<template v-slot:main-content>
				<AgentStatusBoard :data="[]" />
			</template>
			<template v-slot:aside-content>
				<AgentLogPanel :logs="[]" />
			</template>
		</DashboardLayout>
	</main>
</template>
