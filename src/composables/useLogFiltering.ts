import { ref, computed, watch } from 'vue';
import _debounce from 'lodash/debounce';
import type { LogEntry } from '@app-types/LogEntry';

const DEBOUNCE_DELAY_MS = 300;
const MIN_SEARCH_LENGTH = 3;

type SortDirection = "asc" | "desc";

export function useLogFiltering(logs: LogEntry[], opts?: { debounceDelayMS?: number; minSearchLength?: number, initialSortDirection?: SortDirection }) {
    const { debounceDelayMS = DEBOUNCE_DELAY_MS, minSearchLength = MIN_SEARCH_LENGTH, initialSortDirection = "desc" } = opts || {};
    
    const liveSearchTerm = ref('');
    const debouncedSearchTerm = ref('');
    const sortDirection = ref<SortDirection>(initialSortDirection); 

    const updateDebouncedSearchTerm = (newTerm: string) => {
        debouncedSearchTerm.value = newTerm;
    };
    
    const debouncedUpdate = _debounce(updateDebouncedSearchTerm, debounceDelayMS);
    
    watch(liveSearchTerm, (newTerm) => debouncedUpdate(newTerm));

    const compareLogEntries = (a: LogEntry, b: LogEntry) => {
        const timeA = (a.dateTime instanceof Date ? a.dateTime.getTime() : new Date(a.dateTime).getTime());
        const timeB = (b.dateTime instanceof Date ? b.dateTime.getTime() : new Date(b.dateTime).getTime());
        
        let result = timeB - timeA;

        if (sortDirection.value === 'asc') {
            result = timeA - timeB;
        }

        return result;
    };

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
        .slice()
        .sort(compareLogEntries);

        return filtered
    });

    return {
        liveSearchTerm,
        debouncedSearchTerm,
        filteredLogs,
        minSearchLength
    };
}
