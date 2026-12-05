import React, { useMemo, useState } from 'react';
import { X, FileDown, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { AlbumPhoto, AlbumProject, AlbumSpread, ExportOptions } from '../types/album';
import { getTemplateById } from '../data/presets';
import { evaluateSlotDpi, formatLength, getSpreadMetrics } from '../utils/printMetrics';
import { exportAlbumToPdf, exportSpreadToImage } from '../utils/pdfExporter';

interface ExportModalProps {
  project: AlbumProject;
  activeSpread: AlbumSpread;
  photos: AlbumPhoto[];
  onClose: () => void;
  onExportComplete: (message: string) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  project,
  activeSpread,
  photos,
  onClose,
  onExportComplete,
}) => {
  const [format, setFormat] = useState<ExportOptions['format']>('pdf-spread');
  const [targetDpi, setTargetDpi] = useState<ExportOptions['targetDpi']>(300);
  const [includeBleed, setIncludeBleed] = useState(true);
  const [includeCropMarks, setIncludeCropMarks] = useState(true);
  const [includeSpineMarks, setIncludeSpineMarks] = useState(true);
  const [jpegQuality, setJpegQuality] = useState(0.95);
  const [fileName, setFileName] = useState(project.name);

  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 1, label: '' });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveDpi = format === 'pdf-client-demo' ? 150 : targetDpi;
  const metrics = getSpreadMetrics({ ...project.sizeSpec, dpi: effectiveDpi });

  const preflight = useMemo(() => {
    const photoMap = new Map(photos.map((p) => [p.id, p]));
    let totalPlacedPhotos = 0;
    let emptySlots = 0;
    let lowDpiCount = 0;

    for (const sp of project.spreads) {
      const tpl = getTemplateById(sp.templateId, project.customTemplates);
      for (const sDef of tpl.slots) {
        const inst = sp.slots[sDef.id];
        const photo = inst?.photoId ? photoMap.get(inst.photoId) : undefined;
        if (!photo || !inst) {
          emptySlots++;
        } else {
          totalPlacedPhotos++;
          const evalRes = evaluateSlotDpi(photo, sDef, inst, sp, project.sizeSpec);
          if (evalRes.level === 'low') lowDpiCount++;
        }
      }
    }

    return { totalPlacedPhotos, emptySlots, lowDpiCount };
  }, [project, photos]);

  const handleStartExport = async () => {
    setErrorMsg(null);
    setIsExporting(true);

    const opts: ExportOptions = {
      format,
      targetDpi,
      includeBleed,
      includeCropMarks,
      includeSpineMarks,
      jpegQuality,
      fileName,
    };

    try {
      if (format === 'pdf-spread' || format === 'pdf-single' || format === 'pdf-client-demo') {
        await exportAlbumToPdf(project, photos, opts, (current, total, label) => {
          setProgress({ current, total, label });
        });
        onExportComplete(
          format === 'pdf-client-demo'
            ? 'Đã xuất file PDF bản Demo gửi khách hàng duyệt!'
            : `Đã xuất thành công file PDF in ấn (${targetDpi} DPI).`
        );
      } else {
        setProgress({
          current: 1,
          total: 1,
          label: `Đang kết xuất ảnh ${activeSpread.title} (${targetDpi} DPI)...`,
        });
        await exportSpreadToImage(
          activeSpread,
          photos,
          project.sizeSpec,
          opts,
          project.customTemplates
        );
        onExportComplete(`Đã xuất ảnh độ phân giải cao cho ${activeSpread.title}.`);
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Có lỗi khi tạo file xuất. Vui lòng thử lại với độ phân giải thấp hơn.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-6"
      onClick={() => !isExporting && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[660px] bg-[#181A20] border border-[#2C313D] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-6 py-4 border-b border-[#262A33] flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-semibold text-[#F4F5F7]">
              Xuất file In Ấn Lab &amp; Bản Demo Duyệt Khách
            </h2>
            <p className="text-[12.5px] text-[#8B92A2] mt-0.5">
              Chuẩn hóa kích thước vật lý, vùng tràn lề, dấu cắt góc và PDF gọn nhẹ gửi khách duyệt.
            </p>
          </div>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="p-1.5 rounded-md text-[#8B92A2] hover:text-white hover:bg-[#262A33] disabled:opacity-40 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <div>
            <label className="text-[12px] font-semibold text-[#C5CAD6] block mb-1.5">
              Tên file xuất
            </label>
            <input
              type="text"
              value={fileName}
              disabled={isExporting}
              onChange={(e) => setFileName(e.target.value)}
              className="w-full px-3 py-2 text-[13px] bg-[#111215] border border-[#2E3340] focus:border-[#2563EB] rounded-md text-white outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[12px] font-semibold text-[#C5CAD6] block">
              Chế độ xuất file
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  {
                    id: 'pdf-spread',
                    title: 'PDF In Lab — Trang đôi mở phẳng',
                    desc: `${project.spreads.length} tờ đôi · Chuẩn in Lab & Album bồi cứng`,
                  },
                  {
                    id: 'pdf-single',
                    title: 'PDF In Indigo — Tách trang đơn',
                    desc: `${project.spreads.length * 2} trang rời · Chuẩn máy in HP Indigo / Offset`,
                  },
                  {
                    id: 'pdf-client-demo',
                    title: 'PDF Bản Demo gửi khách duyệt',
                    desc: 'Dung lượng nhẹ, sắc nét, không dính dấu cắt xén',
                  },
                  {
                    id: 'jpg-current',
                    title: 'Ảnh JPG 300 DPI (Tờ đang mở)',
                    desc: `Xuất trực tiếp ${activeSpread.title} gửi máy rọi ảnh`,
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isExporting}
                  onClick={() => setFormat(opt.id)}
                  className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                    format === opt.id
                      ? 'bg-[#1D2536] border-[#2563EB]'
                      : 'bg-[#13151A] border-[#262A33] hover:border-[#3D4454]'
                  }`}
                >
                  <div className="text-[12.5px] font-semibold text-[#F4F5F7]">{opt.title}</div>
                  <div className="text-[11px] text-[#8B92A2] mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {format !== 'pdf-client-demo' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold text-[#C5CAD6] block">
                    Độ phân giải xuất file
                  </label>
                  <select
                    value={targetDpi}
                    disabled={isExporting}
                    onChange={(e) =>
                      setTargetDpi(Number(e.target.value) as ExportOptions['targetDpi'])
                    }
                    className="w-full px-3 py-2 text-[12.5px] font-mono bg-[#111215] border border-[#2E3340] rounded-md text-white outline-none cursor-pointer"
                  >
                    <option value={150}>150 DPI — Duyệt nhanh</option>
                    <option value={250}>250 DPI — In Photobook tiêu chuẩn</option>
                    <option value={300}>300 DPI — Chuẩn nhà in chuyên nghiệp</option>
                    <option value={350}>350 DPI — In Mỹ thuật siêu nét</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[12px]">
                    <span className="font-semibold text-[#C5CAD6]">Chất lượng màu ảnh</span>
                    <span className="font-mono tabular-nums text-[#60A5FA]">
                      {Math.round(jpegQuality * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.85}
                    max={0.99}
                    step={0.01}
                    disabled={isExporting || format === 'png-current'}
                    value={jpegQuality}
                    onChange={(e) => setJpegQuality(parseFloat(e.target.value))}
                    className="w-full studio-slider mt-2"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#13151A] border border-[#262A33] space-y-2.5">
                <div className="text-[12px] font-semibold text-[#C5CAD6]">
                  Ký hiệu kỹ thuật cho xưởng in (Prepress Marks)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className="flex items-center gap-2 text-[12px] text-[#D8DCE6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeBleed}
                      disabled={isExporting}
                      onChange={(e) => setIncludeBleed(e.target.checked)}
                      className="w-4 h-4 accent-[#2563EB] cursor-pointer"
                    />
                    <span>Tràn lề +{project.sizeSpec.bleedMm}mm</span>
                  </label>
                  <label className="flex items-center gap-2 text-[12px] text-[#D8DCE6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeCropMarks}
                      disabled={isExporting || format === 'pdf-single'}
                      onChange={(e) => setIncludeCropMarks(e.target.checked)}
                      className="w-4 h-4 accent-[#2563EB] cursor-pointer"
                    />
                    <span>Dấu cắt góc (Crop)</span>
                  </label>
                  <label className="flex items-center gap-2 text-[12px] text-[#D8DCE6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeSpineMarks}
                      disabled={isExporting || format === 'pdf-single'}
                      onChange={(e) => setIncludeSpineMarks(e.target.checked)}
                      className="w-4 h-4 accent-[#2563EB] cursor-pointer"
                    />
                    <span>Dấu gập gáy giữa</span>
                  </label>
                </div>
              </div>
            </>
          )}

          <div className="p-3.5 rounded-lg bg-[#111215] border border-[#262A33] space-y-2">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-[#8B92A2]">Khổ xuất thực tế:</span>
              <span className="font-mono tabular-nums text-[#F4F5F7]">
                {formatLength(metrics.spreadWidthMm, project.sizeSpec.unit)} ×{' '}
                {formatLength(metrics.spreadHeightMm, project.sizeSpec.unit)} ({metrics.trimPixelWidth}×
                {metrics.trimPixelHeight} px)
              </span>
            </div>
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-[#8B92A2]">Kiểm tra tiền in (Pre-flight):</span>
              {preflight.lowDpiCount === 0 && preflight.emptySlots === 0 ? (
                <span className="inline-flex items-center gap-1 text-[#34D399] font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Sẵn sàng in ({preflight.totalPlacedPhotos} ảnh)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[#FBBF24] font-medium tabular-nums">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {preflight.emptySlots > 0 && `${preflight.emptySlots} khung trống`}
                  {preflight.emptySlots > 0 && preflight.lowDpiCount > 0 && ' · '}
                  {preflight.lowDpiCount > 0 && `${preflight.lowDpiCount} ảnh dưới 150 DPI`}
                </span>
              )}
            </div>
          </div>

          {isExporting && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#E5E8EE] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#60A5FA]" />
                  {progress.label || 'Đang xử lý...'}
                </span>
                <span className="font-mono tabular-nums text-[#60A5FA]">
                  {Math.round((progress.current / Math.max(1, progress.total)) * 100)}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#232732] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2563EB] transition-all duration-200"
                  style={{
                    width: `${Math.round((progress.current / Math.max(1, progress.total)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-md bg-red-950/60 border border-red-700/60 text-[12px] text-red-200">
              {errorMsg}
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-[#262A33] bg-[#14161B] flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="px-4 py-2 text-[13px] font-medium text-[#A3A9B6] hover:text-white disabled:opacity-40 rounded-md cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleStartExport}
            className="inline-flex items-center gap-2 px-5 py-2 text-[13px] font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xuất file...</span>
              </>
            ) : (
              <>
                <FileDown className="w-4 h-4" />
                <span>Xuất file ngay</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
