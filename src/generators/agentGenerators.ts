import { randIntegration, randVerb, randCatchPhrase, randRecentDate } from "@ngneat/falso";
import { statuses, type Status } from "@app-types/Status";
import type { Agent } from "@app-types/Agent";
import type { LogEntry } from "@app-types/LogEntry";

function generateSimpleAgentName(): string {
	const primary = randIntegration().split(" ")[0] ?? "";
	const secondary = randVerb().split(" ")[0] ?? "";

	return `${primary} ${secondary}`;
}

function generateRandomNumber(): number {
	return Math.floor(Math.random() * 101);
}

function generateRandomStatus(): Status {
	const index = Math.floor(Math.random() * statuses.length);

	return (statuses[index] ?? statuses[0]);
}

function generateRandomLogEntry(agent: Agent): LogEntry {
    let message: string;
    const { id } = agent;
    const status = generateRandomStatus();
    
    switch (status) {
        case 'Active':
            message = `Processing block <strong>${id}</strong>... Initiating ${randCatchPhrase().toLowerCase()}.`;
            break;
        case 'Error':
            message = `Failure: Cannot ${randVerb()} the <strong>${id}</strong> module. Retrying...`;
            break;
        case 'Idle':
        default:
            message = 'Awaiting task assignment. System resources nominal.';
            break;
    }

    return {
        agent: {
            ...agent,
            status,
            data: generateRandomNumber()
        },
        message,
        dateTime: randRecentDate({ days: 1 })
    };
}

function generateRandomAgents(length = 1): Agent[] {
    const agents = Array.from({ length }).map(() => ({
        id: generateSimpleAgentName(),
        status: generateRandomStatus(),
        data: generateRandomNumber(),
    }))

	return agents;
}

export { generateRandomAgents, generateRandomLogEntry };
