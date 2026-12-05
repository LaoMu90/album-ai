import React from 'react';
import { Printer } from 'lucide-react';

interface TopBarProps {
  onOpenSizeModal: () => void;
  onOpenAutoBuild: () => void;
  onOpenFlipbook: () => void;
  onSaveProjectFile: () => void;
  onOpenWindowsModal: () => void;
  onOpenExportModal: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  onOpenSizeModal,
  onOpenAutoBuild,
  onOpenFlipbook,
  onSaveProjectFile,
  onOpenWindowsModal,
  onOpenExportModal,
}) => {
  return (
    <header className="h-13 shrink-0 bg-[#15171C] border-b border-[#262A33] px-5 flex items-center justify-between gap-8 select-none">
      {/* Zone 1: Single-element Brand Wordmark */}
      <span className="text-[16px] font-bold tracking-tight text-[#F4F5F7] whitespace-nowrap shrink-0">
        Lumina Album
      </span>

      {/* Zone 2: 5 concise single-line navigation links */}
      <nav className="flex items-center gap-6 text-[13px] font-medium text-[#A3A9B6]">
        <button
          type="button"
          onClick={onOpenSizeModal}
          className="hover:text-[#F4F5F7] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
        >
          Khổ in &amp; DPI
        </button>
        <button
          type="button"
          onClick={onOpenAutoBuild}
          className="hover:text-[#F4F5F7] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
        >
          Auto Design
        </button>
        <button
          type="button"
          onClick={onOpenFlipbook}
          className="hover:text-[#F4F5F7] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
        >
          Xem lật trang
        </button>
        <button
          type="button"
          onClick={onSaveProjectFile}
          className="hover:text-[#F4F5F7] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
        >
          Lưu dự án
        </button>
        <button
          type="button"
          onClick={onOpenWindowsModal}
          className="hover:text-[#F4F5F7] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
        >
          Cài Windows
        </button>
      </nav>

      {/* Zone 3: Single Primary Action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenExportModal}
          className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
        >
          <Printer className="w-3.5 h-3.5 shrink-0" />
          <span>Xuất PDF In ấn</span>
        </button>
      </div>
    </header>
  );
};
