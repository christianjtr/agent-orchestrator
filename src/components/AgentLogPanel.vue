<script setup lang="ts">
import { ref, defineProps, computed, watch } from 'vue';
import type { LogEntry } from '@app-types/LogEntry';
import type { Status } from '@app-types/Status';
import _debounce from 'lodash/debounce';

interface AgentLogPanelProps {
	logs: LogEntry[];
}

const { logs } = defineProps<AgentLogPanelProps>();

const statusColorMap: Record<Status, string> = {
	Active: 'color--green',
	Error: 'color--red',
	Idle: 'color--neutral'
};

const liveSearchTerm = ref('');
const debouncedSearchTerm = ref('');
const DEBOUNCE_DELAY_MS = 300;
const MIN_SEARCH_LENGTH = 3;

const updateDebouncedSearchTerm = (newTerm: string) => {
	debouncedSearchTerm.value = newTerm;
};

const debouncedUpdate = _debounce(updateDebouncedSearchTerm, DEBOUNCE_DELAY_MS);
watch(liveSearchTerm, (newTerm) => debouncedUpdate(newTerm));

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

const filteredLogs = computed(() => {
	const term = debouncedSearchTerm.value.toLowerCase().trim();

	if (!term || term.length < MIN_SEARCH_LENGTH) {
		return logs;
	}

	return logs.filter((logEntry) => {
		const messageMatch = logEntry.message.toLowerCase().includes(term);
		return messageMatch;
	});
});
</script>

<template>
	<div class="agent-log-panel">
		<div class="mb-3">
			<input
				v-model="liveSearchTerm"
				type="text"
				:placeholder="`Filter message (min ${MIN_SEARCH_LENGTH} chars)...`"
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
					<span class="log-item__time">{{
						formatTime(logEntry.dateTime as Date)
					}}</span>
					<span :class="statusColorMap[logEntry.status]">
						{{ logEntry.status }}
					</span>
				</div>
				<p class="log-item__message" v-html="logEntry.message"></p>
			</li>
			<li
				v-if="
					filteredLogs.length === 0 &&
					debouncedSearchTerm.length >= MIN_SEARCH_LENGTH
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
	height: calc(100vh - 20rem);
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
