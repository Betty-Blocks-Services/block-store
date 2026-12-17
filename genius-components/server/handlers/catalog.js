import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { all as allInteractions } from '../../src/store-interactions';
import { omitInteractionIndex } from '../../src/shared/interactionOrder';
import { toComponentsJSON } from '../../scripts/build/index.js';
import { headers } from '../middleware/cors.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const componentStorePath = `${__dirname}/../../public/component-store.json`;

const getComponents = async () =>
  toComponentsJSON(await Bun.file(componentStorePath).json());

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  });

/** @returns {Promise<Response>} */
const listPrefabs = async () => {
  const { prefabs } = await getComponents();
  return jsonResponse(prefabs);
};

/** @returns {Promise<Response>} */
const listInteractions = async () =>
  jsonResponse((await allInteractions()).map(omitInteractionIndex));

/** @returns {Promise<Response>} */
const listTemplates = async () => {
  const { templates } = await getComponents();
  return jsonResponse(templates);
};

export const catalogRoutes = {
  '/api/prefabs.json': {
    GET: listPrefabs,
  },
  '/api/interactions.json': {
    GET: listInteractions,
  },
  '/api/templates.json': {
    GET: listTemplates,
  },
};
