import { join } from 'node:path';
import { DEFAULT_LOCALE } from '@cine-vault/shared';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AcceptLanguageResolver, I18nModule, QueryResolver } from 'nestjs-i18n';
import { PrismaModule } from './database/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { CollectionsModule } from './modules/collections/collections.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ExportsModule } from './modules/exports/exports.module';
import { HealthModule } from './modules/health/health.module';
import { ImportsModule } from './modules/imports/imports.module';
import { TmdbModule } from './modules/integrations/tmdb/tmdb.module';
import { MoviesModule } from './modules/movies/movies.module';
import { NeonModule } from './modules/neon/neon.module';
import { PurchasesModule } from './modules/purchases/purchases.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { StorageModule } from './modules/storage/storage.module';
import { WatchlistModule } from './modules/watchlist/watchlist.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env', '../../.env.local', '../../.env'],
    }),
    I18nModule.forRoot({
      fallbackLanguage: DEFAULT_LOCALE,
      loaderOptions: {
        path: join(__dirname, 'i18n'),
        watch: process.env.NODE_ENV === 'development',
      },
      resolvers: [{ use: QueryResolver, options: ['lang'] }, AcceptLanguageResolver],
    }),
    PrismaModule,
    AuthModule,
    HealthModule,
    MoviesModule,
    PurchasesModule,
    ImportsModule,
    TmdbModule,
    ExportsModule,
    DashboardModule,
    WatchlistModule,
    CollectionsModule,
    StorageModule,
    NeonModule,
    RealtimeModule,
  ],
})
export class AppModule {}
