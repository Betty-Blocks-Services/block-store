import { streamText } from 'ai';

import { message, model, system } from '../ai/index.js';
import { headers } from '../middleware/cors.js';

/** @returns {Promise<Response>} */
const generatePage = async (req) => {
  const { prompt } = await req.json();

  const result = streamText({
    model,
    temperature: 0.3,
    system,
    prompt: message(prompt),
  });

  return result.toTextStreamResponse({ headers });
};

export const generateRoutes = {
  '/api/generate': {
    POST: generatePage,
  },
};
