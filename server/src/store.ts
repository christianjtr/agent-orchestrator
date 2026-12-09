import type { StoredSpan } from "./otlp.ts";

export interface StoreCounters {
	acceptedRequests: number;
	rejectedRequests: number;
	acceptedSpans: number;
	rejectedSpans: number;
	lastSeenAt: string | null;
}

/**
 * In-memory Phase 1 store. Not durable: data is lost on restart.
 * Oldest spans are dropped once `maxSpans` is exceeded.
 */
export class TraceStore {
	readonly #spans: StoredSpan[] = [];
	readonly #maxSpans: number;
	readonly #counters: StoreCounters = {
		acceptedRequests: 0,
		rejectedRequests: 0,
		acceptedSpans: 0,
		rejectedSpans: 0,
		lastSeenAt: null,
	};

	constructor(maxSpans: number) {
		this.#maxSpans = Math.max(1, maxSpans);
	}

	add(spans: StoredSpan[]): void {
		this.#spans.push(...spans);
		const overflow = this.#spans.length - this.#maxSpans;
		if (overflow > 0) {
			this.#spans.splice(0, overflow);
		}
		this.#counters.acceptedSpans += spans.length;
		if (spans.length > 0) {
			this.#counters.lastSeenAt = new Date().toISOString();
		}
	}

	recordRequest(accepted: boolean): void {
		if (accepted) {
			this.#counters.acceptedRequests += 1;
		} else {
			this.#counters.rejectedRequests += 1;
		}
	}

	recordRejectedSpans(count: number): void {
		this.#counters.rejectedSpans += count;
	}

	get spans(): readonly StoredSpan[] {
		return this.#spans;
	}

	get storedSpans(): number {
		return this.#spans.length;
	}

	get counters(): Readonly<StoreCounters> {
		return { ...this.#counters };
	}
}
