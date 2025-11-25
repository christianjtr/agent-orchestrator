import { ref, computed, watch } from 'vue';
import _debounce from 'lodash/debounce';
import type { LogEntry } from '@app-types/LogEntry';

const DEBOUNCE_DELAY_MS = 300;
const MIN_SEARCH_LENGTH = 3;

export function useLogFiltering(logs: LogEntry[], opts?: { debounceDelayMS?: number; minSearchLength?: number }) {
    const { debounceDelayMS = DEBOUNCE_DELAY_MS, minSearchLength = MIN_SEARCH_LENGTH } = opts || {};
    
    const liveSearchTerm = ref('');
    const debouncedSearchTerm = ref('');

    const updateDebouncedSearchTerm = (newTerm: string) => {
        debouncedSearchTerm.value = newTerm;
    };
    
    const debouncedUpdate = _debounce(updateDebouncedSearchTerm, debounceDelayMS);
    
    watch(liveSearchTerm, (newTerm) => debouncedUpdate(newTerm));

    const filteredLogs = computed(() => {
        const term = debouncedSearchTerm.value.toLowerCase().trim();

        if (!term || term.length < minSearchLength) {
            return logs;
        }

        const filtered = logs.filter((logEntry) => {
            if (!term || term.length < minSearchLength) {
                return true;
            }
            
            return logEntry.message.toLowerCase().includes(term);
        })

        return filtered;
    });

    return {
        liveSearchTerm,
        debouncedSearchTerm,
        filteredLogs,
        minSearchLength
    };
}
