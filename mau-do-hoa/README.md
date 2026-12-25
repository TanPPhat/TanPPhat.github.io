# Mẫu đồ họa mới cho làng NomNom

**Trạng thái: TẠM HOÃN từ 25/12/2026. Bản mẫu lần 2, chưa được duyệt, chưa gắn vào game.** Nhánh `mau-do-hoa-moi`, chỉ thêm thư mục này, không sửa file nào của game.

## Tạm hoãn từ 25/12/2026

Chủ dự án tạm dừng phát triển thêm, làm tiếp khi có tin nhắn mới. **Kiểu đồ họa này chưa được duyệt cho cả làng**, nên chưa gộp và chưa gắn vào game.

**Đã xong (mẫu lần 2):** Người Gửi Thư, skin áo phao thám hiểm, Lò Bánh Gừng (ngoài, lưng nhà, bên trong), sân trung tâm lát đá, trang so sánh cũ và mới.

**Khi làm tiếp, theo thứ tự:**
1. Kéo `main` mới nhất vào nhánh này trước, kể cả phần ngồi thấp và bò (PR số 5) nếu đã gộp. Phần đó cần thử lại vì khớp vai và tay ở đây đã đổi chỗ.
2. Hỏi lại chủ dự án: đây đã là kiểu muốn cho cả làng chưa?
3. Sửa nốt mẫu: nếp nhăn quanh miệng khi nhìn gần; kẹo mút ngoài cửa sổ còn góc cạnh khi nhìn từ trong tiệm; trong tiệm nặng hơn bản cũ; cây thông và đống lửa trên sân mới là đồ đứng tạm.
4. Được duyệt thì mới gắn vào game, rồi làm các nhân vật, skin, nhà, đường phố, mặt đất và hồ còn lại.

**Số đo** (1280×720, vẽ bằng phần mềm, không có card đồ họa): sân 40 người và 4 nhà 204 ms cũ, 214 ms mới; trong tiệm 61 ms cũ, 108 ms mới; nhìn cả sân 76 ms cũ, 89 ms mới. Chưa xem trong trình duyệt thật.

**Gói lại trang mẫu từ bản tải về mới tinh** (không phải nướng lại mô hình):

```
cd mau-do-hoa/cong-cu && npm install
cp -r ../mo-hinh ra
node xuatcu.js            # Linux không màn hình: xvfb-run -a node xuatcu.js
node dongtrang.js         # dist/ là trang tách tệp, dist-mot/index.html là trang một tệp
```

Rồi chép `index.html`, `ma`, `mo-hinh` trong `dist/` đè lên `mau-do-hoa/`.

## Xem mẫu

Mở `index.html` (qua máy chủ web, ví dụ `npx serve`) để xoay, phóng to, đổi ngày / chiều / tối, xem cũ và mới cạnh nhau, và bấm **Đo máy này** để so tốc độ trên máy của bạn.

| Đã làm | Tệp |
| --- | --- |
| Nhân vật: Người Gửi Thư | `mo-hinh/mat.*`, `dua.*` |
| Skin: áo phao thám hiểm | `mo-hinh/phao.*` |
| Nhà: Lò Bánh Gừng, ngoài và lưng nhà | `mo-hinh/nha.*`, ảnh lát `gung go da tuyet` |
| Bên trong tiệm bánh | `mo-hinh/trong.*`, `phong.webp` (ảnh gian phòng cho cửa sổ nhìn từ xa) |
| Sân trung tâm lát đá | `mo-hinh/san.*`, ảnh lát `soi`; `cay.*` là cây thông và đống lửa đứng tạm cho có tỉ lệ |
| Bản đứng xa của người | `mo-hinh/xa.*` |
| Bản đang dùng trong game, để so sánh | `mo-hinh/cu*` |

## Sửa ở lần 2, theo góp ý

