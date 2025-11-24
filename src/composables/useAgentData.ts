import type { LogEntry } from "@app-types/LogEntry";
import { createAgentFeedService } from "@services/agentFeedService";
import { onBeforeUnmount, onMounted, reactive, ref } from "vue";

const DEFAULT_AGENT_COUNT = +(import.meta.env.VITE_DEFAULT_AGENT_COUNT || 10);
const WS_MOCK_BURST_INTERVAL_MS = +(import.meta.env.VITE_WS_MOCK_BURST_INTERVAL_MS || 20);

export function useAgentData(opts?: { initialAgentCount?: number }) {
	const { initialAgentCount = DEFAULT_AGENT_COUNT } = opts || {};

	const agentFeedService = createAgentFeedService({ initialAgentCount });

	const logs = reactive([] as LogEntry[]);
	const agents = ref(agentFeedService.getAgents());
	const isRunning = ref(false);
    const isBurstActive = ref(false);

	const handleNewLog = (logEntry: LogEntry) => {
		logs.unshift(logEntry);
	};

	const startSimulation = () => {
        if (isRunning.value) return;
        
        const currentInterval = isBurstActive.value ? WS_MOCK_BURST_INTERVAL_MS : undefined;
        
        agentFeedService.start(handleNewLog, currentInterval);
        isRunning.value = true;
        
		console.log("Simulation started.");
    };

	const stopSimulation = () => {
        if (!isRunning.value) return;
        
		agentFeedService.stop(); 
        isRunning.value = false;
        
		console.log("Simulation stopped.");
    };

	const toggleBurstMode = (isBurst: boolean) => {
        isBurstActive.value = isBurst;
        
        if (isRunning.value) {
            agentFeedService.stop(); 
            startSimulation(); 
        }
    };

    onMounted(() => {
        // startSimulation(); 
    });

    onBeforeUnmount(() => {
        stopSimulation(); 
    });

    return {
        logs,
        agents,
        isRunning,
        isBurstActive,
        startSimulation,
        stopSimulation,
        toggleBurstMode,
    };
}
