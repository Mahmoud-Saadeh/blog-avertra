import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/**
 * The docs live under a secret path segment: /api/docs/<secret>. Any other path
 * (including /api/docs) is a plain 404, so the docs' existence isn't revealed.
 * A path, not a ?token= query, because Swagger UI loads its scripts and styles
 * with relative URLs, which then stay under the secret prefix.
 */
export function docsPath(secret: string): string {
  return `api/docs/${secret}`;
}

/**
 * OpenAPI docs: the UI at /api/docs/<secret> and the JSON at /api/docs/<secret>-json.
 * Request bodies, params and queries come from the zod schemas declared with
 * @Body({ schema }) etc., so the docs can't drift from the validation.
 */
export function setupSwagger(app: INestApplication, secret: string): void {
  const config = new DocumentBuilder()
    .setTitle('Blog Platform API')
    .setDescription(
      'REST API for the blogging platform: authentication, posts, comments and likes. ' +
        'Every error response has the shape { error: { statusCode, code, message, details? } }.',
    )
    .setVersion('1.0')
    // Sign in with POST /auth/login from this page: the browser then sends the cookie.
    .addCookieAuth('access_token')
    .build();

  // The JSON route isn't added to the document's own paths: it contains the secret.
  const path = docsPath(secret);
  SwaggerModule.setup(path, app, () => SwaggerModule.createDocument(app, config), {
    jsonDocumentUrl: `${path}-json`,
    customSiteTitle: 'Blog Platform API',
  });
}
