import type { Status } from "./Status";

export type Agent = {
    id: string; 
    status: Status; 
    data: number; 
    log: string;
}