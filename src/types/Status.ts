export const statuses = [
    "Active",
    "Error",
    "Idle"
] as const;

export type Status = typeof statuses[number];