import type { Agent } from "./Agent";

export type LogEntry = {
    agent: Agent;
    message: string;
    dateTime: Date | string;
}