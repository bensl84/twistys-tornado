import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { build } from '../scripts/build.mjs';

// A configured adult pilot is a separate debug app on the test phone.
const pilotConfigured = Boolean(process.env.TWISTY_METRICS_ENDPOINT || process.env.TWISTY_METRICS_PILOT_TOKEN);
if (pilotConfigured && (process.env.CONFIGURATION !== 'Debug' ||
    process.env.PRODUCT_BUNDLE_IDENTIFIER !== 'com.benleonard.twistystornado.analytics-pilot' ||
    !process.env.TWISTY_METRICS_ENDPOINT || !process.env.TWISTY_METRICS_PILOT_TOKEN)) {
  throw new Error('Analytics pilot requires a separate Debug app bundle and both private settings.');
}

const output = process.argv[2];
if (!output) throw new Error('Pass the destination for the bundled game HTML.');
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, build('ios'));
