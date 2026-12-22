declare module 'swagger-ui-express' {
  import type { RequestHandler } from 'express';

  interface SwaggerUiOptions {
    swaggerOptions?: Record<string, unknown>;
    customCss?: string;
    customSiteTitle?: string;
  }

  const swaggerUi: {
    serve: RequestHandler[];
    setup: (spec?: unknown, options?: SwaggerUiOptions) => RequestHandler[];
  };

  export default swaggerUi;
}
