# My Wallet — project rules

PWA thu chi cá nhân, đồng bộ iPhone ↔ PC qua Supabase, host trên Vercel. 2–5 người trong gia đình, mỗi người dữ liệu riêng.

## Quy tắc
- **Ngôn ngữ:** UI song ngữ VI (mặc định) / EN qua `I18N`; code, identifier, comment bằng English. Trả lời user bằng tiếng Việt.
- **Stack:** vanilla JS + ES modules, không build step, không framework. Thư viện chỉ qua CDN (Chart.js, SheetJS, supabase-js ESM). Không thêm dependency khi chưa hỏi.
- **Mobile-first:** thiết kế cho iPhone trước (safe-area, tap target ≥ 44px, font input ≥ 16px để iOS không zoom), sau đó mới tới layout web 2 cột (`html[data-view=web]`).
- **Tiền:** số nguyên VND (`bigint`), không dùng số thực. Nhập tắt: dưới 1.000 = nghìn đồng.
- **Dữ liệu:**
  - `id` dạng text do client tạo.
  - Không xoá cứng: dùng `deleted_at` (soft delete).
  - Giao dịch tham chiếu loại và ví theo id, không theo tên.
  - Ghi vào cache local trước, rồi đẩy outbox lên Supabase.
- **Bảo mật:**
  - Mọi bảng đều bật RLS `user_id = auth.uid()`.
  - Chỉ đưa publishable/anon key vào `config.js`. Không commit `service_role` key hay `.env`.
- **Service worker:** bump `CACHE` trong `sw.js` mỗi lần ship thay đổi file shell.
- **Test:**
  - Hàm thuần nằm trong `js/core.js` và có test `node --test` (Node 22 không nhận thư mục `tests/` làm tham số; không truyền gì thì tự tìm `tests/*.test.mjs`).
  - Chạy test trước khi báo xong. Thay đổi UI thì kiểm tra bằng Playwright, viewport iPhone.
- **Git:**
  - Mỗi bước trong kế hoạch là 1 commit.
  - Hỏi trước khi push, tạo project Supabase/Vercel, hoặc đổi schema trên project thật.
- **Tối giản:** chỉ làm đúng phạm vi được yêu cầu; báo lại mọi đổi tên/cấu trúc lại.

## Kế hoạch

### Context
App hiện tại là artifact "My Wallet (PWA preview)" rev2: một file `index.html` ~1.370 dòng, cộng `manifest.webmanifest`, `sw.js` và `icons/`. Dữ liệu chỉ nằm trong `localStorage` (key `mywallet.v1`) của từng máy, nên iPhone và PC không thấy dữ liệu của nhau. Repo `timmy-11-03/my-wallet` hiện đang trống.
Mục tiêu: đưa code vào repo, deploy lên Vercel và đồng bộ qua Supabase. App dùng cho 2–5 người trong gia đình, mỗi người có dữ liệu riêng. Thêm 3 tính năng: nhiều ví, giao dịch định kỳ, báo cáo năm. Không chuyển dữ liệu cũ (bắt đầu mới); file sao lưu JSON/Excel vẫn nhập tay được.

### Review app hiện tại
**Giữ lại (đang tốt):**
- Nhập nhanh: `cf 35, +lương 15tr, hqua xăng 50k`, từ tắt tự định nghĩa, mẫu một chạm.
- Thu/chi theo loại, biểu đồ donut, ngân sách theo loại (báo 80% và 100%), xu hướng 6 tháng kèm dự báo cuối tháng.
- Tìm/lọc, xuất Excel (tháng, khoảng ngày, tất cả), nhập Excel, sao lưu/khôi phục JSON.
- Song ngữ VI/EN, theme sáng/tối, giao diện phone/web, PWA cài lên màn hình chính, vùng nguy hiểm có Hoàn tác.

**Thiếu hoặc yếu:**
- Không có sync, phải chuyển dữ liệu giữa máy bằng file tay.
- Loại được lưu theo tên: đổi tên loại thì giao dịch cũ "mồ côi".
- Mọi thứ nằm trong 1 file nên khó bảo trì và không có test.
- Xoá là xoá cứng nên không sync được.

