import type { Agent } from "@app-types/Agent";
import type { LogEntry } from "@app-types/LogEntry";
import { generateRandomAgents, generateRandomLogEntry } from "@generators/agentGenerators";
import { createMockWebSocket, type MockWebSocketInstance } from "@infrastructure/websocket/mockWebSocket";
import type { DebouncedFunc } from "lodash";
import _throttle from "lodash/throttle";

type LogCallback = (logEntry: LogEntry) => void;
type StreamTickData = { event: string; timestamp: number };
type ProcessNewLogFunction = (logEntry: LogEntry) => void;
type ProcessNewBatchLogFunction = (logEntry: LogEntry[]) => void;

export interface AgentFeedServiceInstance {
	start: (callback: LogCallback, intervalMs?: number) => void;
	stop: () => void;
	getAgents: () => Agent[];
}

const THROTTLE_INTERVAL_MS = 200;

export function createAgentFeedService(opts: { initialAgentCount: number; isBatchUpdate?: boolean }): AgentFeedServiceInstance {
	const { initialAgentCount, isBatchUpdate = false } = opts;

	let socket: MockWebSocketInstance | null = null;
	let logCallback: LogCallback | null = null;
	let throttledUpdate: DebouncedFunc<ProcessNewLogFunction> | null = null;
	let throttledBatchUpdate: DebouncedFunc<ProcessNewBatchLogFunction> | null = null;

	const agents: Agent[] = generateRandomAgents(initialAgentCount);

	// --- EXPERIMENTAL ---
	const processNewLog: ProcessNewLogFunction = (newLogEntry: LogEntry) => {
		const agentToUpdate = agents.find((agent) => agent.id === newLogEntry.agent.id);

		if (agentToUpdate) {
			agentToUpdate.status = newLogEntry.agent.status;
			agentToUpdate.data = newLogEntry.agent.data;
		}

		if (logCallback) {
			logCallback(newLogEntry);
		}
	};

	// --- BATCH UPDATE ---
	const generateBatchUpdates = (agents: Agent[]): LogEntry[] => {
		return agents.map((agent) => generateRandomLogEntry(agent));
	};

	const processBatchUpdates = (batchUpdates: LogEntry[]) => {
		batchUpdates.forEach((newLogEntry) => {
			processNewLog(newLogEntry);
		});
	};

	const handleSocketMessage = (event: MessageEvent) => {
		const data: StreamTickData = JSON.parse(event.data);

		if (data.event === "tick") {
			// --- Single Log Mode ---
			if (throttledUpdate) {
				const agentIndex = Math.floor(Math.random() * agents.length);
				const agentToUpdate = agents[agentIndex];

				if (agentToUpdate) {
					const newLogEntry = generateRandomLogEntry(agentToUpdate);
					throttledUpdate(newLogEntry);
				}
			}

			// --- Batch Update Mode ---
			else if (throttledBatchUpdate) {
				const batchUpdates = generateBatchUpdates(agents);
				throttledBatchUpdate(batchUpdates);
			}
		}
	};

	return {
		start: (callback: LogCallback, intervalMs?: number) => {
			logCallback = callback;

			if (isBatchUpdate) {
				throttledBatchUpdate = _throttle(processBatchUpdates, THROTTLE_INTERVAL_MS);
			} else {
				throttledUpdate = _throttle(processNewLog, THROTTLE_INTERVAL_MS, {
					leading: false,
					trailing: true,
				});
			}

			socket = createMockWebSocket({ currentIntervalMs: intervalMs });

			socket.onopen = () => {
				console.log("AgentFeedService: WS Connection opened.");
			};

			socket.onmessage = handleSocketMessage;

			socket.onclose = () => {
				console.log("AgentFeedService: WS Connection closed.");
			};
		},
		stop: () => {
			if (socket) {
				socket.disconnect();
			}

			if (throttledUpdate) {
				throttledUpdate.cancel();
			}

			if (throttledBatchUpdate) {
				throttledBatchUpdate.cancel();
			}

			socket = null;
			logCallback = null;
			throttledUpdate = null;
			throttledBatchUpdate = null;
		},
		getAgents: () => agents,
	};
}
