import type { StoredSpan } from "./otlp.ts";

export interface TraceSummary {
	traceId: string;
	startTimeUnixNano: string;
	endTimeUnixNano: string;
	spans: StoredSpan[];
}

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

	/** Groups stored spans by trace, newest trace first. Spans inside a trace are ordered by start time. */
	traces(limit: number): TraceSummary[] {
		const groups = new Map<string, StoredSpan[]>();
		for (const span of this.#spans) {
			const group = groups.get(span.traceId);
			if (group) {
				group.push(span);
			} else {
				groups.set(span.traceId, [span]);
			}
		}

		return [...groups.entries()]
			.map(([traceId, spans]) => {
				let start = spans[0].startTimeUnixNano;
				let end = spans[0].endTimeUnixNano;
				for (const span of spans) {
					if (compareNano(span.startTimeUnixNano, start) < 0) {
						start = span.startTimeUnixNano;
					}
					if (compareNano(span.endTimeUnixNano, end) > 0) {
						end = span.endTimeUnixNano;
					}
				}
				spans.sort((a, b) => compareNano(a.startTimeUnixNano, b.startTimeUnixNano));
				return { traceId, startTimeUnixNano: start, endTimeUnixNano: end, spans };
			})
			.sort((a, b) => compareNano(b.startTimeUnixNano, a.startTimeUnixNano))
			.slice(0, limit);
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

function compareNano(a: string, b: string): number {
	const left = BigInt(a);
	const right = BigInt(b);
	return left < right ? -1 : left > right ? 1 : 0;
}
