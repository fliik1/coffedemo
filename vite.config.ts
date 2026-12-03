import { defineConfig, type Connect } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const serveHome: Connect.NextHandleFunction = (request, _response, next) => {
  if (request.url?.split('?')[0] === '/') request.url = request.url.replace('/', '/app.html');
  next();
};

export default defineConfig(({ command }) => ({
  base: './',
  build: { rollupOptions: { input: 'app.html' } },
  plugins: [react(), tailwindcss(), {
    name: 'coffee-home',
    transformIndexHtml: command === 'build' ? {
      order: 'post',
      handler() {
        return [
          { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://api.fontshare.com; font-src 'self' https://fonts.gstatic.com https://cdn.fontshare.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; upgrade-insecure-requests" }, injectTo: 'head-prepend' },
          { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' }, injectTo: 'head-prepend' },
        ];
      },
    } : undefined,
    configureServer(server) { server.middlewares.use(serveHome); },
    configurePreviewServer(server) { server.middlewares.use(serveHome); },
  }],
}));
