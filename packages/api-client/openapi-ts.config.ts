import { defineConfig } from '@hey-api/openapi-ts';

export default defineConfig({
  input: '../api-spec/tsp-output/@typespec/openapi3/openapi.yaml',
  output: './src/generated',
  plugins: [
    '@hey-api/client-fetch',
    '@hey-api/typescript',
    '@hey-api/sdk',
    {
      name: 'zod',
      includeInEntry: true,
    },
  ],
});
