import React, { useState } from 'react';
import { X, MonitorDown, CheckCircle2, Copy, Check, HardDrive, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface WindowsPackageModalProps {
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const WindowsPackageModal: React.FC<WindowsPackageModalProps> = ({ onClose, onNotify }) => {
  const { isInstallable, isInstalled, isElectron, isIOS, install } = usePWAInstall();
  const [copiedCmd, setCopiedCmd] = useState(false);

  const handleInstallNow = async () => {
    const ok = await install();
    if (ok) {
      onNotify('Đã cài đặt Lumina Album Studio lên máy tính Windows!');
      onClose();
    }
  };

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText('npm install && npm install -D electron electron-builder && npm run build:win');
      setCopiedCmd(true);
      onNotify('Đã sao chép lệnh đóng gói file .EXE cho Windows.');
      window.setTimeout(() => setCopiedCmd(false), 2500);
    } catch {
      onNotify('Không thể sao chép tự động, vui lòng bôi đen dòng lệnh bên dưới.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[660px] bg-[#181A20] border border-[#2C313D] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#262A33] flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-semibold text-[#F4F5F7]">
              Cài đặt &amp; Đóng gói ứng dụng cho Windows
            </h2>
            <p className="text-[12.5px] text-[#8B92A2] mt-0.5">
              Chạy độc lập ngoài màn hình Desktop, hoạt động ngoại tuyến (Offline) không cần mạng.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#8B92A2] hover:text-white hover:bg-[#262A33] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Method 1: Instant Windows PWA Install */}
          <div className="p-4 rounded-lg bg-[#121419] border border-[#282D38] space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[13.5px] font-semibold text-[#F4F5F7] flex items-center gap-2">
                  <MonitorDown className="w-4 h-4 text-[#60A5FA]" />
                  <span>Cách 1: Cài trực tiếp lên Windows (Nhanh nhất · Chạy Offline)</span>
                </div>
                <p className="text-[12px] text-[#8B92A2] mt-1 leading-relaxed">
                  Tạo biểu tượng <strong>Lumina Album Studio</strong> ngoài Desktop &amp; Start Menu, mở cửa sổ độc lập không có thanh địa chỉ trình duyệt và chạy hoàn toàn ngoại tuyến.
                </p>
              </div>
            </div>

            {isInstalled ? (
              <div className="flex items-center gap-2 text-[12.5px] font-medium text-[#34D399] pt-1">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {isElectron
                    ? 'Ứng dụng đang chạy dưới dạng phần mềm Windows (.exe) độc lập.'
                    : 'Ứng dụng đã được cài đặt và đang chạy ở chế độ cửa sổ độc lập.'}
                </span>
              </div>
            ) : isInstallable ? (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleInstallNow}
                  className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-md transition-colors cursor-pointer"
                >
                  <MonitorDown className="w-4 h-4" />
                  <span>Cài đặt ứng dụng lên Windows ngay</span>
                </button>
              </div>
            ) : isIOS ? (
              <div className="text-[12px] text-[#C5CAD6] bg-[#181B22] p-3 rounded border border-[#262B36]">
                Trên iPhone/iPad: Nhấn nút <strong>Chia sẻ (Share)</strong> trên Safari → chọn{' '}
                <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong>.
              </div>
            ) : (
              <div className="text-[12px] text-[#C5CAD6] bg-[#181B22] p-3 rounded border border-[#262B36] space-y-1">
                <div>
                  1. Mở đường dẫn ứng dụng trên <strong>Microsoft Edge</strong> hoặc{' '}
                  <strong>Google Chrome</strong> (không ở chế độ cửa sổ nhúng).
                </div>
                <div>
                  2. Nhấn biểu tượng <strong>Cài đặt ứng dụng</strong> ở góc phải thanh địa chỉ
                  (hoặc menu <strong>⋮ → Ứng dụng → Cài đặt Lumina Album Studio</strong>).
                </div>
              </div>
            )}
          </div>

          {/* Method 2: Electron .EXE Installer & Portable */}
          <div className="p-4 rounded-lg bg-[#121419] border border-[#282D38] space-y-3">
            <div className="text-[13.5px] font-semibold text-[#F4F5F7] flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-[#C2A676]" />
              <span>Cách 2: Đóng gói file cài đặt .EXE &amp; Portable (Electron)</span>
            </div>
            <p className="text-[12px] text-[#8B92A2] leading-relaxed">
              Bộ mã nguồn đã tích hợp sẵn <strong>Electron</strong> (<code>electron/main.cjs</code>
              , <code>electron-builder.json</code> và tập lệnh tự động{' '}
              <code>build-windows.bat</code>) để bạn xuất file <code>.exe</code> cài cho nhiều máy
              tính tại studio.
            </p>

            <ol className="text-[12px] text-[#D5D9E2] space-y-1.5 list-decimal list-inside">
              <li>
                Tải mã nguồn dự án (file <code>.zip</code>) về máy Windows và giải nén.
              </li>
              <li>
                Nhấp đúp vào tệp <strong><code>build-windows.bat</code></strong> trong thư mục dự án
                (yêu cầu máy đã cài Node.js LTS).
              </li>
              <li>
                Sau 1–2 phút, thư mục <strong><code>release\</code></strong> sẽ chứa sẵn bộ cài{' '}
                <code>Lumina Album Studio-1.0.0-nsis.exe</code> và bản chạy ngay{' '}
                <code>portable.exe</code>.
              </li>
            </ol>

            <div className="pt-1 space-y-1.5">
              <div className="flex items-center justify-between text-[11.5px] text-[#8B92A2]">
                <span>Hoặc chạy thủ công trong Command Prompt / PowerShell:</span>
                <button
                  type="button"
                  onClick={handleCopyCommand}
                  className="inline-flex items-center gap-1 text-[#60A5FA] hover:text-[#93C5FD] cursor-pointer"
                >
                  {copiedCmd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCmd ? 'Đã chép' : 'Sao chép lệnh'}</span>
                </button>
              </div>
              <pre className="p-2.5 rounded bg-[#0D0E11] border border-[#242832] text-[11.5px] font-mono text-[#D8DCE6] overflow-x-auto">
                npm install &amp;&amp; npm install -D electron electron-builder &amp;&amp; npm run build:win
              </pre>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11.5px] text-[#8B92A2]">
            <WifiOff className="w-3.5 h-3.5 shrink-0 text-[#60A5FA]" />
            <span>
              Cả hai cách đều xử lý toàn bộ ảnh gốc và xuất PDF trực tiếp trên máy tính Windows của
              bạn, không tải ảnh khách hàng lên máy chủ ngoài.
            </span>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-[#262A33] bg-[#14161B] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[13px] font-medium text-[#D8DCE6] hover:text-white bg-[#222630] hover:bg-[#2B303D] rounded-md transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
