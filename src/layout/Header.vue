<script setup lang="ts"></script>

<template>
	<header>
		<nav class="navbar">
			<a class="brand-link" href="/">
				<img
					src="@assets/robot.svg"
					width="30"
					height="30"
					alt="Brand logo"
				/>
				<h1>Agent Orchestrator</h1>
			</a>
			<!-- HERE GOES THE BURST SWITCH -->
		</nav>
	</header>
</template>

<style scoped>
@reference "@styles/style.css";

header {
	@apply fixed inset-x-0 top-0 z-10 mx-auto w-full shadow-lg md:top-6 md:rounded-full max-w-5xl lg:max-w-7xl bg-primary p-4;
}

.navbar {
	@apply flex justify-between;
}

.navbar > .brand-link {
	@apply flex items-center gap-3 cursor-pointer;
}

.navbar > .brand-link h1 {
	@apply text-xl font-semibold text-white hover:text-teal-300;
}

.navbar > .brand-link img {
	@apply transition duration-300 transform;
}

.navbar > .brand-link:hover img {
	transform-origin: center center;
	animation: robot-shake 0.2s linear infinite;
	@apply scale-105;
}

@keyframes robot-shake {
	0%,
	100% {
		transform: translateX(0);
	}
	20%,
	60% {
		transform: translateX(-2px);
	}
	40%,
	80% {
		transform: translateX(2px);
	}
}
</style>
