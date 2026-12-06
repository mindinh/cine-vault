# Page scaffold — bước học 02

Chạy `npm run dev` ở root, mở http://localhost:3001. `/` chuyển đến `/library`.
Các page dùng fixtures có kiểu tại `apps/web/src/features/catalog/preview-data.ts`.
Các page chưa nối API, authentication hay persistence. Backend hiện có endpoint
`GET /api/v1/health` để học NestJS; endpoint này không cung cấp dữ liệu cho page.

| URL                        | Nội dung hiện tại                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------ |
| `/library`                 | Tìm title/catalog không dấu, quality filter, table/grid, form thêm copy dạng preview |
| `/library/interstellar`    | Movie metadata và các owned copies                                                   |
| `/dashboard`               | Thống kê từ fixtures và recent purchases                                             |
| `/purchases`               | Danh sách purchase batches                                                           |
| `/purchases/november-2026` | Purchase details và copies liên quan                                                 |
| `/imports/new`             | Purchase form, custom date picker, chọn file local; các bước xử lý chưa nối          |
| `/imports/history`         | Empty state cho audit records thực tế sau này                                        |
| `/discover`                | Các phim trong catalog mẫu                                                           |
| `/watchlist`               | Bố cục to-watch/to-buy                                                               |
| `/collections`             | Bố cục collection và liên kết movie                                                  |
| `/settings`                | Theme controls dùng chung, storage/account/export scaffold                           |
| `/login`                   | Sign-in layout; fields và submit disabled vì chưa có auth                            |
| `/ui-kit`                  | Gallery component/theme; có link quay về library                                     |

## Cách tổ chức Next.js

`app/(workspace)/layout.tsx` bọc các route trong AppShell. Dấu ngoặc trong tên folder
là **route group**: `(workspace)` không xuất hiện trong URL. Login và UI kit nằm
ngoài group này để giữ layout riêng, nhưng vẫn dùng ThemeProvider của root layout.

`app/(workspace)/library/[movieId]/page.tsx` là dynamic route. Trong Next.js 16,
`params` là Promise nên page dùng `await params`. ID không có trong fixtures gọi
`notFound()`, không giả một movie trống. Purchase detail làm tương tự.

AppShell dùng `usePathname()` để tô active navigation nên là Client Component.
Phần lớn page là Server Components; chỉ LibraryScreen, ImportScreen, theme controls
và date picker có state. Dùng Next Link để chuyển trang; theme state giữ được khi
chuyển giữa các route nhưng reset khi refresh.

## DatePicker mới

`components/ui/date-picker.tsx` là calendar popover, thay cho `<input type="date">`.
Radix quản lý portal/dismissal; React DayPicker quản lý grid và bàn phím. Calendar
dùng semantic tokens, kế thừa theme kể cả trong Dialog.

```tsx
const [purchaseDate, setPurchaseDate] = useState('');

<DatePicker
  label="Purchase date"
  name="purchaseDate"
  value={purchaseDate}
  onValueChange={setPurchaseDate}
  min="2020-01-01"
  max="2030-12-31"
  hint="Date from the seller's purchase list"
/>;
```

Giá trị là `YYYY-MM-DD` hoặc chuỗi rỗng. Không gọi `toISOString()` vì purchase date
là ngày kinh doanh, không phải một thời điểm UTC. Bounds bao gồm cả ngày min/max.
Today/Yesterday tính theo ngày local khi mở picker; không dùng ngày cố định của mockup.
Clear disabled khi required. `name` tạo hidden input cho FormData; validation của
required/error vẫn do form/DTO quản lý, không dựa vào native date input.

Props: label, value, onValueChange, name/id, min/max, required/disabled, hint/error,
placeholder, locale, className và triggerProps cho ref/aria/onBlur.
Đổi theme ở Settings sẽ đổi cả màu selected day, border, nút và popover.

## Chưa triển khai

Login/token, API fetching, save/edit/delete, TMDB, Excel parsing/mapping/confirm,
export, DB và DataTable nâng cao. Library search/filter hiện chỉ chạy trên fixtures
ở frontend; chưa phải endpoint search/pagination theo requirements.
Chọn file ở Import chưa upload, validate nội dung hay tạo audit record.

## Học backend tiếp

Đọc [NestJS — bài 01](NESTJS_LEARNING.md), tự tạo HealthModule rồi chạy
`npm run dev:api`. HealthModule và bootstrap đã được viết làm mẫu. `npm run dev`
ở root chạy cả frontend và backend; `npm run dev:web` chỉ chạy frontend.
