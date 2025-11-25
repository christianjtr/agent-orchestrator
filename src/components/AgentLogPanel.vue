<script setup lang="ts">
import type { LogEntry } from '@app-types/LogEntry';
import type { Status } from '@app-types/Status';
import _debounce from 'lodash/debounce';
import { useLogFiltering } from '@composables/useLogFiltering';

interface AgentLogPanelProps {
	logs: LogEntry[];
}

const { logs } = defineProps<AgentLogPanelProps>();

const { liveSearchTerm, debouncedSearchTerm, filteredLogs, minSearchLength } =
	useLogFiltering(logs);

const statusColorMap: Record<Status, string> = {
	Active: 'color--green',
	Error: 'color--red',
	Idle: 'color--neutral'
};

const formatTime = (date: Date): string => {
	const userLocale = navigator.language;

	return date.toLocaleString(userLocale, {
		weekday: 'short',
		month: 'short',
		day: '2-digit',
		year: 'numeric',
		hour: 'numeric',
		minute: '2-digit',
		second: '2-digit',
		hour12: false
	});
};
</script>

<template>
	<div class="agent-log-panel">
		<div class="mb-3">
			<input
				v-model="liveSearchTerm"
				type="text"
				:placeholder="`Filter message (min ${minSearchLength} chars)...`"
				class="log-filter-input"
			/>
		</div>
		<div class="log-count-display">
			Displaying {{ filteredLogs.length }} logs.
		</div>
		<ul class="log-list-wrapper">
			<li
				v-for="(logEntry, index) in filteredLogs"
				:key="index"
				class="log-item"
			>
				<div class="log-item__header">
					<span class="log-item__time">{{
						formatTime(logEntry.dateTime as Date)
					}}</span>
					<span :class="statusColorMap[logEntry.agent.status]">
						{{ logEntry.agent.status }}
					</span>
				</div>
				<p class="log-item__message" v-html="logEntry.message"></p>
			</li>
			<li
				v-if="
					filteredLogs.length === 0 &&
					debouncedSearchTerm.length >= minSearchLength
				"
				class="log-item log-item--empty"
			>
				No logs match the filter "{{ debouncedSearchTerm }}".
			</li>
			<li
				v-else-if="
					filteredLogs.length === 0 && liveSearchTerm.length > 0
				"
				class="log-item log-item--empty"
			>
				Start typing or pause to apply filter...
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
	@apply list-none overflow-y-auto;
	height: calc(100vh - 21rem);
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

.log-count-display {
	@apply text-sm text-primary mb-2 p-1 border-b border-gray-200;
}
</style>
