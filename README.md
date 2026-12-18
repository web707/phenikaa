# Nhà thi đấu Đại học Phenikaa

1. Giải nén toàn bộ thư mục.
2. Trên Windows, bấm đúp **open-web.cmd**. Máy cần Node.js hoặc Python 3. Giữ cửa sổ lệnh mở trong lúc dùng web.
3. Chọn **Trong nhà**, **Khán đài**, **Từ trên** hoặc **Mặt tiền**. Kéo để xoay, cuộn để thu phóng, kéo bằng nút phải để dịch chuyển. Trên điện thoại, dùng một ngón để xoay và hai ngón để thu phóng hoặc dịch chuyển.
4. Bấm số thảm trong khung 3D hoặc trên sơ đồ để đến góc nhìn gần. Tắt công tắc hiện thảm để xem sàn gỗ.
5. Chọn **Cầu thang** rồi chọn một trong ba góc ở tầm mắt. Có thể tắt riêng backdrop và bàn đại biểu để xem chân khán đài.
6. Bấm **Bàn giáp** hoặc **Cân điện tử** trong mục **Thiết bị** để quan sát ở cự ly gần. Từ góc **Từ trên**, có thể bấm trực tiếp các điểm **Giáp** và **Cân** trên sơ đồ.

Trên điện thoại, thanh đổi góc nằm dưới khung 3D. Dùng **⛶** để mở rộng khung xem. Khi bấm thảm hoặc thiết bị ở phía dưới, trang sẽ cuộn về mô hình để xem góc mới.

Để mở trên điện thoại thật, kết nối điện thoại và laptop vào cùng Wi-Fi. Trên Windows, bấm đúp **open-phone.cmd**, giữ cửa sổ lệnh mở và nhập địa chỉ được in ra vào trình duyệt trên điện thoại. Cách này dùng Node.js. Trên macOS hoặc Linux, chạy `node server.cjs --lan`.

Các góc trong nhà giới hạn camera theo lòng nhà thi đấu. Dùng **Từ trên** để xem toàn bộ sơ đồ hoặc **Mặt tiền** để xoay quanh bên ngoài. Nút **↺** đưa camera về góc đã chọn.

Trên macOS hoặc Linux, chạy `node server.cjs` trong thư mục này và mở `http://127.0.0.1:8044/`. Nếu nhúng vào một website có sẵn, có thể phục vụ cả thư mục trên máy chủ tĩnh.

## Tệp mô hình 3D

Thư mục `models` có hai tệp GLB. `phenikaa-trong-nha.glb` gồm nội thất và ba thảm. `phenikaa-mat-tien.glb` chứa mô hình vỏ nhà nhìn từ ngoài. Tệp GLB dùng mét và lưu kích thước của bản dựng tại thời điểm xuất.

## API

Web gọi `GET /api/arena.json` để lấy kích thước theo mét và vị trí ba thảm, backdrop, sáu bàn đại biểu, bàn giáp và cân điện tử. Máy chủ Node cũng phục vụ `GET /api/arena`. Gốc tọa độ nằm ở tâm sàn. Trên sơ đồ nhìn từ trên, `x` tăng về bên phải, `z` tăng về phía dưới. Chỉnh `api/arena.json` để cập nhật kích thước và bố trí mô hình.

## Tài liệu đối chiếu

Hình dáng được dựng từ ảnh bạn gửi và đối chiếu với [tour công khai Đại học Phenikaa](https://vrtour.phenikaa-uni.edu.vn/). [Phenikaa Lighting](https://phenikaalighting.com/cam-hung-chieu-sang/nha-thi-au-a-nang-ai-hoc-phenikaa.html) công bố diện tích 5.000 m² cho không gian dự án chiếu sáng. Chiều dài, chiều rộng, cao độ, số bậc và kích thước bậc thang được ước tính theo ảnh. Mỗi thảm rộng 10 × 10 m theo số đo bạn cung cấp, với hai thảm phía trên và một thảm ở giữa phía dưới theo sơ đồ.