### Kiến trúc (đã chọn)
- **Frontend:** vanilla JS + ES modules, không có bước build, giữ gần code cũ. Thư viện `supabase-js` (dùng bản ESM CDN), Chart.js và SheetJS giữ nguyên.
- **Backend:** Supabase gói free (Postgres + Auth + RLS).
- **Hosting:** Vercel, deploy tĩnh từ GitHub (push là tự deploy).
- **Đăng nhập: email + mật khẩu, không có màn Đăng ký.**
  - Người quản lý (Timmy) tạo sẵn 2–5 tài khoản trong Supabase (Authentication → Add user, bật auto-confirm). Tắt "Allow new users to sign up".
  - Mật khẩu ≥ 8 ký tự (khuyên dùng cụm từ dễ nhớ). Cài đặt có Đổi mật khẩu.
  - Quên mật khẩu: gửi mã OTP 6 số qua email rồi đặt mật khẩu mới ngay trong app. Không dùng link trong email, vì trên iPhone link mở ra Safari chứ không mở app đã cài.
  - Không dùng Google/Apple login, cùng lý do trên; Apple còn cần tài khoản Developer.
  - Phiên đăng nhập được giữ lâu dài; mỗi máy chỉ đăng nhập 1 lần. Mỗi người có dữ liệu riêng, RLS `user_id = auth.uid()`.
  - Gửi mail (mã quên mật khẩu) qua SMTP riêng (ví dụ Resend) với mẫu tiếng Việt, vì SMTP mặc định của Supabase chỉ gửi được vài mail mỗi giờ.
  - Trên iPhone chưa cài app, hoặc đang mở trong Zalo/Messenger, thì màn đăng nhập hiện hướng dẫn cài trước.
- **Offline-first:** ghi vào cache local trước để UI phản hồi ngay, sau đó đẩy lên cloud. Lúc mất mạng, thay đổi nằm trong hàng đợi (outbox) và tự đẩy khi có mạng lại.

### Cấu trúc file trong repo
```
index.html            markup + nạp module
css/app.css           CSS tách từ <style>
js/core.js            hàm thuần: parseAmount, parseMoney, parseOne/parseQuick, fmt, summarize, cleanItem… (tách từ khối // <pure>)
js/i18n.js            bảng I18N + CAT_EN
js/store.js           cache local, outbox, API CRUD (wallets/categories/transactions/recurring/settings)
js/sync.js            supabase client, auth (password + OTP recovery), push/pull
js/recurring.js       sinh giao dịch định kỳ đến hạn
js/report.js          báo cáo năm + xuất Excel năm
js/app.js             UI/render/sự kiện (phần còn lại của script cũ)
sw.js, manifest.webmanifest, icons/   lấy từ artifact (sw cache thêm file mới, bump version)
config.js             SUPABASE_URL + publishable (anon) key (công khai được, bảo vệ bằng RLS)
supabase/migrations/001_init.sql
tests/*.test.mjs      node --test cho core/sync/recurring
vercel.json           header no-cache cho sw.js
```

### Schema Supabase (`001_init.sql`)
Mọi bảng đều có các cột `user_id uuid default auth.uid()`, `updated_at timestamptz` (trigger set `now()`) và `deleted_at` (soft delete). `id` là `text`, do client tạo. RLS áp cho select/insert/update với điều kiện `user_id = auth.uid()`.
- `wallets`: `name`, `kind` (cash|bank|credit), `opening_balance bigint`, `sort`, `archived`, `credit_limit`, `statement_day`, `due_day` (cho thẻ), `overdraft_limit`, `overdraft_rate` (cho tài khoản thấu chi)
- `installments`: xem mục Trả góp ở dưới
- `categories`: `name`, `type` (in|out), `color`, `sort`. Giao dịch tham chiếu loại theo `id` nên đổi tên loại không làm mất liên kết.
- `transactions`: `wallet_id`, `type` (in|out|transfer|adjust), `amount bigint`, `category_id` (null nếu là transfer), `to_wallet_id` (dùng khi transfer), `date`, `note`, `recurring_id`
- `recurring`: `wallet_id`, `type`, `amount`, `category_id`, `note`, `freq` (monthly|weekly), `day`, `start_date`, `next_date`, `mode` (auto|remind), `active`
- `settings` (1 dòng mỗi user): `budgets`, `templates` (Mẫu, gồm từ tắt), `reminders`, `prefs` (đều là jsonb)
- Index `(user_id, updated_at)` trên mọi bảng để pull nhanh.
- Khi tạo tài khoản lần đầu, client seed: ví "Tiền mặt" cùng các loại mặc định (DEFAULT_CATS và DEFAULT_INCOME_CATS).

