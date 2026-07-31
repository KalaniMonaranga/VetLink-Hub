import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OPENAPI_PATH = path.join(__dirname, '../docs/openapi.yaml');

const REQUIRED_ROOT_KEYS = ['openapi', 'info', 'paths', 'components'];

const main = async () => {
  const raw = await readFile(OPENAPI_PATH, 'utf-8');

  let spec;
  try {
    spec = load(raw);
  } catch (error) {
    console.error(`OpenAPI spec is not valid YAML: ${error.message}`);
    process.exit(1);
  }

  const errors = [];

  for (const key of REQUIRED_ROOT_KEYS) {
    if (!spec[key]) {
      errors.push(`Missing required top-level key: ${key}`);
    }
  }

  if (spec.openapi && !String(spec.openapi).startsWith('3.')) {
    errors.push(`Expected an OpenAPI 3.x document, found openapi: ${spec.openapi}`);
  }

  if (spec.paths && Object.keys(spec.paths).length === 0) {
    errors.push('paths must not be empty');
  }

  const securitySchemes = spec.components?.securitySchemes || {};
  if (!securitySchemes.bearerAuth) {
    errors.push('components.securitySchemes.bearerAuth is required');
  }

  if (errors.length > 0) {
    console.error(`OpenAPI validation failed with ${errors.length} error(s):`);
    errors.forEach((error) => console.error(`- ${error}`));
    process.exit(1);
  }

  const pathCount = Object.keys(spec.paths).length;
  console.log(`OpenAPI spec is valid YAML and structurally sound (${pathCount} path(s) documented).`);
};

main().catch((error) => {
  console.error('Failed to validate OpenAPI spec:', error.message);
  process.exit(1);
});
