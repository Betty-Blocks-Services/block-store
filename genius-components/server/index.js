import Bun from 'bun';

import { catalogRoutes } from './handlers/catalog.js';
import { generateRoutes } from './handlers/generate.js';
import { interactionRoutes } from './handlers/interactions.js';
import { lintRoutes } from './handlers/lint.js';
import { widgetRoutes } from './handlers/widgets.js';
import { handleOptions, headers } from './middleware/cors.js';

const withOptions = (routes) =>
  Object.fromEntries(
    Object.entries(routes).map(([routePath, methods]) => [
      routePath,
      { OPTIONS: handleOptions, ...methods },
    ]),
  );

const server = Bun.serve({
  port: 3003,
  routes: {
    ...withOptions(generateRoutes),
    ...withOptions(catalogRoutes),
    ...withOptions(interactionRoutes),
    ...withOptions(lintRoutes),
    ...withOptions(widgetRoutes),
  },
  fetch(req) {
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }
    return new Response('Not Found', { status: 404 });
  },
});

console.log(`Server is running on ${server.port}`);
