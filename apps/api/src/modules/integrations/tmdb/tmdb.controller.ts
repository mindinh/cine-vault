import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../../common/decorators/roles.decorator';
import { NeonAuthGuard } from '../../../common/guards/neon-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { EnrichMovieDto } from './dto/enrich-movie.dto';
import { MatchBatchDto } from './dto/match-batch.dto';
import { TmdbService } from './tmdb.service';

@Controller()
export class TmdbController {
  constructor(private readonly tmdbService: TmdbService) {}

  @Get('tmdb/status')
  @UseGuards(NeonAuthGuard)
  getStatus() {
    return { configured: this.tmdbService.isConfigured() };
  }

  @Get('tmdb/search')
  @UseGuards(NeonAuthGuard)
  search(@Query('query') query = '', @Query('year') year?: string) {
    const parsedYear = year ? Number.parseInt(year, 10) : undefined;
    return this.tmdbService.searchMovies(
      query,
      parsedYear && Number.isFinite(parsedYear) ? parsedYear : undefined,
    );
  }

  @Get('tmdb/movies/:tmdbId')
  @UseGuards(NeonAuthGuard)
  getDetails(@Param('tmdbId', ParseIntPipe) tmdbId: number) {
    return this.tmdbService.getMovieDetails(tmdbId);
  }

  @Post('tmdb/match-batch')
  @HttpCode(HttpStatus.OK)
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  matchBatch(@Body() dto: MatchBatchDto) {
    return this.tmdbService.matchBatch(dto.items);
  }

  @Post('movies/:id/enrich')
  @HttpCode(HttpStatus.OK)
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  enrichMovie(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EnrichMovieDto) {
    return this.tmdbService.enrichMovie(id, dto.tmdbId, dto.overwrite ?? false);
  }
}
