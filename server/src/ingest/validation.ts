import { z, type ZodError } from "zod";
import { InvalidPayloadError, type TelemetryAttribute } from "../domain.ts";

/** Accepts a decimal string or safe non-negative integer and normalizes it to a string. */
export const timestampSchema = z
	.union([z.string().regex(/^\d{1,20}$/), z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)])
	.transform((value) => String(value));

/** Optional text field: missing or invalid values become null. */
export function optionalBoundedString(max: number) {
	return z
		.unknown()
		.optional()
		.transform((value) => (typeof value === "string" && value.trim().length > 0 && value.length <= max ? value : null));
}

/** Optional token count: non-negative safe integer or decimal string, otherwise null. */
export const optionalTokenCount = z.unknown().optional().transform((value): number | null => {
	if (typeof value === "number") {
		return Number.isSafeInteger(value) && value >= 0 ? value : null;
	}
	if (typeof value === "string" && /^\d+$/.test(value)) {
		const parsed = Number(value);
		return Number.isSafeInteger(parsed) ? parsed : null;
	}
	return null;
});

/** Optional status code: number or string stored as text, otherwise null. */
export const optionalStatusCode = z
	.unknown()
	.optional()
	.transform((value) => (typeof value === "number" || typeof value === "string" ? String(value) : null));

/** Attribute arrays stay opaque: validate the container, preserve the raw entries. */
export function toAttributes(value: unknown): TelemetryAttribute[] {
	return Array.isArray(value) ? (value as TelemetryAttribute[]) : [];
}

export function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function invalidPayloadError(error: ZodError): InvalidPayloadError {
	const issue = error.issues[0];
	const message = issue?.message ?? "Invalid payload";
	const path = issue?.path.join(".");
	return new InvalidPayloadError(path ? `${path}: ${message}` : message);
}
