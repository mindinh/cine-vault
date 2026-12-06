# Học NestJS trong CineVault — bài 01

Mục tiêu đầu tiên: **hiểu API `GET /api/v1/health` qua từng file**. Chưa cần DB,
JWT hay import Excel. Code health đã được thêm vào `apps/api` làm mẫu. Các đoạn
bên dưới giải thích source hiện có; không cần generate hoặc ghi đè lại các file.

Frontend hiện ở http://localhost:3001. Backend dùng port 3000. `npm run dev` ở root
chạy cả hai, log có nhãn WEB/API, Ctrl+C dừng cả hai. Có thể dùng `npm run dev:web`
hoặc `npm run dev:api` để chỉ chạy một bên. Dừng phiên dev cũ trước khi chạy lại.

## 1. Hiểu bốn khái niệm

| Thành phần | Vai trò trong CineVault                                     |
| ---------- | ----------------------------------------------------------- |
| Module     | Gom controller, service và dependencies của một tính năng   |
| Controller | Nhận HTTP request, lấy params/body/query và gọi service     |
| Service    | Xử lý use case; sau này gọi Prisma và quản lý transaction   |
| DTO        | Mô tả và validate dữ liệu đầu vào; không phải bảng database |

```mermaid
flowchart LR
  W[Next.js] -->|HTTP REST| C[Nest Controller]
  C --> S[Service]
  S --> P[PrismaService - bước sau]
  P --> D[(PostgreSQL - bước sau)]
```

Next.js quản lý trang và tương tác UI; NestJS chịu trách nhiệm dữ liệu, validation,
authorization và persistence. Component không được gọi DB trực tiếp.

## 2. Chuẩn bị bootstrap

Project đã có dependencies, `nest-cli.json` và TypeScript config. **Không chạy
`nest new` trong root** vì workspace đã được tạo.

Đọc `apps/api/src/app.module.ts`:

```ts filename="apps/api/src/app.module.ts"
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), HealthModule],
})
export class AppModule {}
```

Đọc `apps/api/src/app.ts`: tách phần tạo app để HTTP tests dùng cùng cấu hình với
server thật, tránh test một prefix khác với lúc chạy dev.

```ts filename="apps/api/src/app.ts"
import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

export async function createApp() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.enableCors({ origin: 'http://localhost:3001' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.enableShutdownHooks();
  return app;
}
```

Đọc `apps/api/src/main.ts`:

```ts filename="apps/api/src/main.ts"
import { createApp } from './app';

async function bootstrap() {
  const app = await createApp();
  await app.listen(Number(process.env.PORT ?? 3000), '127.0.0.1');
}

void bootstrap().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
```

`main.ts` gọi `createApp()` rồi mở HTTP port. `AppModule` là module gốc. `api/v1` là prefix chung,
nên controller không phải viết lại prefix. CORS ở bài này chỉ cho web local.
ValidationPipe sẽ dùng DTO khi bạn thêm request body/query ở bài sau.

Đây là bootstrap cho bài học local. Production cần env validation, origin allowlist,
Helmet, authentication/guards, logging và bind host phù hợp trước khi deploy.

## 3. Đọc HealthModule và cách CLI tạo module mới

HealthModule đã có, **không chạy lại các lệnh generate health**. Khi tự tạo một
module mới, CLI có thể tạo các file và đăng ký dependencies theo mẫu này:

```powershell
cd apps/api
npm exec -- nest generate module modules/example
npm exec -- nest generate controller modules/example --no-spec
npm exec -- nest generate service modules/example --no-spec
```

CLI thêm module vào `AppModule` và đăng ký controller/service vào module mới.
Với HealthModule có sẵn, đọc hai file dưới đây.

`apps/api/src/modules/health/health.service.ts`:

```ts filename="apps/api/src/modules/health/health.service.ts"
import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthService {
  getStatus(): { status: 'ok'; service: string } {
    return { status: 'ok', service: 'cine-vault-api' };
  }
}
```

