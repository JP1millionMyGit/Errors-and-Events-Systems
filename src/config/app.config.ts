import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from 'src/app.module';
import { helmetConfig } from './helmet.config';
import cookieParser from 'cookie-parser';
import { corsConfig } from './cors.config';
import { envs } from './env.config';
import { setupSwagger } from './swagger.config';
import { HttpErrorFilter } from 'src/modules/errors/adapters/nestjs';

export async function createApp(): Promise<INestApplication> {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'debug', 'log', 'warn', 'verbose'],
  });

  helmetConfig(app);

  app.use(cookieParser);

  corsConfig(app);

  await app.listen(envs.PORT);

  app.setGlobalPrefix('api', {
    exclude: ['health'],
  });

  if (envs.NODE_ENV !== 'production') {
    setupSwagger(app);
  }

  app.useGlobalFilters(new HttpErrorFilter());

  return app;
}
