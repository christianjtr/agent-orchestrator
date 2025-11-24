import { randIntegration, randVerb } from "@ngneat/falso";

function generateSimpleAgentName(): string {
    const primary = randIntegration().split(' ')[0] ?? '';
    const secondary = randVerb().split(' ')[0] ?? '';
    
	return `${primary} ${secondary}`;
}

function generateRandomNumber(): number { return Math.floor(Math.random() * 101); }

function generateRandomStatus(): string {
    const statuses = ["Idle", "Active", "Error"];
    const index = Math.floor(Math.random() * statuses.length);
    
    return statuses[index]!; 
}

export {
    generateSimpleAgentName,
    generateRandomNumber,
	generateRandomStatus
};