### Cơ chế sync (`js/sync.js`)
- **Push:** mỗi thay đổi được ghi vào outbox `{table,row}`, rồi upsert theo lô lên Supabase. Đẩy thành công thì xoá khỏi outbox. Nếu lỗi mạng thì thử lại khi có sự kiện `online` hoặc `visibilitychange`.
- **Pull:** khi mở app, khi app được focus lại và mỗi 60 giây, lấy `select * where updated_at > lastPulledAt` cho từng bảng, rồi gộp vào cache.
- **Xung đột:** last-write-wins theo từng dòng (dùng `updated_at` của server). Xoá là soft delete (`deleted_at`) để máy khác cũng nhận được lệnh xoá.
- **Chống trùng giao dịch định kỳ** khi 2 máy cùng tạo: id được tạo cố định là `r_<ruleId>_<date>`, upsert với `ignoreDuplicates`.
- **Dòng trạng thái `#sync`:** chuyển từ "Dữ liệu lưu trên thiết bị này" sang "Đã đồng bộ hh:mm", "Đang chờ mạng (n thay đổi)" hoặc "Lỗi đồng bộ".
- **Cache local:** localStorage theo key `mw.<userId>`. Đăng xuất thì xoá cache của user đó (hỏi xác nhận nếu outbox còn dữ liệu chưa đẩy).

### Tính năng mới
1. **Nhiều ví**
   - Form có thêm dropdown chọn ví, mặc định là ví dùng gần nhất.
   - Card "Ví" hiện số dư từng ví: `opening + thu − chi ± chuyển`.
   - Chuyển tiền giữa ví: type `transfer`, không tính vào thu/chi.
   - Nhập nhanh hỗ trợ `@vcb` để chọn ví.
   - Lọc danh sách theo ví.
2. **Giao dịch định kỳ**
   - Thêm/sửa trong panel riêng, chọn tần suất hằng tháng (ngày N) hoặc hằng tuần.
   - Khi mở app, `recurring.js` sinh các giao dịch đến hạn (`next_date <= hôm nay`, kể cả các kỳ bị lỡ), rồi đẩy `next_date` sang kỳ sau.
   - Chế độ `remind` thì chỉ hiện banner "Đến hạn: Tiền nhà 8tr · Thêm" thay vì tự thêm.
3. **Báo cáo năm**
   - Card mới có nút chọn năm, biểu đồ cột 12 tháng (thu/chi), bảng tháng × thu/chi/còn lại, tổng theo loại cả năm.
   - Xuất Excel năm, tái dùng `buildXlsx(from,to,period)` với khoảng `YYYY-01-01 → YYYY-12-31`.

Các phần cũ chuyển sang dùng `category_id`/`wallet_id`: `summarize`, `catOrder`, `budgets` (key theo category_id), Excel export/import (cột thêm "Ví"). Bỏ hẳn backup/restore JSON.

### Giao diện iPhone (đã duyệt hướng, canvas "My Wallet v3 — iPhone UI")
- Thiết kế: https://claude.ai/artifact/9VbAFi82zShe9diKjPfUrJ. Code phải bám theo canvas này.
- Tab bar dưới: **Sổ · Ví · (+) · Báo cáo · Cài đặt**. Nút + mở sheet Thêm giao dịch.
- Sổ chỉ có 4 khối: số liệu tháng, banner đến hạn, nhập nhanh + nút mẫu đã ghim, danh sách. Trạng thái đồng bộ là một icon. Không có dải ví.
- Cài đặt (tab): tài khoản + đăng xuất, Loại, Ngân sách, Mẫu, Định kỳ & trả góp, Nhắc nhở (một mục chung), ngôn ngữ, giao diện, ẩn số tiền, xuất Excel/nhập, xóa dữ liệu.
- Báo cáo có nút chuyển Tháng / Năm / Kiến thức:
  - Tháng: donut theo loại, ngân sách, so với cùng kỳ tháng trước, trung bình/ngày, dự báo cuối tháng có tính khoản định kỳ.
  - Năm: biểu đồ 12 tháng, theo loại / theo tháng, xuất Excel năm.
