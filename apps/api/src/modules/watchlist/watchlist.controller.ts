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
import { AddWatchlistItemDto } from './dto/add-watchlist-item.dto';
import { WatchlistService } from './watchlist.service';

@Controller('watchlist')
export class WatchlistController {
  constructor(private readonly watchlistService: WatchlistService) {}

  @Get()
  @UseGuards(NeonAuthGuard)
  list() {
    return this.watchlistService.list();
  }

  @Post()
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  add(@Req() req: AuthenticatedRequest, @Body() dto: AddWatchlistItemDto) {
    return this.watchlistService.add(req.user.id, dto);
  }

  @Delete(':id')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.watchlistService.remove(id);
  }
}
