import type { OtlpAttributeValue, StoredSpan } from "./types";

export interface SpanNode {
	span: StoredSpan;
	depth: number;
	children: SpanNode[];
}

export function buildSpanTree(spans: StoredSpan[]): SpanNode[] {
	const nodes = new Map<string, SpanNode>();
	for (const span of spans) {
		nodes.set(span.spanId, { span, depth: 0, children: [] });
	}

	const roots: SpanNode[] = [];
	for (const node of nodes.values()) {
		const parent = node.span.parentSpanId ? nodes.get(node.span.parentSpanId) : undefined;
		if (parent && parent !== node) {
			parent.children.push(node);
		} else {
			roots.push(node);
		}
	}

	const placed = new Set<string>();
	const visit = (node: SpanNode, depth: number): void => {
		if (placed.has(node.span.spanId)) {
			return;
		}
		placed.add(node.span.spanId);
		node.depth = depth;
		node.children.sort((a, b) => compareNano(a.span.startTimeUnixNano, b.span.startTimeUnixNano));
		for (const child of node.children) {
			visit(child, depth + 1);
		}
	};

	for (const root of roots) {
		visit(root, 0);
	}

	// Telemetry is untrusted: a parent cycle can strand spans, so surface them as roots.
	for (const node of nodes.values()) {
		if (!placed.has(node.span.spanId)) {
			roots.push(node);
			visit(node, 0);
		}
	}

	return roots.sort((a, b) => compareNano(a.span.startTimeUnixNano, b.span.startTimeUnixNano));
}

export function flattenSpanTree(roots: SpanNode[]): SpanNode[] {
	const flat: SpanNode[] = [];
	const seen = new Set<string>();
	const walk = (nodes: SpanNode[]): void => {
		for (const node of nodes) {
			if (seen.has(node.span.spanId)) {
				continue;
			}
			seen.add(node.span.spanId);
			flat.push(node);
			walk(node.children);
		}
	};
	walk(roots);
	return flat;
}

export function formatDuration(startTimeUnixNano: string, endTimeUnixNano: string): string {
	const delta = BigInt(endTimeUnixNano) - BigInt(startTimeUnixNano);
	if (delta < 0n) {
		return "—";
	}
	if (delta < 1_000_000n) {
		return `${delta / 1_000n} µs`;
	}
	return `${delta / 1_000_000n} ms`;
}

export function formatTimestamp(unixNano: string): string {
	const millis = Number(BigInt(unixNano) / 1_000_000n);
	return new Date(millis).toISOString().replace("T", " ").replace("Z", " UTC");
}

export function isErrorStatus(span: StoredSpan): boolean {
	return span.status.code === 2 || span.status.code === "2";
}

export function formatAttributeValue(value: OtlpAttributeValue | undefined): string {
	if (!value) {
		return "";
	}
	if (value.stringValue !== undefined) {
		return value.stringValue;
	}
	if (value.boolValue !== undefined) {
		return String(value.boolValue);
	}
	if (value.intValue !== undefined) {
		return String(value.intValue);
	}
	if (value.doubleValue !== undefined) {
		return String(value.doubleValue);
	}
	if (value.arrayValue) {
		return `[${(value.arrayValue.values ?? []).map(formatAttributeValue).join(", ")}]`;
	}
	if (value.kvlistValue) {
		return `{${(value.kvlistValue.values ?? []).map((attribute) => `${attribute.key}: ${formatAttributeValue(attribute.value)}`).join(", ")}}`;
	}
	if (value.bytesValue !== undefined) {
		return value.bytesValue;
	}
	return "";
}

function compareNano(a: string, b: string): number {
	const left = BigInt(a);
	const right = BigInt(b);
	return left < right ? -1 : left > right ? 1 : 0;
}
