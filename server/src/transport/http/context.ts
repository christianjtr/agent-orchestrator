import type { ServerConfig } from "../../config.ts";
import type { TelemetrySource } from "../../domain.ts";
import type { IntegrationProfile } from "../../integrations/profiles.ts";
import type { PricingConfig } from "../../pricing/pricing.ts";
import type { TraceStore } from "../../storage/store.ts";

/** Dependencies shared by the HTTP route adapters. */
export interface HttpContext {
	config: ServerConfig;
	store: TraceStore;
	source: TelemetrySource;
	profiles: IntegrationProfile[];
	pricing: PricingConfig | null;
}