- **Khớp vai và tay đổi chỗ** (tên khớp giữ nguyên): vai 0,76 → 0,702; khuỷu −0,39 → −0,3705; bàn tay −0,41 → −0,3895. Tức là vai thấp xuống 5,8 cm và tay ngắn đi 5%. Phần ngồi thấp và bò (PR số 5) cần thử lại với bộ xương này khi gắn.
- Khuôn mặt gọn hơn, má và cằm mềm hơn, mắt mở hơn; nách áo hết bị kéo khi giơ tay.
- Tiệm bánh có nội thất đúng vị trí quầy, lò, kệ, bàn của game; lưng nhà có cửa sau, đống củi, hoa văn kem.
- Sân trung tâm: đá viên nhỏ có độ nổi, dải đá sáng, ngôi sao quanh đống lửa, bó vỉa từng viên, tuyết dồn mép và lấp khe.
- Ánh sáng trời gói thành 9 màu thay cho đọc ảnh môi trường ở từng điểm ảnh; đèn trong tiệm nướng sẵn vào mô hình.

## Mã

- `ma/nguoi-moi.js`: dựng người. Khớp xương cùng tên với game, nên `animate()` của game điều khiển được ngay (đã thử đi, đứng, vẫy tay, xem `anh/trong-game.jpg`).
- `ma/nha-moi.js`: dựng nhà, vật liệu dùng chung cho mọi nhà, cửa kính ở xa tự vẽ gian phòng, ở gần thì nhìn thấu vào nội thất thật; có cả vật liệu mặt đá và vật liệu trong nhà.
- `ma/moi-truong.js`: bầu trời và ánh sáng môi trường ba buổi.
- `ma/cu-dong.js`: dáng đứng và dáng đi mới. `ma/hinh-cu.js`: dựng lại bản cũ. `ma/trang.js`: trang xem.
- `cong-cu/`: mã khắc hình, trải ảnh và kiểm tra, chạy bằng Node. Trang không cần tới.

## Số đo (tam giác, không tính bóng)

| | Cũ | Mới, gần nhất | Vừa | Xa | Rất xa |
| --- | --- | --- | --- | --- | --- |
| Người Gửi Thư | 14.044 | 40.767 | 9.924 | 4.295 | 1.386 |
| Áo phao | 14.812 | 46.380 | 11.379 | 4.330 | 1.444 |
| Lò Bánh Gừng, đứng ngoài | 29.308 | 171.752 | 41.275 | 9.855 | |
| Đứng trong tiệm, không tính người | 29.308 | 175.467 | | | |
| Sân trung tâm, kèm cây và lửa | 12.364 | 53.340 | 24.969 | 9.385 | |

Thời gian vẽ một khung, 1280×720, vẽ bằng phần mềm trên máy không có card đồ họa:

| | Cũ | Mới |
| --- | --- | --- |
| Sân có 40 người và 4 nhà (tính cả bóng: 1.393.249 và 511.068 tam giác, 151 và 166 lần vẽ) | 204 ms | 214 ms |
| Đứng ở cửa trong tiệm | 61 ms | 108 ms |
| Nhìn cả sân | 76 ms | 89 ms |

Tức là cảnh đông gần ngang bản cũ, còn đứng trong tiệm nặng hơn bản cũ. **Chưa đo trên máy có card đồ họa và chưa xem trong trình duyệt thật.** Đo lại: `node do.js`, `node kiemtra.js do 1280 720`.

## Còn lại

- Chưa gắn vào game: thêm ánh sáng trời gói gọn (`ma/moi-truong.js`), chọn mức xa gần theo khoảng cách, cánh cửa mở được, thay `plaza` trong `js/02-sky.js` bằng sân mới.
- Trong tiệm còn nặng hơn bản cũ, cần giảm tiếp khi gắn.
- Các nhân vật, skin, tòa nhà khác, cây thông lớn, đường phố, mặt đất và hồ: chưa làm, chờ duyệt mẫu này.

## Làm lại mô hình

```
cd mau-do-hoa/cong-cu && npm install
node xuatcu.js                                   # lấy bản cũ từ game
node t/vanlieu.js && node t/nha.js               # nhà
node t/trong.js && node t/anhphong.js            # bên trong tiệm
node t/san.js                                    # sân trung tâm
node t/nen.js t/nguoi.js mat 1024 1              # đầu
node t/nen.js t/nguoi.js dua 2048 1 t/nguoi.js:mat
node t/nen.js t/nguoi.js phao 2048 1 t/nguoi.js:mat
node t/xa.js dua phao                            # bản đứng xa
node dongtrang.js ..                             # gói lại trang
```

Trên máy Linux không có màn hình, thêm `xvfb-run -a` trước các lệnh có vẽ hình.
