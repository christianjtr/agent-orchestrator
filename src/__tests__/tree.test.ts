import { describe, expect, it } from "vitest";
import { buildSpanTree, flattenSpanTree, formatAttributeValue, formatDuration } from "../tree";
import type { StoredSpan } from "../types";

function span(spanId: string, parentSpanId: string | null, startTimeUnixNano: string, name = spanId): StoredSpan {
	return {
		workspaceId: "ws",
		projectId: "proj",
		dataSourceId: "ds",
		traceId: "a".repeat(32),
		spanId,
		parentSpanId,
		name,
		kind: 1,
		startTimeUnixNano,
		endTimeUnixNano: String(BigInt(startTimeUnixNano) + 1_000_000n),
		status: { code: 1, message: null },
		resourceAttributes: [],
		scope: { name: null, version: null },
		attributes: [],
		receivedAt: "2026-01-01T00:00:00.000Z",
	};
}

describe("buildSpanTree", () => {
	it("nests children and sorts siblings by start time", () => {
		const tree = buildSpanTree([span("c", "b", "3000", "child-b"), span("b", "a", "2000", "child-a"), span("a", null, "1000", "root"), span("d", null, "1500", "root-2")]);

		expect(tree.map((node) => node.span.name)).toEqual(["root", "root-2"]);
		expect(flattenSpanTree(tree).map((node) => [node.span.name, node.depth])).toEqual([
			["root", 0],
			["child-a", 1],
			["child-b", 2],
			["root-2", 0],
		]);
	});

	it("treats a missing parent as a root", () => {
		const tree = buildSpanTree([span("orphan", "missing", "1000")]);
		expect(tree.map((node) => node.span.name)).toEqual(["orphan"]);
	});

	it("terminates and keeps spans when parents form a cycle", () => {
		const tree = buildSpanTree([span("a", "b", "1000"), span("b", "a", "2000")]);
		const flat = flattenSpanTree(tree);
		expect(flat.map((node) => node.span.spanId).sort()).toEqual(["a", "b"]);
	});
});

describe("formatters", () => {
	it("formats durations at millisecond and microsecond scale", () => {
		expect(formatDuration("1000", "1000")).toBe("0 µs");
		expect(formatDuration("1000", "4001000")).toBe("4 ms");
		expect(formatDuration("1000", "2001000")).toBe("2 ms");
		expect(formatDuration("2000", "1000")).toBe("—");
	});

	it("formats attribute values", () => {
		expect(formatAttributeValue({ stringValue: "planner" })).toBe("planner");
		expect(formatAttributeValue({ intValue: 3 })).toBe("3");
		expect(formatAttributeValue({ boolValue: true })).toBe("true");
		expect(formatAttributeValue(undefined)).toBe("");
	});
});
