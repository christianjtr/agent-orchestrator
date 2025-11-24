<script setup lang="ts">
import { ref, defineProps, computed } from 'vue';
import type { LogEntry } from '@app-types/LogEntry';
import type { Status } from '@app-types/Status';

interface AgentLogPanelProps {
	logs: LogEntry[];
}

const { logs } = defineProps<AgentLogPanelProps>();
const searchTerm = ref('');

const statusColorMap: Record<Status, string> = {
	Active: 'color--green',
	Error: 'color--red',
	Idle: 'color--neutral'
};

const formatTime = () => {
	const userLocale = navigator.language;
	return new Date().toLocaleTimeString(userLocale, { hour12: false });
};

const filteredLogs = computed(() => {
	const term = searchTerm.value.toLowerCase().trim();

	if (!term) {
		return logs;
	}

	return logs.filter((logEntry) => {
		const messageMatch = logEntry.message.toLowerCase().includes(term);
		const statusMatch = logEntry.status.toLowerCase().includes(term);

		return messageMatch || statusMatch;
	});
});
</script>

<template>
	<div class="agent-log-panel">
		<div class="mb-3">
			<input
				v-model="searchTerm"
				type="text"
				placeholder="Filter logs Status or Message..."
				class="log-filter-input"
			/>
		</div>
		<ul class="log-list-wrapper">
			<li
				v-for="(logEntry, index) in filteredLogs"
				:key="index"
				class="log-item"
			>
				<div class="log-item__header">
					<span class="log-item__time">{{ formatTime() }}</span>
					<span :class="statusColorMap[logEntry.status]">
						{{ logEntry.status }}
					</span>
				</div>
				<p class="log-item__message" v-html="logEntry.message"></p>
			</li>
			<li
				v-if="filteredLogs.length === 0"
				class="log-item log-item--empty"
			>
				No logs match the filter "{{ searchTerm }}".
			</li>
		</ul>
	</div>
</template>

<style scoped>
@reference "@styles/style.css";
.agent-log-panel {
	@apply h-full grow min-h-0;
}

.log-list-wrapper {
	@apply list-none p-0 m-0 grow overflow-y-auto min-h-0;
}

.log-filter-input {
	@apply w-full p-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-primary focus:border-primary;
}

.log-item {
	@apply border-b border-gray-100 p-2 text-xs hover:bg-gray-100;
}

.log-item__header {
	@apply flex items-center mb-1 space-x-2 font-medium;
}

.log-item__time {
	@apply text-gray-400 font-mono;
}

.log-item__message {
	@apply wrap-break-word;
}

.log-item--empty {
	@apply text-gray-500 italic text-center p-4;
}
</style>
