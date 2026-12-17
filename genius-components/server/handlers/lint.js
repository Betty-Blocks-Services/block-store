import { ESLint } from 'eslint';

import { headers } from '../middleware/cors.js';

/** @typedef {import('../../src/shared/api').LintRequest} LintRequest */
/** @typedef {import('../../src/shared/api').LintResponse} LintResponse */

const FIELD_FILES = {
  example: 'example.jsx',
  jsx: 'widget.jsx',
  prefab: 'prefab.jsx',
};

const eslint = new ESLint();

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json' },
  });

/** @returns {Promise<Response>} */
const lintField = async (req) => {
  try {
    /** @type {LintRequest} */
    const { fieldKey, source } = await req.json();
    const file = FIELD_FILES[fieldKey];

    if (!file || typeof source !== 'string') {
      return jsonResponse(/** @type {LintResponse} */ ({ messages: [] }));
    }

    const results = await eslint.lintText(source, {
      filePath: `store/components/__draft__/${file}`,
      warnIgnored: true,
    });
    const messages = (results[0]?.messages ?? []).map(
      ({
        column,
        endColumn,
        endLine,
        fatal,
        line,
        message,
        ruleId,
        severity,
      }) => ({
        column,
        endColumn,
        endLine,
        fatal,
        line,
        message,
        ruleId,
        severity,
      }),
    );

    return jsonResponse(/** @type {LintResponse} */ ({ messages }));
  } catch (error) {
    console.error('Error linting widget field:', error);
    return jsonResponse({ error: error.message }, 500);
  }
};

export const lintRoutes = {
  '/api/lint': { POST: lintField },
};
