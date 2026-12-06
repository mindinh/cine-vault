import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { I18nValidationExceptionFilter, I18nValidationPipe } from 'nestjs-i18n';
import { AppModule } from './app.module';

function resolveAllowedOrigins(): string[] {
  const configured = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return Array.from(new Set(['http://localhost:3001', 'http://127.0.0.1:3001', ...configured]));
}

// Shared by the real server and HTTP tests so they exercise the same setup.
export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useBodyParser('json', { limit: '15mb' });
  app.setGlobalPrefix('api/v1');
  app.enableCors({
    origin: resolveAllowedOrigins(),
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept-Language'],
  });
  app.useGlobalPipes(
    new I18nValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(
    new I18nValidationExceptionFilter({
      detailedErrors: false,
    }),
  );
  app.enableShutdownHooks();
  return app;
}