`apps/api/src/modules/health/health.controller.ts`:

```ts filename="apps/api/src/modules/health/health.controller.ts"
import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  getHealth() {
    return this.healthService.getStatus();
  }
}
```

Module sau khi generate phải tương đương:

```ts filename="apps/api/src/modules/health/health.module.ts"
import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

@Module({
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
```

Và `AppModule` phải import `HealthModule`:

```ts
import { HealthModule } from './modules/health/health.module';

// Trong @Module:
imports: [ConfigModule.forRoot({ isGlobal: true }), HealthModule];
```

Đây là dependency injection: Nest tạo HealthService và truyền nó vào constructor
HealthController. Bạn không viết `new HealthService()` trong controller. `@Get()`
không có path phụ nên URL là prefix + controller = `/api/v1/health`.

## 4. Chạy và kiểm tra

Mở terminal tại root để chạy các script workspace:

```powershell
npm run dev
```

Terminal khác ở root:

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
npm run typecheck:api
npm run build:api
npm run test:integration
```

Kết quả HTTP 200:

```json
{ "status": "ok", "service": "cine-vault-api" }
```

`/health` sẽ trả 404 vì bạn đã đặt global prefix. Endpoint này chỉ chứng minh HTTP
và dependency injection hoạt động, **chưa kiểm tra DB hay đăng nhập**.

## 5. Bài tập nhỏ trước khi nối DB

Thêm `GET /api/v1/health/version`, trả về version đọc từ service. Tự làm theo thứ tự:

1. Viết method `getVersion()` trong HealthService.
2. Thêm method controller với `@Get('version')`.
3. Gọi bằng Invoke-RestMethod; thử URL sai để quan sát 404.
4. Đổi response trong service và quan sát Nest watch rebuild.

Sau đó đọc `LibraryScreen` ở frontend: dữ liệu mẫu đang ở
`apps/web/src/features/catalog/preview-data.ts`. Khi API thật có auth và contract,
bạn sẽ thay tại ranh giới feature, không sửa Button/Table/DatePicker.

## 6. DTO là bước học tiếp theo

Ví dụ minh họa `CreateMovieDto` (chưa tạo endpoint ghi dữ liệu trong bài này):

```ts
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateMovieDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsOptional()
  @IsInt()
  @Min(1800)
  @Max(9999)
  releaseYear?: number;
}
```

JSON body phải gửi `releaseYear` dưới dạng number. Nếu cần nhận year từ query string,
hãy dùng DTO riêng với chuyển kiểu rõ ràng; đừng coi validation body/query là như nhau.
`IsNotEmpty` chưa loại chuỗi chỉ có khoảng trắng: bài normalization sẽ trim và kiểm
tra title trước khi ghi DB. DTO cũng chưa thay thế authorization hay constraint DB.

## 7. Lộ trình NestJS của project

1. Health: module/controller/service/DI và global prefix.
2. DTO, ValidationPipe và lỗi HTTP 400/404.
3. Quyết định DB dev; tạo Prisma schema/migration và PrismaService.
4. Owner authentication + guard; lấy owner ID từ session/token đã xác thực.
5. Movies/copies/purchases CRUD, search và pagination có giới hạn.
6. Excel preview/duplicate review, rồi mới transaction confirm/idempotency.

Không dùng mảng in-memory làm DB thật, không mở public CRUD cho dữ liệu cá nhân,
không gửi ownerId tùy ý từ frontend và không hardcode account/password.

Tài liệu NestJS để đọc cùng bài: [First steps](https://docs.nestjs.com/first-steps),
[Controllers](https://docs.nestjs.com/controllers),
[Providers](https://docs.nestjs.com/providers),
[Modules](https://docs.nestjs.com/modules),
[Validation](https://docs.nestjs.com/techniques/validation).
