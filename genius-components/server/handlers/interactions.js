import { all, create, update } from '../../src/store-interactions';
import { headers } from '../middleware/cors.js';

/** @typedef {import('../../src/shared/api').ListInteractionsResponse} ListInteractionsResponse */
/** @typedef {import('../../src/shared/api').CreateInteractionRequest} CreateInteractionRequest */
/** @typedef {import('../../src/shared/api').CreateInteractionResponse} CreateInteractionResponse */
/** @typedef {import('../../src/shared/api').UpdateInteractionRequest} UpdateInteractionRequest */
/** @typedef {import('../../src/shared/api').UpdateInteractionResponse} UpdateInteractionResponse */

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  });

/** @returns {Promise<Response>} */
const listInteractions = async () =>
  jsonResponse(/** @type {ListInteractionsResponse} */ (await all()));

/** @returns {Promise<Response>} */
const createInteraction = async (req) => {
  try {
    /** @type {CreateInteractionRequest} */
    const { name } = await req.json();
    return jsonResponse(
      /** @type {CreateInteractionResponse} */ (await create(name)),
    );
  } catch (error) {
    console.error('Error saving interaction:', error);
    return jsonResponse({ error: error.message }, 500);
  }
};

/** @returns {Promise<Response>} */
const updateInteraction = async (req) => {
  try {
    const { name: previousName } = req.params;
    /** @type {UpdateInteractionRequest} */
    const interaction = await req.json();
    return jsonResponse(
      /** @type {UpdateInteractionResponse} */ (
        await update(previousName, interaction)
      ),
    );
  } catch (error) {
    console.error('Error saving interaction:', error);
    return jsonResponse({ error: error.message }, 500);
  }
};

export const interactionRoutes = {
  '/api/interactions': {
    GET: listInteractions,
    POST: createInteraction,
  },
  '/api/interactions/:name': {
    PUT: updateInteraction,
  },
};
