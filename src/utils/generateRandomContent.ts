import { randIntegration, randVerb } from "@ngneat/falso";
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

export { generateSimpleAgentName, generateRandomNumber, generateRandomStatus };
