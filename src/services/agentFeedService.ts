import type { Agent } from "@app-types/Agent";
import type { LogEntry } from "@app-types/LogEntry";
import { generateRandomAgents, generateRandomLogEntry } from "@generators/agentGenerators";
import { createMockWebSocket, type MockWebSocketInstance } from "@infrastructure/websocket/mockWebSocket";

type LogCallback = (logEntry: LogEntry) => void;
type StreamTickData = { event: string; timestamp: number };

export function createAgentFeedService(opts: { initialAgentCount: number }) {
	const { initialAgentCount } = opts;

	let socket: MockWebSocketInstance | null = null;
	let logCallback: LogCallback | null = null;

	const agents: Agent[] = generateRandomAgents(initialAgentCount);

	const handleSocketMessage = (event: MessageEvent) => {
		const data: StreamTickData = JSON.parse(event.data);
		if (data.event === "tick" && logCallback) {
			agents.forEach((agent) => {
				const newLogEntry = generateRandomLogEntry(agent);
				logCallback?.(newLogEntry);
			});
		}
	};

	return {
		start: (callback: LogCallback, intervalMs?: number) => {
			logCallback = callback;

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

			socket = null;
			logCallback = null;
		},
		getAgents: () => {
			return agents;
		},
	};
}
