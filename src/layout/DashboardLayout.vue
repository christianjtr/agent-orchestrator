<script setup lang="ts">
// State, props, and functions for the page go here
</script>

<template>
	<div class="dashboard-layout">
		<div class="dashboard-layout__container">
			<section
				class="dashboard-layout__content-container dashboard-layout__main-content"
			>
				<h2>System Oversight Status</h2>
				<div class="dashboard-layout__scrollable-area">
					<slot name="main-content"></slot>
				</div>
			</section>

			<aside
				class="dashboard-layout__content-container dashboard-layout__aside-content"
			>
				<h2>Logs Panel</h2>
				<div class="dashboard-layout__scrollable-area">
					<slot name="aside-content"></slot>
				</div>
			</aside>
		</div>
	</div>
</template>

<style scoped>
@reference "@styles/style.css";

.dashboard-layout {
	@apply h-screen flex flex-col bg-bg-light;
}

.dashboard-layout__container {
	@apply mt-16 lg:mt-24 grow w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-10 gap-6 items-stretch p-3 py-5 h-full;
}

.dashboard-layout__content-container {
	@apply h-full bg-white p-6 rounded-xl shadow-lg border border-gray-200 flex flex-col;
}

.dashboard-layout__content-container h2 {
	@apply text-xl font-bold text-gray-800 mb-6 shrink-0;
}

.dashboard-layout__main-content {
	@apply w-full lg:col-span-7;
	height: calc(100vh - 7rem);
}

.dashboard-layout__aside-content {
	@apply lg:col-span-3;
	height: calc(100vh - 7rem);
}

.dashboard-layout__scrollable-area {
	@apply grow overflow-y-auto min-h-0 py-3 px-1;
}
</style>
