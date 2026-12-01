import { defineConfig, type Connect } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const serveHome: Connect.NextHandleFunction = (request, _response, next) => {
  if (request.url?.split('?')[0] === '/') request.url = request.url.replace('/', '/app.html');
  next();
};

export default defineConfig({
  base: './',
  build: { rollupOptions: { input: 'app.html' } },
  plugins: [react(), tailwindcss(), {
    name: 'coffee-home',
    configureServer(server) { server.middlewares.use(serveHome); },
    configurePreviewServer(server) { server.middlewares.use(serveHome); },
  }],
});
