# Hướng dẫn cài đặt & đóng gói Lumina Album Studio trên Windows (.EXE)

Ứng dụng hỗ trợ 2 cách sử dụng trực tiếp trên máy tính Windows (chạy ngoại tuyến, không cần internet sau khi cài đặt):

## Cách 1: Cài đặt trực tiếp thành ứng dụng Windows (Nhanh nhất — 10 giây)
1. Mở đường dẫn ứng dụng trên trình duyệt **Microsoft Edge** hoặc **Google Chrome**.
2. Nhấn nút **Cài Windows** trên thanh công cụ ứng dụng (hoặc nhấn biểu tượng cài đặt trên thanh địa chỉ trình duyệt).
3. Chọn **Cài đặt (Install)** → Ứng dụng sẽ tự tạo biểu tượng **Lumina Album Studio** ngoài Desktop và Start Menu, chạy trong cửa sổ riêng và hoạt động ngoại tuyến (Offline).

## Cách 2: Đóng gói thành file cài đặt `.EXE` độc lập (Electron)
Dự án đã được cấu hình sẵn đầy đủ bộ đóng gói Electron (`electron/main.cjs`, `electron/preload.cjs`, `electron-builder.json`, `build-windows.bat`).

### Yêu cầu
- Máy tính Windows 10/11 (64-bit) đã cài **Node.js LTS** (tải miễn phí tại https://nodejs.org/).

### Các bước đóng gói 1 chạm
1. Tải mã nguồn dự án về máy (file `.zip`) và giải nén ra thư mục bất kỳ (ví dụ: `D:\LuminaAlbumStudio`).
2. Nhấp đúp chuột vào tệp **`build-windows.bat`** nằm ngay trong thư mục gốc.
3. Chờ quá trình tự động cài thư viện và đóng gói hoàn tất (khoảng 1–2 phút).
4. Thư mục **`release\`** sẽ tự động mở ra với 2 tệp:
   - `Lumina Album Studio-1.0.0-nsis.exe`: Bộ cài đặt Windows chuẩn (có tạo shortcut Desktop & Start Menu).
   - `Lumina Album Studio-1.0.0-portable.exe`: Bản Portable chạy ngay không cần cài đặt (có thể chép sang USB dùng trên mọi máy Windows).
