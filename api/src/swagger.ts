import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/**
 * The docs live under a secret path (/api/docs/<secret>). A path rather than a ?token= query,
 * because Swagger UI loads its assets with relative URLs.
 */
export function docsPath(secret: string): string {
  return `api/docs/${secret}`;
}

/** Request bodies, params and queries are documented from the routes' zod schemas. */
export function setupSwagger(app: INestApplication, secret: string): void {
  const config = new DocumentBuilder()
    .setTitle('Blog Platform API')
    .setDescription(
      'REST API for the blogging platform: authentication and posts. ' +
        'Every error response has the shape { error: { statusCode, code, message, details? } }.',
    )
    .setVersion('1.0')
    .addCookieAuth('access_token')
    .build();

  const path = docsPath(secret);
  SwaggerModule.setup(path, app, () => SwaggerModule.createDocument(app, config), {
    jsonDocumentUrl: `${path}-json`,
    customSiteTitle: 'Blog Platform API',
  });
}
