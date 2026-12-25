# Mẫu đồ họa mới cho làng NomNom

**Trạng thái: bản mẫu, chờ duyệt. Chưa gắn vào game.** Nhánh `mau-do-hoa-moi`, chỉ thêm thư mục này, không sửa file nào của game.

Mở `index.html` (qua máy chủ web, ví dụ `npx serve`) để xoay, phóng to, đổi ngày / chiều / tối, xem cũ và mới cạnh nhau, và bấm **Đo máy này** để so tốc độ trên máy của bạn.

| Đã làm | Tệp |
| --- | --- |
| Nhân vật: Người Gửi Thư | `mo-hinh/mat.*`, `dua.*` |
| Skin: áo phao thám hiểm | `mo-hinh/phao.*` |
| Nhà: Lò Bánh Gừng | `mo-hinh/nha.*`, ảnh lát `gung go da tuyet` |
| Bản đứng xa của người | `mo-hinh/xa.*` |
| Bản đang dùng trong game, để so sánh | `mo-hinh/cu*` |

## Mã

- `ma/nguoi-moi.js`: dựng người. Khớp xương cùng tên với game, nên `animate()` của game điều khiển được ngay (đã thử đi, đứng, vẫy tay, xem `anh/trong-game.jpg`).
- `ma/nha-moi.js`: dựng nhà, vật liệu dùng chung cho mọi nhà, cửa kính có gian phòng giả bên trong.
- `ma/moi-truong.js`: bầu trời và ánh sáng môi trường ba buổi.
- `ma/cu-dong.js`: dáng đứng và dáng đi mới. `ma/hinh-cu.js`: dựng lại bản cũ. `ma/trang.js`: trang xem.
- `cong-cu/`: mã khắc hình, trải ảnh và kiểm tra, chạy bằng Node. Trang không cần tới.

## Số đo (tam giác, không tính bóng)

| | Cũ | Mới, gần nhất | Vừa | Xa | Rất xa |
| --- | --- | --- | --- | --- | --- |
| Người Gửi Thư | 14.044 | 40.750 | 13.680 | 4.310 | 1.405 |
| Áo phao | 14.812 | 46.375 | 15.217 | 4.333 | 1.443 |
| Lò Bánh Gừng | 29.308 | 130.229 | 31.599 | 9.624 | |

Cảnh 40 người và 4 nhà, 1280×720, tính cả bóng: cũ 1.358.854 tam giác, 135 lần vẽ; mới 557.376 tam giác, 181 lần vẽ. Vẽ bằng phần mềm, máy không có card đồ họa: cũ 224 ms, mới 255 ms một khung. **Chưa đo trên máy có card đồ họa và chưa xem trong trình duyệt thật.**

## Còn lại

- Chưa gắn vào game: cần bật ánh sáng môi trường trong `js/02-sky.js`, đổi hai tên biến `r1`, `r2` trong shader vải ở `js/09a-body.js` (trùng tên với three.js khi có ánh sáng môi trường), và chọn mức xa gần theo khoảng cách.
- Nách áo bị kéo khi giơ tay thật cao.
- Lưng nhà còn trơn. Bên trong nhà mới là hình giả sau cửa kính, chưa thay nội thất cũ.
- Các nhân vật, skin, tòa nhà khác, cây cối, mặt đất và hồ: chưa làm, chờ duyệt mẫu này.

## Làm lại mô hình

```
cd mau-do-hoa/cong-cu && npm install
node xuatcu.js                                   # lấy bản cũ từ game
node t/vanlieu.js && node t/nha.js               # nhà
node t/nen.js t/nguoi.js mat 1024 1              # đầu
node t/nen.js t/nguoi.js dua 2048 1 t/nguoi.js:mat
node t/nen.js t/nguoi.js phao 2048 1 t/nguoi.js:mat
node t/xa.js dua phao                            # bản đứng xa
node dongtrang.js ..                             # gói lại trang
```

Trên máy Linux không có màn hình, thêm `xvfb-run -a` trước các lệnh có vẽ hình.
