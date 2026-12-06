# CineVault UI foundation — bước học 01

Hướng đã chọn: **Next.js App Router cho web + NestJS cho API**. Bộ UI lấy hình thức
từ mockup trong `docs/mockup`. Các page scaffold đã có ở [bước 02](PAGES.md), dùng
dữ liệu mẫu và chưa nối API/DB.

## Chạy và xem

```powershell
npx --yes pnpm@10.34.9 install --frozen-lockfile
npm run dev
```

Mở http://localhost:3001/ui-kit. `/` chuyển đến `/library`. `npm run dev` chạy cả web
và API health; dùng `npm run dev:web` để chỉ xem UI. Backend dùng port 3000.
Theme preview là state trong React, reset khi
refresh, không lưu browser storage hay database.

## Đọc code theo thứ tự này

1. `apps/web/src/app/layout.tsx`: root layout của Next.js. Định nghĩa HTML, metadata,
   import global CSS và đặt ThemeProvider bao quanh các route. Layout là Server Component.
2. `apps/web/src/app/ui-kit/page.tsx`: folder `ui-kit` tạo URL `/ui-kit`; file `page.tsx`
   là điểm vào route. File này compose gallery, không cần `'use client'`.
3. `apps/web/src/features/ui-kit/ui-kit.tsx`: gallery có state và handlers nên dùng
   `'use client'`. Client Components cũng có thể được prerender trên server: không đọc
   `window`, `document` hoặc storage trong render đầu tiên.
4. `apps/web/src/theme/tokens.css`: nguồn giá trị theme. `styles/globals.css` ánh xạ
   token thành Tailwind utilities như `bg-canvas`, `text-foreground`, `h-control`.
5. `apps/web/src/components/ui/button.tsx`: component nhỏ có variants/sizes rõ kiểu.
6. `apps/web/src/components/ui/dialog.tsx`: composition với Radix và portal container
   bên trong ThemeProvider để overlay giữ được theme hiện tại.

Không cần học router, auth, DB và import Excel cùng lúc. Bước này chỉ cần hiểu luồng:

```text
App Router page → gallery / feature → reusable components → semantic tokens
```

## Cấu trúc và trách nhiệm

```text
src/
├── app/                   Next.js routes và layouts
├── theme/                 token CSS và kiểu theme/accent/density
├── components/
│   ├── brand/             CineVaultLogo
│   ├── theme-provider.tsx scoped theme state + portal root
│   └── ui/                component độc lập với movie/API/DB
├── features/ui-kit/       trang minh họa; dữ liệu chỉ dùng cho UI preview
├── utils/cn.ts            clsx + tailwind-merge
└── test/                  setup môi trường unit test
```

Giữ UI trong `apps/web` ở giai đoạn này; chưa cần thêm package UI riêng khi chỉ có
một frontend. `packages/shared` vẫn chỉ dành cho transport types/enums giữa web/API.

## Tùy chỉnh theme

Có ba chiều cấu hình độc lập:

| Chiều   | Giá trị                  | Tác động                                          |
| ------- | ------------------------ | ------------------------------------------------- |
| Surface | `warm`, `neutral`        | Canvas, chữ, border và nền phụ                    |
| Accent  | `blue`, `sage`, `plum`   | Primary actions, selected state, ring và màu nhấn |
| Density | `comfortable`, `compact` | Chiều cao control và hàng table                   |

Đổi mặc định ở root layout:

```tsx
<ThemeProvider defaultTheme="warm" defaultAccent="blue" defaultDensity="comfortable">
  {children}
</ThemeProvider>
```

Trong Client Component dùng `useTheme()` để đổi từng giá trị. Provider có thể lồng
nhau để thử một vùng theme riêng. Mọi component tương tác của bộ UI nên nằm trong
ThemeProvider; Select/Dialog/Drawer/DropdownMenu cần provider cho portal.

Đổi giá trị một lần ở `theme/tokens.css` để áp dụng toàn bộ hệ thống. Ví dụ:

```css
.cv-theme[data-accent='blue'] {
  --cv-primary: #2b6ea6;
  --cv-primary-hover: #235c8b;
  --cv-accent: #5aa9e6;
}
```

Các nhóm token gồm color roles, fonts, spacing unit, radius, control/row sizes,
shadows, motion và z-index. Override CSS sau file tokens hoặc sửa đúng preset.
Không thêm hex trực tiếp vào component. Kiểm tra lại contrast khi thay palette.
`prefers-reduced-motion` được tôn trọng.

Mockup có chữ trắng trên `#5AA9E6`, contrast khoảng **2,54:1**. UI foundation giữ
baby blue làm accent nhưng dùng `#2B6EA6` cho primary button (trắng trên màu này
khoảng **5,41:1**). Muted text mặc định dùng `#7A6250` để rõ hơn trên nền cream.
Đây là hai điều chỉnh có chủ đích so với mockup, không phải dark theme.

## Dùng component