- Sửa giao dịch mở dạng sheet. Danh sách có vuốt trái (Nhân bản hôm nay / Xóa), xóa xong có Hoàn tác, không dùng hộp xác nhận.
- Bỏ banner nhắc sao lưu / xuất Excel vì dữ liệu đã nằm trên cloud.

### Màn bổ sung (canvas hàng 4)
- **Chào / hướng dẫn cài:**
  - Nhận ra đang mở trong Zalo/Messenger hoặc Safari chưa cài, thì hiện 3 bước cài kèm nút Copy link.
  - Trên máy tính không bắt buộc cài.
- **Thiết lập lần đầu** (sau lần đăng nhập đầu tiên):
  - Chọn ví bằng chip, nhập số dư hiện tại; có "+ Có thấu chi" ngay trên từng ngân hàng.
  - Bật nhắc 21:00.
  - "Bỏ qua" thì chỉ tạo ví Tiền mặt.
- **Chi tiết ví thường:**
  - Hiện số dư, nút ⇄ Chuyển, nút Điều chỉnh số dư và giao dịch của riêng ví.
  - Điều chỉnh tạo 1 giao dịch `type: 'adjust'` bằng phần chênh lệch; giao dịch này **không tính vào báo cáo thu/chi**, chỉ đổi số dư.
- **Nhắc nhở:** 4 công tắc, mỗi cái có lựa chọn thời gian:
  - Ghi chép 20/21/22h.
  - Định kỳ: đúng ngày / trước 1 / trước 3 ngày.
  - Thẻ: trước 1 / 3 / 5 ngày.
  - Lãi thấu chi cuối tháng.
  - Lưu theo từng người và từng máy (`push_subscriptions` + `settings.reminders`).
- **Giao diện tối:** dùng bảng màu `[data-theme=dark]` của rev2. Nền #111418, card #1b2026, chữ #eceff3, phụ #9aa4b0, accent #4a93ee (chữ trên accent #0b0f14), thu #4cc38a, chi #ff8f86.

### Màu nút (accent) tùy chỉnh
- Cài đặt → Giao diện → **Màu nút**: 6 màu có sẵn + 1 màu tùy chọn. Lưu trong `settings.prefs.accent` nên đồng bộ theo tài khoản.
  - Màu có sẵn: Xanh dương `#1f6fd1` (mặc định), Tím `#6d4fd1`, Xanh ngọc `#0f7d82`, Cam `#c2560f`, Hồng `#c23a78`, Than `#2f3640`.
  - Cả 6 màu đều đạt tương phản ≥ 4.5:1 với chữ trắng.
- Chỉ đổi biến CSS `--accent` (nút chính, link, tab đang chọn, nút +, viền chip chọn) và `--accent-soft` (nền nhạt tự tính từ accent).
- **Không đổi** màu Thu (xanh lá) / Chi (đỏ) / cảnh báo ngân sách, để giữ ý nghĩa của màu.
- Màu tùy chọn: tự tính màu chữ trên nút (trắng hoặc đen) theo độ tương phản. Nếu cả hai đều < 4.5:1 thì tự làm đậm màu nền (ở chế độ sáng) hoặc làm sáng màu nền (ở chế độ tối) cho đến khi đạt.
- Mặc định đổi từ `#2a7de1` (chỉ đạt 4.1:1) sang `#1f6fd1` (4.9:1).

### Bổ sung sau review (08/12/2026)
- **Kiến thức** (nằm trong Báo cáo, nội dung tĩnh, không cần sync):
  - Phương pháp: 50/30/20, 6 chiếc hũ, zero-based, phong bì, Kakeibo, trả cho mình trước. Nút "Áp dụng vào ngân sách" tạo ngân sách theo thu nhập tháng.
  - Thuật ngữ: có ô tìm kiếm, công thức và ví dụ.
  - Máy tính: lãi kép (có góp thêm hằng tháng), vay trả góp (trả đều và dư nợ giảm dần), mục tiêu tiết kiệm. Quy tắc 72 là một mục trong Thuật ngữ.
  - Đặt trong `js/finance.js` (hàm thuần, có test) và `js/learn.js` (nội dung + UI).
