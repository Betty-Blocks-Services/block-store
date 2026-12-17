import { all, create, toJSON, update } from '../../src/store';
import { headers } from '../middleware/cors.js';

/** @typedef {import('../../src/shared/api').ListWidgetsResponse} ListWidgetsResponse */
/** @typedef {import('../../src/shared/api').CreateWidgetRequest} CreateWidgetRequest */
/** @typedef {import('../../src/shared/api').CreateWidgetResponse} CreateWidgetResponse */
/** @typedef {import('../../src/shared/api').UpdateWidgetRequest} UpdateWidgetRequest */
/** @typedef {import('../../src/shared/api').UpdateWidgetResponse} UpdateWidgetResponse */

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  });

/** @returns {Promise<Response>} */
const listWidgets = async () =>
  jsonResponse(/** @type {ListWidgetsResponse} */ (await all()));

/** @returns {Promise<Response>} */
const createWidget = async (req) => {
  try {
    /** @type {CreateWidgetRequest} */
    const { name } = await req.json();
    return jsonResponse(
      /** @type {CreateWidgetResponse} */ (await create(name)),
    );
  } catch (error) {
    console.error('Error saving widget:', error);
    return jsonResponse({ error: error.message }, 500);
  }
};

/** @returns {Promise<Response>} */
const updateWidget = async (req) => {
  try {
    const { name: previousName } = req.params;
    /** @type {UpdateWidgetRequest} */
    const widget = await req.json();
    const updated = await update(previousName, widget);

    if (!updated) {
      return jsonResponse({ error: 'Widget not found' }, 404);
    }

    return jsonResponse(/** @type {UpdateWidgetResponse} */ (updated));
  } catch (error) {
    console.error('Error saving widget:', error);
    return jsonResponse({ error: error.message }, 500);
  }
};

/** @returns {Promise<Response>} */
const listWidgetsAsJson = async () => jsonResponse(await toJSON());

export const widgetRoutes = {
  '/api/widgets.json': {
    GET: listWidgetsAsJson,
  },
  '/api/widgets': {
    GET: listWidgets,
    POST: createWidget,
  },
  '/api/widgets/:name': {
    PUT: updateWidget,
  },
};
