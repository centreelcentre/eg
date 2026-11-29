import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base = اسم المستودع على GitHub Pages: https://centreelcentre.github.io/eg/
export default defineConfig({ base: '/eg/', plugins: [react(), tailwindcss()] });
