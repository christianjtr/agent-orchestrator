import type { LogEntry } from "@app-types/LogEntry";
import type { Status } from "@app-types/Status";
import { describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { useLogFiltering } from "../useLogFiltering";

vi.mock("lodash/debounce", () => ({
	default: (fn: (value: string) => void) => {
		return (newTerm: string) => fn(newTerm);
	},
}));

const generateRandomNumber = () => Math.floor(Math.random() * 101);
const generateRandomStatus = () => (["Active", "Idle", "Error"] as const)[Math.floor(Math.random() * 3)] as Status;
const generateSimpleAgentName = () => `Agent-${Math.floor(Math.random() * 10)}`;

const mockLogs: LogEntry[] = [];
const baseDate = new Date("2025-11-25T10:00:00Z").getTime();
const generateAgent = () => {
	return {
		id: generateSimpleAgentName(),
		status: generateRandomStatus(),
		data: generateRandomNumber(),
	};
};

for (let i = 0; i < 60; i++) {
	const message = `Log entry ${i} for test.`;

	mockLogs.push({
		message,
		dateTime: new Date(baseDate + i * 1000),
		agent: generateAgent(),
	});
}

// Add two specific newer logs
mockLogs.push({ dateTime: new Date(baseDate + 60000), message: "CRITICAL error report.", agent: generateAgent() });
mockLogs.push({ dateTime: new Date(baseDate + 70000), message: "All systems nominal.", agent: generateAgent() });

describe("useLogFiltering composable", () => {
	it("should return the maximum display limit of 50 logs, sorted descending by default", () => {
		const { filteredLogs } = useLogFiltering(mockLogs);

		expect(filteredLogs.value.length).toBe(50);
		expect(filteredLogs.value[0]?.message).toBe("All systems nominal.");
	});

	it("should filter logs based on the search term and respect minimum length", async () => {
		const { liveSearchTerm, filteredLogs } = useLogFiltering(mockLogs);

		// 1. Test MIN_SEARCH_LENGTH (Length 2)...
		liveSearchTerm.value = "lo";
		await nextTick();
		expect(filteredLogs.value.length).toBe(50);

		// 2. Test NO results...
		liveSearchTerm.value = "unmatchablephrase";
		await nextTick();
		expect(filteredLogs.value.length).toBe(0);

		// 3. Test ambiguous result...
		// The term "entry 5" matches logs 5, 15, 25, 35, 45, 50, 51, 52, 53, 54, and 55. (11 matches)
		liveSearchTerm.value = "entry 5";
		await nextTick();
		expect(filteredLogs.value.length).toBe(11);

		// Newest matching log is correct (Log entry 59)...
		expect(filteredLogs.value[0]?.message).toBe("Log entry 59 for test.");

		// Oldest matching log is correct (Log entry 5)...
		expect(filteredLogs.value[10]?.message).toBe("Log entry 5 for test.");
	});
});
