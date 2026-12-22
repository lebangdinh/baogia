# Sổ báo giá Điện Máy Xanh
[Mở ứng dụng trên GitHub Pages](https://lebangdinh.github.io/baogia/)

## Lập báo giá

1. Điền thông tin khách, hoặc chọn **Tra cứu** để gửi riêng mã số thuế doanh nghiệp đến VietQR. Kiểm tra tên và địa chỉ được trả về. Người nhận và số điện thoại có thể điền tay hoặc dùng lại từ lịch sử.
2. Nhập sản phẩm thủ công, dán link Điện Máy Xanh, Thế Giới Di Động, TopZone hoặc nhập tệp XLSX, XLS, CSV. Khi nhập tệp, chọn lại dòng tiêu đề, cột và kiểm tra các dòng trước khi thêm. Không có sản phẩm hoặc giá bán cố định.
3. Mở **Dán link**, chọn tỉnh và dán đường dẫn sản phẩm. Ứng dụng ưu tiên thông tin sản phẩm theo tỉnh từ cửa hàng trong link, sau đó mới thử đọc trang sản phẩm. Khi cửa hàng trả về nhiều màu hoặc phiên bản, chọn lại để tra giá, mã và ảnh. Kiểm tra màu sau khi đổi dung lượng vì phiên bản mới có thể mở với màu mặc định.
   - Khi có nút **So giá TopZone** hoặc **So giá Điện Máy Xanh**, bấm để kiểm tra cùng mã hàng tại tỉnh đã chọn. Chỉ đề xuất giá khi khớp mã, khu vực và nguồn bán có giá khả dụng. Chọn **Dùng giá** nếu muốn đổi nguồn. Hai chuỗi có thể dùng đường dẫn khác nhau nên một số mẫu cần dán link trực tiếp.
   - Trên điện thoại, chạm biểu tượng mắt xích dưới màn hình để dán link. Chạm **Tổng tiền** để chỉnh chiết khấu, VAT và xuất tệp.
   - Nếu nguồn chậm hoặc không phản hồi, có thể xuất hiện thẻ riêng cho cùng đường dẫn mẫu hàng ở chuỗi còn lại. Với đường dẫn có mã hàng, mã của gợi ý phải trùng. Đối với link không có mã, hãy kiểm tra lại dung lượng và màu mặc định. Chỉ khi chọn **Dùng giá** ứng dụng mới chuyển sang link và giá của chuỗi đó.
   - Với giá ẩn, thiếu dữ liệu, khác mã hàng, khác khu vực hoặc chương trình không xác định, kiểm tra tại trang nguồn rồi nhập giá hoặc chọn **Đọc giá đã dán**. Với Điện Máy Xanh và Thế Giới Di Động, tiện ích tuỳ chọn dành cho Chrome và Edge trên máy tính có thể đọc trang đang hiển thị theo khu vực đã chọn trên trang bán hàng.
4. Nhập **Giá niêm yết** và **Giá sau khuyến mãi** cho một sản phẩm. Để trống ô thứ hai để dùng giá niêm yết. Nhập 0 để tặng miễn phí.
   - Bấm **+ Khuyến mãi khác** dưới sản phẩm rồi chọn loại và mức giảm theo % hoặc ₫ cho mỗi sản phẩm. Bấm dấu × để gỡ từng ưu đãi.
   - **Mua nhiều giảm nhiều** chỉ áp dụng khi số lượng của dòng đạt mức tối thiểu. **Combo** có thể áp dụng thủ công hoặc gắn với một dòng hàng khác. Khi chọn dòng mua kèm, ưu đãi áp dụng cho mọi sản phẩm của dòng đang chỉnh nếu có món mua kèm trong báo giá. **Khác** cho phép đặt tên riêng.
   - Các ưu đãi đủ điều kiện được tính lần lượt từ trên xuống trên số tiền còn lại, làm tròn đến đồng sau mỗi bước. Ví dụ, giá 900.000 ₫ giảm 10% rồi giảm tiếp 50.000 ₫ còn 760.000 ₫/sản phẩm.
   - Công thức mặc định là `SL * GIA_GIAM`, tổng là `TONG_DONG`. `GIA_GIAM` là đơn giá cuối sau ưu đãi, `GIAM` là chênh lệch với giá niêm yết. Chiết khấu toàn đơn áp dụng trước VAT cộng thêm. Bản xem trước và PDF, Word, Excel có chi tiết các ưu đãi đã áp dụng. Nếu cần đổi điều kiện, hãy sửa trên web và xuất lại để cập nhật phần diễn giải.
5. Trong **Thiết lập**, chọn mẫu có ảnh hoặc mẫu gọn, sửa nhân viên, điện thoại, chữ ký, tiêu đề và điều khoản. Chữ ký là ảnh minh hoạ trên chứng từ, không có chức năng ký số.

## Lịch sử và quyền riêng tư

Bản nháp lưu trong localStorage. Lịch sử lưu trong IndexedDB theo trình duyệt và tên miền, mỗi lần lưu hoặc xuất có thay đổi sẽ tạo một phiên bản. Chỉ dùng trên thiết bị tin cậy. Việc xoá dữ liệu trình duyệt có thể làm mất các bản lưu cục bộ.

Đồng bộ mặc định tắt. Trong **Lịch sử → Ghép máy tính và điện thoại**, tạo mã trên máy đầu tiên, sao chép mã sang máy thứ hai và chọn **Ghép thiết bị**. Khi xác nhận, lịch sử hiện có trên hai máy sẽ được gộp. Bản nháp không đồng bộ. Có thể chọn **Đồng bộ ngay**. Việc xoá một bản đã ghép sẽ đồng bộ tới các máy còn lại. Ngắt ghép không xoá các bản sao đã lưu.

Giữ kín mã ghép. Người có mã có quyền đọc, thêm và xoá dữ liệu trong nhóm. Thiết bị lưu mã trong trình duyệt. Mỗi bản được mã hoá bằng AES-GCM trên thiết bị trước khi gửi, gồm các ảnh và chữ ký. Dịch vụ nhận mã định danh nhóm, bản mã và thông tin cần thiết để nhận biết thay đổi. Bản trên 1,3 MB chỉ lưu cục bộ. Khi dán link, hệ thống gửi đường dẫn sản phẩm đã lọc và tỉnh đã chọn để tra cứu, ảnh được lấy từ CDN của nhà bán lẻ.

## Mã nguồn

GitHub Pages phục vụ trực tiếp thư mục `docs` trên `main`. Sửa giao diện trong `src`, chạy `npm run build:pages`, commit cả mã và tệp đã tạo. `npm test` kiểm tra tính tiền, xuất tệp, nhập hàng, lịch sử, mã số thuế, ghép thiết bị và phân tích trang bán hàng. Dùng Node.js 22 trở lên. `npm run dev` chạy giao diện cục bộ và bộ đọc sản phẩm.

Phần dịch vụ chạy riêng. `npm run build` tạo Worker ES module ở `dist/server/index.js`. Để tự triển khai, cấu hình D1 với binding `DB`, áp dụng SQL trong `drizzle`, cấu hình miền giao diện được phép trong `src/worker.mjs` và địa chỉ dịch vụ trong `src/tools.js`. Đồng bộ chỉ hoạt động từ miền đã cấu hình. Đóng gói lại tiện ích bằng `python extension/package.py` nếu thay đổi mã tiện ích.

