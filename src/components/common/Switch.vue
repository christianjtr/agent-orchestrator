<script setup lang="ts">
import { ref } from 'vue';

interface ToggleSwitchProps {
	onLabel?: string;
	offLabel?: string;
	labelColor?: string;
	onColor?: string;
	offColor?: string;
}

const {
	onLabel = 'On',
	offLabel = 'Off',
	onColor = 'bg-green-500',
	offColor = 'bg-red-400'
} = defineProps<ToggleSwitchProps>();

const isActive = ref(false);

const emit = defineEmits<{
	(event: 'onChange', value: boolean): void;
}>();

const handleClick = () => {
	isActive.value = !isActive.value;
	emit('onChange', isActive.value);
};
</script>

<template>
	<div class="flex items-center space-x-2 text-sm font-medium">
		<span :class="labelColor || 'text-white'">
			{{ isActive ? offLabel : onLabel }}
		</span>
		<div
			@click="handleClick"
			:class="[
				'w-16 h-8 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-300 shadow-inner',
				isActive ? onColor : offColor
			]"
		>
			<div
				:class="[
					'bg-white w-6 h-6 rounded-full shadow-lg transform transition-transform duration-300',
					isActive ? 'translate-x-7' : 'translate-x-0'
				]"
			></div>
		</div>
	</div>
</template>

<style scoped></style>
