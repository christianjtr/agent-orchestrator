<template>
	<div class="dashboard-layout">
		<div class="dashboard-layout__container">
			<section class="lg:col-span-7">
				<h2>System Oversight Status</h2>
				<slot name="main-content"></slot>
			</section>

			<aside class="lg:col-span-3">
				<h2>Logs Panel</h2>
				<slot name="aside-content"></slot>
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

.dashboard-layout__container > * {
	@apply bg-white p-6 rounded-xl shadow-lg border border-gray-200 flex flex-col;
	height: calc(100vh - 10rem);
}

.dashboard-layout__container h2 {
	@apply text-xl font-bold text-gray-800 mb-7;
}
</style>
