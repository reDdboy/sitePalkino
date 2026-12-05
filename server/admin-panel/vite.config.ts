import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const API_TARGET = process.env.API_URL || 'http://localhost:3001';

export default defineConfig({
    base: '/admin/',
    plugins: [react(), tailwindcss()],
    server: {
        port: 5173,
        proxy: {
            '/api': API_TARGET,
            '/uploads': API_TARGET
        }
    }
});
