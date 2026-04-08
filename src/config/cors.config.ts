import { INestApplication } from '@nestjs/common';
import { envs } from './env.config';

export function corsConfig(app: INestApplication) {
  /**
   * CORS - Cross-Origin Resource Sharing
   * Permite requests desde el frontend
   */

  const allowedOrigins = envs.ALLOWED_ORIGINS.split(',').map((origin) =>
    origin.trim(),
  );

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Permitir requests sin origin (Postman, apps móviles)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('No permitido por CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Cookie'],
  });
}
