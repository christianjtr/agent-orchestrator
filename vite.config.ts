import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import vueDevTools from "vite-plugin-vue-devtools";

// https://vite.dev/config/
export default defineConfig({
	plugins: [vue(), vueDevTools(), tailwindcss()],
	server: {
		// The Phase 1 receiver runs separately; see server/README.md.
		proxy: {
			"/v1": "http://127.0.0.1:4318",
			"/health": "http://127.0.0.1:4318",
		},
	},
});
