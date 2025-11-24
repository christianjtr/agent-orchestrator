<script setup lang="ts">
interface StatusMetricProps {
	title: string;
	value: number;
	textColorClass?: string;
}

const { title, value, textColorClass } = defineProps<StatusMetricProps>();
</script>

<template>
	<div class="status-metric" :class="textColorClass || 'color--neutral'">
		{{ title }}: {{ value }}
	</div>
</template>

<style scoped>
@reference "@styles/style.css";

.status-metric {
	@apply bg-gray-100 p-3 rounded-lg border border-gray-200 font-medium;
}
</style>
