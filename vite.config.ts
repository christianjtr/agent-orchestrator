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
			"@app-types": resolve(__dirname, "./src/types"),
			"@components": resolve(__dirname, "./src/components"),
			"@composables": resolve(__dirname, "./src/composables"),
			"@generators": resolve(__dirname, "./src/generators"),
			"@infrastructure": resolve(__dirname, "./src/infrastructure"),
			"@layout": resolve(__dirname, "./src/layout"),
			"@services": resolve(__dirname, "./src/services"),
			"@styles": resolve(__dirname, "./src/styles"),
			"@utils": resolve(__dirname, "./src/utils"),
		},
	},
});
