<script setup lang="ts">
import { DashboardLayout, Header } from './layout';
import AgentStatusBoard from '@components/AgentStatusBoard.vue';
</script>

<template>
	<Header />
	<main>
		<DashboardLayout>
			<template v-slot:main-content>
				<AgentStatusBoard />
			</template>
			<template v-slot:aside-content>ASIDE CONTENT...</template>
		</DashboardLayout>
	</main>
</template>
