// ============================================================================
// CONFIGURACIÓN DE DOCUMENTACIÓN (SWAGGER)
// ============================================================================

import { patchNestjsSwagger } from '@anatine/zod-nestjs';
import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication) {
  /**
   * Swagger Configuration
   * Genera documentación OpenAPI interactiva de la API
   */
  const swaggerConfig = new DocumentBuilder()
    .setTitle('')
    .setDescription('')
    .setVersion('0.0.1')
    .setContact('', '', '')
    // Tags para agrupar endpoints
    .addTag('Authentication', 'Endpoints de autenticación y registro')
    // Servers
    .addServer('http://localhost:3000', 'Local Development')
    .build();

  patchNestjsSwagger();

  const document = SwaggerModule.createDocument(app, swaggerConfig, {
    operationIdFactory: (_controllerKey: string, methodKey: string) =>
      methodKey,
    deepScanRoutes: true,
  });
}