- **Ô số tiền tính được phép tính** (`120+85`). Parser an toàn, không dùng `eval`.
- **Tự đoán ví và loại** theo ghi chú và thói quen (lần dùng gần nhất có cùng ghi chú).
- **Nhắc ghi chép bằng web push:** 21:00 nếu hôm đó chưa ghi khoản nào, và khi khoản định kỳ đến hạn.
  - Cách làm: Supabase `pg_cron` + Edge Function gửi Web Push (khóa VAPID để trong secret của Supabase, không commit).
  - Chỉ chạy trên iOS 16.4+ khi app đã được thêm ra màn hình chính.
  - Thêm bảng `push_subscriptions`.
- **Thẻ tín dụng** (ví loại `credit`):
  - Quẹt thẻ là khoản Chi, ghi theo ngày quẹt, ví = thẻ. Dư nợ thẻ là số âm.
  - Trả thẻ là `transfer` từ ví ngân hàng sang thẻ, không tính Chi lần hai.
  - Thêm vào bảng `wallets`: `credit_limit`, `statement_day`, `due_day`.
  - Màn chi tiết thẻ:
    - Dư nợ / hạn mức / còn dùng được.
    - Số cần trả của kỳ sao kê gần nhất và hạn trả.
    - Nút "Trả thẻ" điền sẵn số tiền.
    - Giao dịch chia theo kỳ sao kê.
  - Nhắc hạn trả thẻ qua web push (dùng chung cơ chế nhắc ghi chép).
- **Trả góp qua thẻ** (bảng `installments`):
  - Các cột: `wallet_id` (thẻ), `name`, `price`, `months`, `monthly_rate`, `fee_pct`, `start_statement`, `category_id`, `expense_mode` (`per_period` mặc định | `full_at_purchase`).
  - Mỗi kỳ sinh 1 giao dịch Chi trên thẻ vào ngày sao kê, id cố định `i_<planId>_<k>` (chống trùng như định kỳ). Phí chuyển đổi tính vào kỳ đầu.
  - Phần chưa đến kỳ không tính vào dư nợ thẻ, nhưng có trừ vào "còn dùng được" của hạn mức.
  - Kỳ có lãi (> 0%) thì tính theo công thức trả đều; dùng chung hàm trong `js/finance.js`.
- **Thấu chi** (ví `bank`):
  - Thêm cột `overdraft_limit` và `overdraft_rate` vào `wallets`. Số dư được phép âm tới −hạn mức.
  - Lãi tạm tính = |số dư âm| × lãi năm / 365 × số ngày. Chỉ để hiển thị, không tự ghi.
  - Cuối tháng nhắc ghi tiền lãi ngân hàng thực trừ (loại "Lãi & phí ngân hàng").
  - Có nút "Nạp để hết thấu chi" = transfer điền sẵn số tiền.
- **Không làm:** cho vay / đi vay, ảnh hóa đơn, Face ID, widget, sao lưu/khôi phục .json, nhập dữ liệu từ rev2 (dữ liệu rev2 chỉ là dữ liệu test; dữ liệu v3 đã nằm trên cloud).

### Gộp để app gọn (review 08/12/2026)
- **Mẫu** = từ tắt + nút nhanh gộp làm một (bảng `settings.templates`): mỗi mẫu có `key` (từ tắt), `type`, `category_id`, `wallet_id`, `note`, `amount` (tuỳ chọn), `pinned` (tối đa 6, hiện trên Sổ). Bỏ `aliases`/`hidden_aliases`; từ tắt có sẵn chỉ là mẫu seed khi tạo tài khoản.
- **Tạo lặp lại / trả góp chỉ từ form Thêm giao dịch**: hàng "Lặp lại" (mọi ví) và "Trả góp" (chỉ hiện khi ví là thẻ). Màn Định kỳ & trả góp chỉ để xem/sửa/dừng. Định kỳ và trả góp dùng chung engine sinh giao dịch (`js/schedule.js`).
- **Chi tiết ví** là một màn chung cho mọi ví. Các phần hạn mức, sao kê, trả góp, lãi thấu chi chỉ hiện khi ví có cấu hình đó.
- **Ẩn độ phức tạp:** tài khoản mới chỉ có ví Tiền mặt. Form Thêm ví hiện thêm ô theo loại (Ngân hàng: công tắc thấu chi tắt sẵn; Thẻ: hạn mức, ngày sao kê, hạn trả, ví trả thẻ).
- **Nhiều ví mà vẫn gọn:**
  - Thấu chi là thuộc tính của tài khoản ngân hàng (nhãn "thấu chi"), không tạo ví riêng.
  - Tab Ví chia 2 nhóm: "Tiền mặt & tài khoản" và "Thẻ tín dụng". Phần đầu hiện Đang có / Đang nợ / Ròng. Kéo để sắp xếp (`sort`).
  - Ví không dùng nữa thì Ẩn (`archived`): không hiện ở form, vẫn giữ lịch sử trong báo cáo.
  - Form Thêm giao dịch chỉ hiện 3 ví dùng nhiều nhất (đếm 30 ngày gần nhất) + "Khác ▾". Gõ nhanh chọn ví bằng `@<từ tắt ví>`.
  - Không còn form chuyển tiền trong tab Ví: nút "⇄ Chuyển" mở form Thêm ở tab Chuyển.
