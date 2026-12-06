import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { type AuthenticatedRequest, NeonAuthGuard } from '../../common/guards/neon-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ConfirmImportDto } from './dto/confirm-import.dto';
import { CreatePresetDto } from './dto/create-preset.dto';
import { InspectImportDto } from './dto/inspect-import.dto';
import { ParseImportDto } from './dto/parse-import.dto';
import { ImportsService } from './imports.service';

@Controller('imports')
export class ImportsController {
  constructor(private readonly importsService: ImportsService) {}

  @Get()
  @UseGuards(NeonAuthGuard)
  listImports() {
    return this.importsService.listImports();
  }

  @Get('presets')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  listPresets(@Req() req: AuthenticatedRequest) {
    return this.importsService.listPresets(req.user.id);
  }

  @Post('presets')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  savePreset(@Req() req: AuthenticatedRequest, @Body() dto: CreatePresetDto) {
    return this.importsService.savePreset(req.user.id, dto);
  }

  @Delete('presets/:id')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  deletePreset(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.importsService.deletePreset(req.user.id, id);
  }

  @Post('inspect')
  @HttpCode(HttpStatus.OK)
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  inspectWorkbook(@Body() dto: InspectImportDto) {
    return this.importsService.inspectWorkbook(dto);
  }

  @Post('parse')
  @HttpCode(HttpStatus.OK)
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  parseWorkbook(@Body() dto: ParseImportDto) {
    return this.importsService.parseWorkbook(dto);
  }

  @Post('confirm')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  confirmImport(@Req() req: AuthenticatedRequest, @Body() dto: ConfirmImportDto) {
    return this.importsService.confirmImport(req.user.id, dto);
  }
}
