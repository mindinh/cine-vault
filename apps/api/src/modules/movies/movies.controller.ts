import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { type AuthenticatedRequest, NeonAuthGuard } from '../../common/guards/neon-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateCopyDto } from './dto/create-copy.dto';
import { CreateMovieDto } from './dto/create-movie.dto';
import { ListMoviesQueryDto } from './dto/list-movies-query.dto';
import { MovieLookupQueryDto } from './dto/movie-lookup-query.dto';
import { UpdateMovieDto } from './dto/update-movie.dto';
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

  @Get('facets')
  @UseGuards(NeonAuthGuard)
  getFacets() {
    return this.moviesService.getFacets();
  }

  @Get('random')
  @UseGuards(NeonAuthGuard)
  getRandomMovie(@Query('format') format?: string, @Query('quality') quality?: string) {
    return this.moviesService.getRandomMovie(format || quality);
  }

  @Get()
  @UseGuards(NeonAuthGuard)
  listMovies(@Query() query: ListMoviesQueryDto) {
    return this.moviesService.listMovies(query);
  }

  @Get(':id')
  @UseGuards(NeonAuthGuard)
  getMovieById(@Param('id', ParseUUIDPipe) id: string) {
    return this.moviesService.getMovieById(id);
  }

  @Post()
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  createMovie(@Req() req: AuthenticatedRequest, @Body() dto: CreateMovieDto) {
    return this.moviesService.createMovie(req.user.id, dto);
  }

  @Post(':id/copies')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  addCopy(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateCopyDto,
  ) {
    return this.moviesService.addCopy(id, req.user.id, dto);
  }

  @Patch(':id')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  updateMovie(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMovieDto) {
    return this.moviesService.updateMovie(id, dto);
  }

  @Delete('copies/:copyId')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  deleteCopy(@Param('copyId', ParseUUIDPipe) copyId: string) {
    return this.moviesService.deleteCopy(copyId);
  }

  @Delete(':id')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  deleteMovie(@Param('id', ParseUUIDPipe) id: string) {
    return this.moviesService.deleteMovie(id);
  }
}