- **Nhắc nhở**: một mục, có 4 công tắc (ghi chép 21:00, định kỳ đến hạn, hạn trả thẻ, lãi thấu chi cuối tháng).


### Các bước thực hiện (chia 3 đợt phát hành; mỗi bước 1 commit trên `claude/brave-clarke-4dfadm`)
**v3.0: đồng bộ + tính năng chính**
1. **Đưa code vào repo:** tách `index.html` rev2 thành các module (chưa đổi hành vi), viết test cho `core.js`.
2. **Supabase** *(cần bạn duyệt: tạo project free)*: migration `001_init.sql` (đủ cột cho v3.1 để khỏi phải migrate lại), `get_advisors`, tắt đăng ký công khai, tạo tài khoản gia đình *(bạn đưa danh sách email)*.
3. **Data layer:** `store.js`, `sync.js`, đăng nhập email + mật khẩu (quên mật khẩu bằng OTP), seed dữ liệu lần đầu đăng nhập, UI dùng id.
4. **Giao diện mới:** tab bar, Sổ gọn, sheet Thêm/Sửa, vuốt trái + Hoàn tác, Mẫu gộp, Cài đặt.
5. **Ví thường** (tiền mặt / ngân hàng) + chuyển tiền + form Thêm ví.
6. **Định kỳ** (engine `schedule.js`), **Báo cáo tháng + năm**, máy tính trong ô số tiền, tự đoán ví/loại.
7. **Deploy v3.0** *(cần bạn duyệt: push GitHub, tạo project Vercel)*: kết nối Vercel, thêm domain vào Supabase Auth, bump cache SW.

**v3.1: thẻ & nợ ngân hàng**
8. Thẻ tín dụng (kỳ sao kê, trả thẻ), trả góp (dùng `schedule.js`), thấu chi, màn Chi tiết ví chung.

**v3.2: kiến thức & nhắc nhở**
9. Kiến thức trong Báo cáo (`finance.js` + `learn.js`).
10. Nhắc nhở web push *(cần bạn duyệt: Edge Function + cron trên Supabase)*.

### Kiểm tra
- `node --test`: parse nhập nhanh, gộp dữ liệu khi sync (LWW, soft delete), sinh định kỳ (kỳ bị lỡ, ngày 31 rơi vào tháng ngắn, id không trùng), số dư ví khi có transfer.
- Playwright trên server tĩnh local:
  - 2 browser context đăng nhập cùng user test: thêm/sửa/xoá ở A thì B thấy sau khi pull.
  - `context.setOffline(true)`: thêm giao dịch, bật mạng lại thì giao dịch được đẩy lên.
  - User thứ 2 không thấy dữ liệu của user 1 (kiểm RLS).
- Supabase `get_advisors`: không còn cảnh báo security.
- Bạn tự test thật: mở URL Vercel trên iPhone, Add to Home Screen, đăng nhập bằng email + mật khẩu, rồi so dữ liệu với PC.

### Lưu ý
- Supabase free tự **pause project sau 7 ngày không có truy cập**. Dùng hằng ngày thì không bị; nếu bị pause, dữ liệu không mất, vào dashboard bấm Restore là xong.
- Publishable key nằm công khai trong `config.js` là bình thường; dữ liệu được bảo vệ bằng RLS. Không đưa `service_role` key vào repo.
