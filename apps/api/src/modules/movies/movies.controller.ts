import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { CreateMovieDto } from './dto/create-movie.dto';
import { MovieLookupQueryDto } from './dto/movie-lookup-query.dto';
import { MoviesService } from './movies.service';

@Controller('movies')
export class MoviesController {
  constructor(private readonly moviesService: MoviesService) {}

  @Post('validate')
  @HttpCode(HttpStatus.OK)
  validateMovie(@Body() dto: CreateMovieDto) {
    return this.moviesService.validatePayload(dto);
  }

  @Get('preview/:slug')
  getPreview(@Param('slug') slug: string, @Query() query: MovieLookupQueryDto) {
    return this.moviesService.getPreviewBySlug(slug, query);
  }
}
