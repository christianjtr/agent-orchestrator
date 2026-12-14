export function formatNumber(value: number): string {
	return value.toLocaleString();
}

export function formatCost(value: number | null, currency: string | null): string {
	if (value === null || currency === null) {
		return "—";
	}
	return new Intl.NumberFormat(undefined, { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 6 }).format(value);
}

export function formatBucketDay(value: string): string {
	return new Date(value).toLocaleDateString(undefined, { timeZone: "UTC", year: "numeric", month: "short", day: "2-digit" });
}

export function formatErrorRate(runs: number, errors: number): string {
	return runs > 0 ? `${((errors / runs) * 100).toFixed(1)}%` : "—";
}
