import { join } from 'node:path';
import { DEFAULT_LOCALE } from '@cine-vault/shared';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AcceptLanguageResolver, I18nModule, QueryResolver } from 'nestjs-i18n';
import { HealthModule } from './modules/health/health.module';
import { MoviesModule } from './modules/movies/movies.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    I18nModule.forRoot({
      fallbackLanguage: DEFAULT_LOCALE,
      loaderOptions: {
        path: join(__dirname, 'i18n'),
        watch: process.env.NODE_ENV === 'development',
      },
      resolvers: [{ use: QueryResolver, options: ['lang'] }, AcceptLanguageResolver],
    }),
    HealthModule,
    MoviesModule,
  ],
})
export class AppModule {}
