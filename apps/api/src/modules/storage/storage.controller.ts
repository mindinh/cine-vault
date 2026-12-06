import { Body, Controller, Delete, Get, Post, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { NeonAuthGuard } from '../../common/guards/neon-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ObjectKeyQueryDto } from './dto/object-key-query.dto';
import { UploadObjectDto } from './dto/upload-object.dto';
import { StorageService } from './storage.service';

@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('upload')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  uploadObject(@Body() dto: UploadObjectDto) {
    return this.storageService.uploadObject(dto.key, dto.contentBase64, dto.contentType);
  }

  @Get('url')
  @UseGuards(NeonAuthGuard)
  getPresignedUrl(@Query() query: ObjectKeyQueryDto) {
    return this.storageService.getPresignedUrl(query.key);
  }

  @Delete('object')
  @UseGuards(NeonAuthGuard, RolesGuard)
  @Roles('admin')
  deleteObject(@Query() query: ObjectKeyQueryDto) {
    return this.storageService.deleteObject(query.key);
  }
}
