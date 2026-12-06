import { Module } from '@nestjs/common';
import { MoviesModule } from '../movies/movies.module';
import { ExportsController } from './exports.controller';
import { ExportsService } from './exports.service';

@Module({
  imports: [MoviesModule],
  controllers: [ExportsController],
  providers: [ExportsService],
})
export class ExportsModule {}
