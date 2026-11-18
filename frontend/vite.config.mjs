import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [react({
		exclude: [/\/node_modules\//],
	})],
	server: {
		proxy: {
			'/api': 'http://localhost:3000',
		}
	},
});
