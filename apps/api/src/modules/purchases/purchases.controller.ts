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
import { CreatePurchaseBatchDto } from './dto/create-purchase-batch.dto';
import { PurchasesService } from './purchases.service';

@Controller('purchases')
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Get()
  @UseGuards(NeonAuthGuard)
  list() {
    return this.purchasesService.list();
  }

  @Get(':id')
  @UseGuards(NeonAuthGuard)
  getById(@Param('id', ParseUUIDPipe) id: string) {
    return this.purchasesService.getById(id);
  }

  @Post()
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreatePurchaseBatchDto) {
    return this.purchasesService.create(req.user.id, dto);
  }

  @Delete(':id')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.purchasesService.delete(id);
  }
}
