import { defineConfig } from "orval";

export default defineConfig({
  "api-client-react": {
    input: "./openapi.yaml",
    output: {
      mode: "tags-split",
      target: "../api-client-react/src",
      schemas: "../api-client-react/src/models",
      client: "react-query",
      httpClient: "fetch",
      baseUrl: "/api",
      override: {
        mutator: {
          path: "../api-client-react/src/custom-instance.ts",
          name: "customInstance",
        },
      },
    },
  },
  "api-zod": {
    input: "./openapi.yaml",
    output: {
      mode: "single",
      target: "../api-zod/src/index.ts",
      client: "zod",
    },
  },
});
