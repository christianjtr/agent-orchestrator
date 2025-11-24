import { randIntegration, randVerb, randCatchPhrase } from "@ngneat/falso";
import { statuses, type Status } from "@app-types/Status";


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

function generateRandomLogEntry() {
    let logMessage: string;
	const agentName = generateSimpleAgentName();
	const status = generateRandomStatus();
	
	switch (status) {
        case 'Active':
            logMessage = `Processing block ${agentName}... Initiating ${randCatchPhrase().toLowerCase()}.`;
            break;
        case 'Error':
            logMessage = `Failure: Cannot ${randVerb()} the ${agentName} module. Retrying...`;
            break;
        case 'Idle':
        default:
            logMessage = 'Awaiting task assignment. System resources nominal.';
            break;
    }

    return {
        id: agentName,
        status,
        data: generateRandomNumber(),
        log: logMessage
    };
}

export { generateRandomLogEntry };
