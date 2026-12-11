import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const DEFAULT_PROFILES_PATH = fileURLToPath(new URL("../../../config/integration-profiles.json", import.meta.url));

const capabilitySchema = z.enum(["supported", "beta", "unverified", "unsupported"]);

const profileSchema = z.strictObject({
	id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
	version: z.string().regex(/^\d+\.\d+\.\d+$/),
	name: z.string().min(1).max(120),
	description: z.string().min(1).max(1000),
	docsUrl: z.url().optional(),
	signals: z.strictObject({
		traces: capabilitySchema,
		metrics: capabilitySchema,
		logs: capabilitySchema,
	}),
	setupSteps: z.array(z.string().min(1).max(500)).min(1),
	mappingSuggestions: z.array(
		z.strictObject({
			sourceAttribute: z.string().min(1).max(200),
			targetField: z.string().min(1).max(120),
			required: z.boolean().default(false),
			note: z.string().min(1).max(500).optional(),
		}),
	),
	limitations: z.array(z.string().min(1).max(500)),
});

const catalogSchema = z.strictObject({
	profiles: z.array(profileSchema),
});

/** Versioned setup guidance and capability declarations. Never executable connector code. */
export type IntegrationProfile = z.infer<typeof profileSchema>;

export function parseIntegrationProfiles(input: unknown): IntegrationProfile[] {
	const parsed = catalogSchema.safeParse(input);
	if (!parsed.success) {
		const issue = parsed.error.issues[0];
		const path = issue?.path.join(".");
		throw new Error(`Invalid integration profiles${path ? ` at ${path}` : ""}: ${issue?.message ?? "unknown error"}`);
	}

	const seen = new Set<string>();
	for (const profile of parsed.data.profiles) {
		const key = `${profile.id}@${profile.version}`;
		if (seen.has(key)) {
			throw new Error(`Duplicate integration profile ${key}`);
		}
		seen.add(key);
	}

	return parsed.data.profiles;
}

export function loadIntegrationProfiles(path = process.env.AO_INTEGRATION_PROFILES_PATH ?? DEFAULT_PROFILES_PATH): IntegrationProfile[] {
	return parseIntegrationProfiles(JSON.parse(readFileSync(path, "utf8")));
}
