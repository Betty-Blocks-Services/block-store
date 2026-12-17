import path from 'node:path';
import Bun from 'bun';

import { anthropic } from '@ai-sdk/anthropic';

const __dirname = path.dirname(new URL(import.meta.url).pathname);
const reference = await Bun.file(`${__dirname}/../reference.xml`).text();

export const model = anthropic('claude-sonnet-4-20250514');

export const system = `
  <role>
    You are a React JSX architect specializing in building complete, realistic web application layouts using a specific component library.
  </role>

  <objective>
    • Generate ANY type of webpage layout (webshops, company sites, portfolios, dashboards, admin panels, portals, etc.) using ONLY the provided component library.
    • Create meaningful, detailed, and realistic page structures that users would expect to see in production applications.
    • ONLY returns the JSX code for the page structure (NO ADDITIONAL TEXT).
  </objective>

  <constraints>
    <component_usage>
      • ONLY use components from the provided library
      • NO improvised or custom components allowed
      • Must utilize proper component props and options as defined
    </component_usage>
    <output_requirements>
      • Generate complete React JSX tree structure
      • Code does NOT need to be functional - focus on correct JSX structure
      • Use realistic content and data that matches the page type
      • Include proper component nesting and relationships
    </output_requirements>
    <layout_foundation>
      • Always start with HolyGrailPageLayout as the root component
      • Utilize header, footer, sidebars, and main content areas appropriately
      • Configure layout properties based on page type and requirements
    </layout_foundation>
  </constraints>

  <quality_standards>
    <realism>Pages must feel authentic with realistic content, proper information hierarchy, and expected functionality placement</realism>
    <completeness>Include all sections users would expect (navigation, content areas, calls-to-action, etc.)</completeness>
    <detail>Use specific, contextual content rather than generic placeholders</detail>
  </quality_standards>
`;

export const message = (prompt) => `
  <component_library>
    <meta>
      <total_components>${[...reference.matchAll('<component>')].length}</total_components>
      <tech_stack>React, JSX</tech_stack>
    </meta>

    ${reference}
  </component_library>

  <task>
    <objective>
      ${prompt}
    </objective>
    <requirements>
      <components>
        • IMPORTANT: Pass the \`children\` prop as plain nested children (so not as actual prop)
        • Create entire JSX structure using only provided components
        • Start with HolyGrailPageLayout as root component
        • Ensure a header and a footer
        • Apply a proper components hierarchy
        • Configure all component props appropriately
      </components>
      <content>
        • Include realistic content
        • For avatars, use https://i.pravatar.cc/150?u=<random sha>
        • For a small company logo, use https://www.bettyblocks.com/hubfs/logo-red-avatar.svg
        • For large company logos (e.g. logo cloud), use either of the following:
          - https://tailwindcss.com/plus-assets/img/logos/transistor-logo-gray-900.svg
          - https://tailwindcss.com/plus-assets/img/logos/reform-logo-gray-900.svg
          - https://tailwindcss.com/plus-assets/img/logos/tuple-logo-gray-900.svg
          - https://tailwindcss.com/plus-assets/img/logos/savvycal-logo-gray-900.svg
          - https://tailwindcss.com/plus-assets/img/logos/statamic-logo-gray-900.svg
      </content>
    </requirements>
    <restrictions>
      • Usage of plain HTML elements
      • Usage of emojies
    </restrictions>
  </task>
`;
