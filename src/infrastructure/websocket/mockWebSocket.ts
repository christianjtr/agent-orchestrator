const WS_MOCK_INTERVAL_MS = +(import.meta.env.VITE_WS_MOCK_INTERVAL_MS || 1000);
const WS_INITIAL_CONNECT_DELAY_MS = +(import.meta.env.VITE_WS_INITIAL_CONNECT_DELAY_MS || 100);

export interface MockWebSocketInstance {
	onopen: EventHandler;
	onmessage: MessageHandler;
	onclose: EventHandler;
	send: () => void;
	disconnect: () => void;
}

type EventHandler = ((ev: Event) => void) | null;
type MessageHandler = ((ev: MessageEvent) => void) | null;

export function createMockWebSocket(opts?: { currentIntervalMs?: number }): MockWebSocketInstance {
	const { currentIntervalMs = WS_MOCK_INTERVAL_MS } = opts || {};

	let messageInterval: number | undefined;

	const disconnect = () => {
		if (messageInterval) {
			clearInterval(messageInterval);
			messageInterval = undefined;
		}

		if (mockSocket.onclose) {
			mockSocket.onclose(new Event("close"));
		}

		console.log(`Mock WS: Disconnected.`);
	};

	const startTicking = () => {
		if (messageInterval) return;

		messageInterval = setInterval(() => {
			if (mockSocket.onmessage) {
				mockSocket.onmessage(
					new MessageEvent("message", {
						data: JSON.stringify({ event: "tick", timestamp: Date.now() }),
					}),
				);
			}
		}, currentIntervalMs);
	};

	const mockSocket = {
		onopen: null as EventHandler,
		onmessage: null as MessageHandler,
		onclose: null as EventHandler,
		disconnect,
		send: () => {},
	};

	setTimeout(() => {
		if (mockSocket.onopen) {
			mockSocket.onopen(new Event("open"));
			startTicking();
		}
	}, WS_INITIAL_CONNECT_DELAY_MS);

	return mockSocket;
}
