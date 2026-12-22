# Sổ báo giá Điện Máy Xanh
[Mở ứng dụng trên GitHub Pages](https://lebangdinh.github.io/baogia/)

## Lập báo giá

1. Điền thông tin khách, hoặc chọn **Tra cứu** để gửi riêng mã số thuế doanh nghiệp đến VietQR. Kiểm tra tên và địa chỉ được trả về. Người nhận và số điện thoại có thể điền tay hoặc dùng lại từ lịch sử.
2. Nhập sản phẩm thủ công, dán link Điện Máy Xanh hoặc Thế Giới Di Động, hoặc nhập tệp XLSX, XLS, CSV. Khi nhập tệp, chọn lại dòng tiêu đề, cột và kiểm tra các dòng trước khi thêm. Không có sản phẩm hoặc giá bán cố định.
3. Chọn khu vực và kiểm tra lại mã hàng, phiên bản, giá bán, chương trình khuyến mãi. Nguồn có thể từ chối tra cứu hoặc trả về khu vực khác. Khi đó mở trang sản phẩm, sao chép phần giá, dùng **Đọc giá đã dán** hoặc nhập tay. Trên Chrome và Edge máy tính có thể dùng tiện ích tuỳ chọn trong mục **Dán link**. Tiện ích đọc khu vực hiển thị trên trang bán hàng trong trình duyệt.
4. Chỉnh số lượng, chiết khấu theo phần trăm, số tiền giảm hoặc giá bán sau giảm. Công thức mặc định là `SL * GIA_GIAM`, tổng là `TONG_DONG`. Chiết khấu toàn đơn áp dụng trước VAT cộng thêm. Xem trước rồi chọn PDF, Word hoặc Excel.
5. Trong **Thiết lập**, chọn mẫu có ảnh hoặc mẫu gọn, sửa nhân viên, điện thoại, chữ ký, tiêu đề và điều khoản. Chữ ký là ảnh minh hoạ trên chứng từ, không có chức năng ký số.

## Lịch sử và quyền riêng tư

Bản nháp lưu trong localStorage. Lịch sử lưu trong IndexedDB theo trình duyệt và tên miền, mỗi lần lưu hoặc xuất có thay đổi sẽ tạo một phiên bản. Chỉ dùng trên thiết bị tin cậy. Việc xoá dữ liệu trình duyệt có thể làm mất các bản lưu cục bộ.

Đồng bộ mặc định tắt. Trong **Lịch sử → Ghép máy tính và điện thoại**, tạo mã trên máy đầu tiên, sao chép mã sang máy thứ hai và chọn **Ghép thiết bị**. Khi xác nhận, lịch sử hiện có trên hai máy sẽ được gộp. Bản nháp không đồng bộ. Có thể chọn **Đồng bộ ngay**. Việc xoá một bản đã ghép sẽ đồng bộ tới các máy còn lại. Ngắt ghép không xoá các bản sao đã lưu.

Giữ kín mã ghép. Người có mã có quyền đọc, thêm và xoá dữ liệu trong nhóm. Thiết bị lưu mã trong trình duyệt. Mỗi bản được mã hoá bằng AES-GCM trên thiết bị trước khi gửi, gồm các ảnh và chữ ký. Dịch vụ nhận mã định danh nhóm, bản mã và thông tin cần thiết để nhận biết thay đổi. Bản trên 1,3 MB chỉ lưu cục bộ. Khi dán link, hệ thống gửi đường dẫn sản phẩm đã lọc và tỉnh đã chọn để tra cứu, ảnh được lấy từ CDN của nhà bán lẻ.

## Mã nguồn

GitHub Pages phục vụ trực tiếp thư mục `docs` trên `main`. Sửa giao diện trong `src`, chạy `npm run build:pages`, commit cả mã và tệp đã tạo. `npm test` kiểm tra tính tiền, xuất tệp, nhập hàng, lịch sử, mã số thuế, ghép thiết bị và phân tích trang bán hàng. Dùng Node.js 22 trở lên. `npm run dev` chạy giao diện cục bộ và bộ đọc sản phẩm.

Phần dịch vụ chạy riêng. `npm run build` tạo Worker ES module ở `dist/server/index.js`. Để tự triển khai, cấu hình D1 với binding `DB`, áp dụng SQL trong `drizzle`, cấu hình miền giao diện được phép trong `src/worker.mjs` và địa chỉ dịch vụ trong `src/tools.js`. Đồng bộ chỉ hoạt động từ miền đã cấu hình. Đóng gói lại tiện ích bằng `python extension/package.py` nếu thay đổi mã tiện ích.

