<script setup lang="ts">
interface BurstModeButtonProps {
	isSimulationRunning: boolean;
	isBurstActive: boolean;
	onClick: () => void;
}

const {
	isSimulationRunning,
	isBurstActive,
	onClick: callbackHandler
} = defineProps<BurstModeButtonProps>();
</script>
<template>
	<button
		name="burst-mode-button"
		@click="callbackHandler"
		:disabled="!isSimulationRunning"
		class="burst-mode-button"
		:class="[
			isBurstActive && 'burst-mode-button--active',
			!isSimulationRunning && 'burst-mode-button--disabled'
		]"
	>
		{{ isBurstActive ? '🐌 Normal Rate' : '🚀 Burst Rate' }}
	</button>
</template>

<script setup lang="ts"></script>

<style scoped>
@reference "@styles/style.css";

.burst-mode-button {
	@apply px-4 py-2 rounded-full font-bold transition-colors shadow-md text-sm bg-yellow-300 hover:bg-yellow-400 text-gray-800;
}
.burst-mode-button--active {
	@apply bg-yellow-600 hover:bg-yellow-700 text-white;
}
.burst-mode-button--disabled {
	@apply opacity-50 cursor-not-allowed;
}
</style>
