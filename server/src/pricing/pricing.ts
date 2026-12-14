import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const DEFAULT_PRICING_PATH = fileURLToPath(new URL("../../../config/pricing.json", import.meta.url));

const modelPriceSchema = z.strictObject({
	inputPer1MTokens: z.number().nonnegative(),
	outputPer1MTokens: z.number().nonnegative(),
});

const pricingSchema = z.strictObject({
	version: z.number().int().positive(),
	currency: z.string().min(1).max(16),
	models: z.record(z.string().min(1).max(200), modelPriceSchema),
});

/** User-owned pricing data. Used only to estimate cost from reported token counts. */
export type PricingConfig = z.infer<typeof pricingSchema>;
export type ModelPrice = z.infer<typeof modelPriceSchema>;

export function parsePricingConfig(input: unknown): PricingConfig {
	const parsed = pricingSchema.safeParse(input);
	if (!parsed.success) {
		const issue = parsed.error.issues[0];
		const path = issue?.path.join(".");
		throw new Error(`Invalid pricing config${path ? ` at ${path}` : ""}: ${issue?.message ?? "unknown error"}`);
	}
	return parsed.data;
}

/** Loads pricing when configured or when the default file exists. Missing default file means no pricing. */
export function loadPricingConfig(path = process.env.AO_PRICING_PATH ?? DEFAULT_PRICING_PATH): PricingConfig | null {
	try {
		return parsePricingConfig(JSON.parse(readFileSync(path, "utf8")));
	} catch (error) {
		if (process.env.AO_PRICING_PATH === undefined && (error as NodeJS.ErrnoException).code === "ENOENT") {
			return null;
		}
		throw error;
	}
}
