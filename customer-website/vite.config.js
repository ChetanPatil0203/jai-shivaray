import net from 'node:net';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const LOCAL_API_TARGET = 'http://127.0.0.1:5000';
const CLOUD_API_TARGET = 'https://jai-shivaray.onrender.com';

function isLocalBackendAlive(port = 5000, host = '127.0.0.1', timeoutMs = 300) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    const done = (alive) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(alive);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

export default defineConfig(async () => {
  const localAlive = await isLocalBackendAlive();
  const proxyTarget = localAlive ? LOCAL_API_TARGET : CLOUD_API_TARGET;

  return {
    plugins: [react()],
    server: {
      port: 5173,
      host: true,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          secure: true,
          configure: (proxy) => {
            proxy.on('error', (_err, _req, res) => {
              if (res && !res.headersSent && typeof res.writeHead === 'function') {
                res.writeHead(503, { 'Content-Type': 'application/json' });
                res.end(
                  JSON.stringify({
                    error: 'Local API server is restarting. Please start backend or reload Vite.',
                  }),
                );
              }
            });
          },
        },
      },
    },
  };
});
