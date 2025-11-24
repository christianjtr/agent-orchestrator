import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import vueDevTools from "vite-plugin-vue-devtools";
import { resolve } from "path";

// https://vite.dev/config/
export default defineConfig({
	plugins: [vue(), vueDevTools(), tailwindcss()],
	resolve: {
		alias: {
			"@assets": resolve(__dirname, "./src/assets"),
			"@components": resolve(__dirname, "./src/components"),
			"@layout": resolve(__dirname, "./src/layout"),
			"@styles": resolve(__dirname, "./src/styles"),
			"@app-types": resolve(__dirname, "./src/types"),
			"@utils": resolve(__dirname, "./src/utils"),
		},
	},
});
