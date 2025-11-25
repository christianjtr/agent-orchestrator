import { ref, computed, watch, type Ref } from 'vue';
import _debounce from 'lodash/debounce';
import type { LogEntry } from '@app-types/LogEntry';

const DEBOUNCE_DELAY_MS = 300;
const MIN_SEARCH_LENGTH = 3;
const MAX_LOGS_DISPLAY = 50;

type SortDirection = "asc" | "desc";

interface UseLogFiltering {
    liveSearchTerm: Ref<string>;
    debouncedSearchTerm: Ref<string>;
    filteredLogs: Ref<LogEntry[]>;
    sortDirection: Ref<SortDirection>;
    minSearchLength: number;
}

export function useLogFiltering(logs: LogEntry[], opts?: { debounceDelayMS?: number; minSearchLength?: number, initialSortDirection?: SortDirection }): UseLogFiltering {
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
        let logsToProcess = logs;

        if (term && term.length >= minSearchLength) {
            logsToProcess = logs.filter((logEntry) => {
                return logEntry.message.toLowerCase().includes(term);
            });
        }
        
        return logsToProcess
            .slice() 
            .sort(compareLogEntries)
            .slice(0, MAX_LOGS_DISPLAY);
    });

    return {
        liveSearchTerm,
        debouncedSearchTerm,
        filteredLogs,
        sortDirection,
        minSearchLength
    };
}