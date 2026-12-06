import { Controller, Get, Header, Query, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { NeonAuthGuard } from '../../common/guards/neon-auth.guard';
import { ListMoviesQueryDto } from '../movies/dto/list-movies-query.dto';
import { ExportsService } from './exports.service';

@Controller('exports')
export class ExportsController {
  constructor(private readonly exportsService: ExportsService) {}

  @Get('copies.xlsx')
  @UseGuards(NeonAuthGuard)
  @Header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  @Header('Content-Disposition', 'attachment; filename="cinevault-copies.xlsx"')
  async downloadCopies(@Query() query: ListMoviesQueryDto, @Res() res: Response) {
    const buffer = await this.exportsService.generateCopiesWorkbook(query);
    res.send(buffer);
  }
}
