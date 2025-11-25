import type { Agent } from "@app-types/Agent";
import type { LogEntry } from "@app-types/LogEntry";
import { createAgentFeedService, type AgentFeedServiceInstance } from "@services/agentFeedService";
import { onBeforeUnmount, ref, type Ref } from "vue";

const WS_MOCK_BURST_INTERVAL_MS = +(import.meta.env.VITE_WS_MOCK_BURST_INTERVAL_MS || 20);

interface UseAgentData {
    logs: Ref<LogEntry[]>;
    agents: Ref<Agent[]>;
    isRunning: Ref<boolean>;
    startSimulation: () => void;
    stopSimulation: () => void;
    toggleBurstMode: (isBurst: boolean) => void;
}

export function useAgentData(opts: { initialAgentCount: number }): UseAgentData {
	const { initialAgentCount } = opts;

    const agentFeedService: AgentFeedServiceInstance = createAgentFeedService({ initialAgentCount });    
    
	const logs = ref([] as LogEntry[]);
	const agents = ref(agentFeedService.getAgents());
	const isRunning = ref(false);
    const isBurstActive = ref(false);

	const handleNewLog = (logEntry: LogEntry) => {
		const targetAgentIndex = agents.value.findIndex(agent => agent.id === logEntry.agent.id);
        
        if (targetAgentIndex !== -1) {
            const oldAgent = agents.value[targetAgentIndex] as Agent;
            
            agents.value[targetAgentIndex] = {
                ...oldAgent,
                status: logEntry.agent.status,
                data: logEntry.agent.data
            };
        }

        logs.value.push(logEntry);
    };

    const canStartSimulation = (): boolean => {
        return typeof initialAgentCount === 'number' && initialAgentCount > 0;
    }

	const startSimulation = () => {
        const canStartSimulationFlag = canStartSimulation();

        if(!canStartSimulationFlag) {
            throw new Error(`Initial agent count must be a non-negative number. ${JSON.stringify({ initialAgentCount }, null, 2)}`);
        }
        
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
            
            console.log("Burst mode enabled.");
        }
    };

    onBeforeUnmount(() => {
        stopSimulation(); 
    });

    return {
        logs,
        agents,
        isRunning,
        startSimulation,
        stopSimulation,
        toggleBurstMode,
    };
}
