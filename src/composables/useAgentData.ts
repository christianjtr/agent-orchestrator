import type { LogEntry } from "@app-types/LogEntry";
import { createAgentFeedService } from "@services/agentFeedService";
import { onBeforeUnmount, onMounted, reactive, ref } from "vue";

const DEFAULT_AGENT_COUNT = +(import.meta.env.VITE_DEFAULT_AGENT_COUNT || 10);

export function useAgentData(opts?: { initialAgentCount?: number }) {
	const { initialAgentCount = DEFAULT_AGENT_COUNT } = opts || {};

	const agentFeedService = createAgentFeedService({ initialAgentCount });

	const logs = reactive([] as LogEntry[]);
	const agents = ref(agentFeedService.getAgents());

	const handleNewLog = (logEntry: LogEntry) => {
		logs.unshift(logEntry);
	};

	onMounted(() => {
		agentFeedService.start(handleNewLog);
	});

	onBeforeUnmount(() => {
		agentFeedService.stop();
	});

	return {
		logs,
		agents,
	};
}
