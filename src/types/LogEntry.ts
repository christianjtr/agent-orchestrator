import type { Status } from "./Status";

export type LogEntry = {
    message: string;
    status: Status;
    dateTime: Date | string;
}