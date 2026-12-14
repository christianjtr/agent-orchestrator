import { describe, expect, it } from "vitest";
import { loadPricingConfig, parsePricingConfig } from "../src/pricing/pricing.ts";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

describe("pricing config", () => {
	it("parses a valid pricing config", () => {
		expect(parsePricingConfig({ version: 1, currency: "USD", models: { "gpt-4.1": { inputPer1MTokens: 2, outputPer1MTokens: 8 } } })).toEqual({
			version: 1,
			currency: "USD",
			models: { "gpt-4.1": { inputPer1MTokens: 2, outputPer1MTokens: 8 } },
		});
	});

	it("rejects invalid pricing values", () => {
		expect(() => parsePricingConfig({ version: 1, currency: "USD", models: { x: { inputPer1MTokens: -1, outputPer1MTokens: 1 } } })).toThrow(
			/models\.x\.inputPer1MTokens/,
		);
	});

	it("returns null when the default pricing file does not exist", () => {
		expect(loadPricingConfig("/tmp/ao-missing-pricing.json")).toBeNull();
	});

	it("loads a pricing file from disk", () => {
		const directory = mkdtempSync(join(tmpdir(), "ao-pricing-"));
		const path = join(directory, "pricing.json");
		writeFileSync(path, JSON.stringify({ version: 1, currency: "EUR", models: {} }));
		try {
			expect(loadPricingConfig(path)).toEqual({ version: 1, currency: "EUR", models: {} });
		} finally {
			rmSync(directory, { recursive: true, force: true });
		}
	});
});
