// Regenerates public/component-store.json from store/components/** unconditionally,
// unlike store.js's all(), which only writes when migrating or when the
// file is missing.
//
// Run:  bun scripts/build-store.js

import { build } from '../src/store';

await build();
console.log('✓ public/component-store.json');
