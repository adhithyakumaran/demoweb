import { createServer } from 'node:http';
import handler from './src/app.mjs';

const port = Number(process.env.PORT || 3000);
const server = createServer(handler);
server.listen(port, '127.0.0.1', () => console.log(`Demo workspace: http://127.0.0.1:${port}`));
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => {
  server.close(() => process.exit(0));
  server.closeIdleConnections();
});
