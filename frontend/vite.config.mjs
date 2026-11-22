import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
	plugins: [react({
		exclude: [/\/node_modules\//],
	})],
	server: {
		proxy: {
			'/api': 'http://localhost:3000',
		}
	},
	resolve: {
		alias: {
			'@': path.resolve('./src'),
		},
	},
});
