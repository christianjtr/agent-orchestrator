import { timingSafeEqual } from "node:crypto";

/** Constant-time check for an `Authorization: Bearer <token>` value. */
export function isAuthorized(header: string | undefined, expectedToken: string): boolean {
	const prefix = "Bearer ";
	if (!header?.startsWith(prefix)) {
		return false;
	}
	const provided = Buffer.from(header.slice(prefix.length));
	const expected = Buffer.from(expectedToken);
	return provided.length === expected.length && timingSafeEqual(provided, expected);
}
