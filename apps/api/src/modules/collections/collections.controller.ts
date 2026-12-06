import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { type AuthenticatedRequest, NeonAuthGuard } from '../../common/guards/neon-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CollectionsService } from './collections.service';
import { AddCollectionMovieDto, CreateCollectionDto } from './dto/create-collection.dto';

@Controller('collections')
export class CollectionsController {
  constructor(private readonly collectionsService: CollectionsService) {}

  @Get()
  @UseGuards(NeonAuthGuard)
  list() {
    return this.collectionsService.list();
  }

  @Post()
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateCollectionDto) {
    return this.collectionsService.create(req.user.id, dto);
  }

  @Post(':id/movies')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  addMovie(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AddCollectionMovieDto) {
    return this.collectionsService.addMovie(id, dto.movieId);
  }

  @Delete(':id/movies/:movieId')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  removeMovie(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('movieId', ParseUUIDPipe) movieId: string,
  ) {
    return this.collectionsService.removeMovie(id, movieId);
  }

  @Delete(':id')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.collectionsService.delete(id);
  }
}