```tsx
import { Button, Input, Badge, Dialog } from '@/components/ui';

<Button variant="primary" size="sm" disabled={isSaving}>Save</Button>
<Badge variant="success">Watched</Badge>
<Input label="Catalog number" name="catalogNumber" hint="Keep leading zeros" />
<Input label="Movie title" error="A title is required" required />
```

`Button` mặc định `type="button"`; dùng `type="submit"` khi nằm trong form.
Native props và `ref` theo React 19 được truyền xuống control. `Input`/`Textarea`
tự nối label/hint/error với `id`; vẫn hỗ trợ `aria-describedby` từ caller.
Nếu không truyền `label`, caller phải cung cấp accessible name phù hợp.
`className` dùng `cn()` nên có thể override utilities; `wrapperClassName` của field
chỉ tác động wrapper. `IconButton` yêu cầu `label`.

| Component        | API chính                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------- |
| Button           | `variant`: primary/secondary/soft/ghost/danger; `size`: sm/md/lg/icon                                   |
| Badge            | `variant`: cream/brown/blue/success/warning/danger                                                      |
| Card             | Compose CardHeader/Title/Description/Content                                                            |
| Input / Textarea | Native props + label/hint/error/wrapperClassName                                                        |
| Select           | label, options, value/defaultValue, onValueChange; `triggerProps` cho control ref/aria/onBlur/className |
| DatePicker       | label, value/onValueChange (YYYY-MM-DD), min/max, required, locale; xem [API](PAGES.md)                 |
| Checkbox         | label + checked/defaultChecked/onCheckedChange; hỗ trợ indeterminate                                    |
| Dialog / Drawer  | title, description, trigger, children, footer, open/onOpenChange                                        |
| DropdownMenu     | trigger, label, items: id/label/onSelect/disabled/destructive                                           |
| Table            | Semantic TableHeader/Body/Row/Head/Cell; chưa chứa fetching/filtering                                   |
| Pagination       | page, pageSize, totalItems, onPageChange; page bắt đầu từ 1                                             |
| EmptyState       | title, description, icon, action                                                                        |

`trigger` của Dialog/Drawer/Menu phải là một element có thể nhận native props/ref,
ví dụ Button. Radix quản lý focus, keyboard, dismissal và focus restoration.
Truyền `description` khi cần nội dung mô tả cho dialog. Pagination phải đi cùng việc
fetch/cắt dữ liệu do feature quản lý; gallery chỉ minh họa control với 3 hàng cố định.

## DB local nhẹ

**SQLite** nhẹ nhất để học: dữ liệu nằm trong một file, không cần server hay Docker.
Tuy nhiên cấu hình hiện tại là Prisma/PostgreSQL. SQLite cần provider/schema/migrations
riêng; không thể chỉ thay `DATABASE_URL` bằng `file:...` và dùng nguyên migration
PostgreSQL. Một số kiểu/query/extension và hành vi concurrency cũng khác nhau.

Với mục tiêu deploy Neon, PostgreSQL local cài native giúp sát môi trường thật hơn;
Neon dev DB cũng tránh cài Docker nhưng cần mạng. Chưa cài/chuyển DB trong bước UI.
Khi học persistence, chọn SQLite cho bài học nhỏ hoặc PostgreSQL cho schema thực tế
rồi viết setup theo đúng lựa chọn đó. UI kit hiện chạy độc lập với cả hai.

## Kiểm tra

```powershell
npx --yes pnpm@10.34.9 check
npx --yes pnpm@10.34.9 build:web
# Browser smoke test cần Google Chrome được cài trên máy:
npx --yes pnpm@10.34.9 --filter @cine-vault/web test:browser
```

Vitest kiểm tra hành vi component với jsdom. Playwright dùng Chrome để kiểm tra
desktop/mobile viewport, theme trong portal, dialog/select/menu và lỗi console.
Browser smoke test không cần API/DB. Chưa có kiểm tra trên điện thoại vật lý.
Test report/screenshots nằm trong `apps/web/test-results`, được git-ignore.

## Bước tiếp theo

Thử sửa một token và thêm một variant Button để hiểu cách style lan qua UI. Sau khi
review UI foundation, làm app shell/library page, rồi mới nối NestJS và DB. Rich date
picker, searchable select, toast, poster component và DataTable có sorting/filtering/
resize/pinning/virtualization được để riêng cho các bước sau.Th? s?a m?t token v? th?m m?t variant Button ?? hi?u c?ch style lan qua UI.
App shell v? c?c page scaffold ?? c? ? [b??c 02](PAGES.md); DatePicker d?ng calendar
popover t?y bi?n thay cho input ng?y native. C?c trang v?n ch? d?ng d? li?u m?u.

Ti?p theo, l?m [b?i NestJS 01](NESTJS_LEARNING.md) ?? t? t?o health endpoint v? hi?u
module/controller/service. Searchable select, toast v? DataTable c? sorting/resize/
pinning/virtualization d?nh cho c?c b??c sau.
