import { INestApplication } from '@nestjs/common';
import helmet from 'helmet';

/**
 * Helmet - Headers de seguridad HTTP
 * Protege contra ataques comunes como XSS, clickjacking, etc.
 */
export function helmetConfig(app: INestApplication) {
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: [`'self'`],
          // Scalar necesita estos permisos para cargar su UI y fuentes
          scriptSrc: [`'self'`, `'unsafe-inline'`, `https://cdn.jsdelivr.net`],
          styleSrc: [`'self'`, `'unsafe-inline'`, `https://cdn.jsdelivr.net`],
          imgSrc: [`'self'`, `data:`, `https://cdn.jsdelivr.net`],
          fontSrc: [`'self'`, `https://cdn.jsdelivr.net`],
        },
      },
    }),
  );
}
