import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Palette,
  RotateCcw,
  Wand2,
  X,
} from "lucide-react";
import { DEFAULT_CHARACTER_SVG } from "../svg/defaultCharacterSvg";
import {
  derivePaletteFromSvg,
  downloadSvgFile,
  extractSvgLayers,
  extractSvgTexts,
  moveSvgLayer,
  recolorSvgLayer,
  sanitizeSvg,
  toggleSvgLayerVisibility,
  updateSvgText,
} from "../svg/svgLayerUtils";
import type { CharacterPalette } from "../types";

type SvgStyleOption = "character" | "emblem" | "prop";

interface LayeredSvgStudioProps {
  currentPalette: CharacterPalette;
  onApplyPalette: (palette: CharacterPalette) => void;
  onClose: () => void;
}

const SWATCH_COLORS = ["#0f6e6e", "#c87a19", "#5a3a28", "#7d4f32", "#2f4858", "#8f3d3e", "#4d6b47", "#1e2421"];

const PRESET_PROMPTS = [
  "Gezgin karakter rozeti, turkuaz tunik, kehribar atkı ve deri omuz çantası",
  "Akdeniz avlusu taş çeşme ve zeytin dalları arması",
  "Sıcak camlı bakır bahçe feneri oyun simgesi",
];

export function LayeredSvgStudio({
  currentPalette,
  onApplyPalette,
  onClose,
}: LayeredSvgStudioProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>(() => sanitizeSvg(DEFAULT_CHARACTER_SVG));
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>(PRESET_PROMPTS[0]);
  const [style, setStyle] = useState<SvgStyleOption>("character");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appliedNote, setAppliedNote] = useState<string | null>(null);

  const sanitizedDisplaySvg = useMemo(() => sanitizeSvg(svgMarkup), [svgMarkup]);
  const layers = useMemo(() => extractSvgLayers(sanitizedDisplaySvg), [sanitizedDisplaySvg]);
  const texts = useMemo(() => extractSvgTexts(sanitizedDisplaySvg), [sanitizedDisplaySvg]);

  const handleGenerate = async () => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      setErrorMsg("Lütfen üretilecek katmanlı SVG için kısa bir açıklama yazın.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setAppliedNote(null);

    try {
      const response = await fetch("/api/svg/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed, style }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        svg?: string;
        previewUrl?: string | null;
        error?: string;
      };

      if (!response.ok || !data.svg) {
        setErrorMsg(data.error || "Katmanlı SVG üretilemedi. Lütfen tekrar deneyin.");
        return;
      }

      setSvgMarkup(sanitizeSvg(data.svg));
      setPreviewUrl(data.previewUrl ?? null);
    } catch {
      setErrorMsg("Sunucuya bağlanılamadı. Lütfen birkaç saniye sonra tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  const handleApplyToCharacter = () => {
    const nextPalette = derivePaletteFromSvg(sanitizedDisplaySvg, currentPalette);
    onApplyPalette(nextPalette);
    setAppliedNote("Renk paleti 3D karaktere uygulandı.");
  };

  const handleResetDefault = () => {
    setSvgMarkup(sanitizeSvg(DEFAULT_CHARACTER_SVG));
    setPreviewUrl(null);
    setErrorMsg(null);
    setAppliedNote(null);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1e2421]/50 p-3 sm:p-5">
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-[#f9f7f3] border border-[#d9d3c7] rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-[#e4dfd5] shrink-0">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1e2421]">Katmanlı SVG Atölyesi</h2>
            <p className="text-xs text-[#5a635d]">
              Katmanları açıp kapatın, sıralayın, metinleri düzenleyin ve renkleri 3D karaktere aktarın.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 rounded-lg text-[#5a635d] hover:text-[#1e2421] hover:bg-[#f3f1ec] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid lg:grid-cols-[1.05fr_1fr] gap-6">
          {/* Left Column: Generation & Preview */}
          <div className="space-y-4">
            <div className="bg-white border border-[#e4dfd5] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1e2421]">Yeni Katmanlı SVG Üret</span>
                <div className="flex items-center gap-1 p-1 bg-[#f3f1ec] rounded-lg">
                  {(
                    [
                      { id: "character", label: "Karakter" },
                      { id: "emblem", label: "Arma" },
                      { id: "prop", label: "Nesne" },
                    ] as Array<{ id: SvgStyleOption; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setStyle(opt.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                        style === opt.id
                          ? "bg-white text-[#1e2421] shadow-sm"
                          : "text-[#5a635d] hover:text-[#1e2421]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={2}
                placeholder="Örn: Turkuaz pelerinli genç gezgin, omuz çantası, temiz çizim..."
                className="w-full px-3 py-2 text-sm bg-[#faf8f4] border border-[#d9d3c7] rounded-lg text-[#1e2421] focus:outline-none focus:border-[#0f6e6e] resize-none"
              />

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5a635d]">
                {PRESET_PROMPTS.map((preset, idx) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPrompt(preset)}
                    className="underline decoration-[#c9c1b2] hover:text-[#0f6e6e] cursor-pointer"
                  >
                    Örnek {idx + 1}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0f6e6e] hover:bg-[#0b5555] disabled:opacity-60 rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                  {loading ? "Üretiliyor..." : "SVG Üret"}
                </button>
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1e2421] bg-[#f3f1ec] hover:bg-[#e7e2d8] rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Varsayılan
                </button>
              </div>

              {errorMsg && (
                <div className="p-3 text-xs text-[#8f2d2d] bg-[#fdf1f1] border border-[#e8c6c6] rounded-lg">
                  {errorMsg}
                </div>
              )}
            </div>

            {/* Live Sanitized SVG Stage */}
            <div className="bg-white border border-[#e4dfd5] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1e2421]">Canlı Vektör Önizleme</span>
                <span className="text-xs text-[#5a635d] font-mono-tabular">
                  {layers.length} katman · {texts.length} metin
                </span>
              </div>

              <div className="svg-stage aspect-square max-h-[300px] mx-auto w-full flex items-center justify-center rounded-lg border border-[#ebe6dc] bg-[#f6f3ec] p-4">
                <div
                  className="w-full h-full flex items-center justify-center"
                  dangerouslySetInnerHTML={{ __html: sanitizedDisplaySvg }}
                />
              </div>

              {previewUrl && (
                <div className="flex items-center gap-3 pt-2 border-t border-[#eeeae2]">
                  <img
                    src={previewUrl}
                    alt="Model PNG önizlemesi"
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 object-contain rounded-md border border-[#d9d3c7] bg-[#f6f3ec]"
                  />
                  <span className="text-xs text-[#5a635d]">
                    Referans PNG önizlemesi alındı. Sağdaki panelden katmanları canlı düzenleyebilirsiniz.
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#eeeae2]">
                <button
                  type="button"
                  onClick={handleApplyToCharacter}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#c87a19] hover:bg-[#a66310] rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Palette className="w-3.5 h-3.5" />
                  3D Karaktere Uygula
                </button>
                <button
                  type="button"
                  onClick={() => downloadSvgFile(sanitizedDisplaySvg)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1e2421] bg-[#f3f1ec] hover:bg-[#e7e2d8] rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  .svg İndir
                </button>
                {appliedNote && (
                  <span className="text-xs font-medium text-[#0f6e6e]">{appliedNote}</span>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Layers & Editable Text Controls */}
          <div className="space-y-4">
            {/* Layer List */}
            <div className="bg-white border border-[#e4dfd5] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#1e2421]">Katmanlar</h3>
                <span className="text-xs text-[#5a635d]">Üstteki katman önde çizilir</span>
              </div>

              {layers.length === 0 ? (
                <p className="text-xs text-[#5a635d] py-4">
                  Bu SVG içinde düzenlenebilir &lt;g&gt; katmanı bulunamadı.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {[...layers].reverse().map((layer) => {
                    const isTop = layer.index === layers.length - 1;
                    const isBottom = layer.index === 0;
                    return (
                      <div
                        key={`${layer.id}-${layer.index}`}
                        className="p-3 rounded-lg border border-[#e6e1d7] bg-[#faf8f4] space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              onClick={() => setSvgMarkup((prev) => toggleSvgLayerVisibility(prev, layer.index))}
                              title={layer.visible ? "Gizle" : "Göster"}
                              className="p-1.5 rounded-md text-[#1e2421] hover:bg-[#e9e4da] cursor-pointer transition-colors shrink-0"
                            >
                              {layer.visible ? (
                                <Eye className="w-4 h-4 text-[#0f6e6e]" />
                              ) : (
                                <EyeOff className="w-4 h-4 text-[#8c938e]" />
                              )}
                            </button>
                            <span
                              className={`text-xs font-semibold truncate ${
                                layer.visible ? "text-[#1e2421]" : "text-[#8c938e] line-through"
                              }`}
                            >
                              {layer.label}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={isTop}
                              onClick={() => setSvgMarkup((prev) => moveSvgLayer(prev, layer.index, "up"))}
                              title="Yukarı taşı"
                              className="p-1 rounded hover:bg-[#e9e4da] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isBottom}
                              onClick={() => setSvgMarkup((prev) => moveSvgLayer(prev, layer.index, "down"))}
                              title="Aşağı taşı"
                              className="p-1 rounded hover:bg-[#e9e4da] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 text-xs text-[#5a635d]">
                            <span>Dolgu</span>
                            <input
                              type="color"
                              value={layer.fill}
                              onChange={(e) =>
                                setSvgMarkup((prev) => recolorSvgLayer(prev, layer.index, "fill", e.target.value))
                              }
                              className="w-6 h-6 rounded border border-[#d2cbbe] cursor-pointer bg-transparent"
                            />
                          </label>

                          <div className="flex items-center gap-1">
                            {SWATCH_COLORS.slice(0, 6).map((hex) => (
                              <button
                                key={hex}
                                type="button"
                                aria-label={`Rengi ${hex} yap`}
                                onClick={() => setSvgMarkup((prev) => recolorSvgLayer(prev, layer.index, "fill", hex))}
                                className="w-4 h-4 rounded-sm border border-black/15 cursor-pointer"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Editable Text Nodes */}
            <div className="bg-white border border-[#e4dfd5] rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#1e2421]">Düzenlenebilir Metinler</h3>
              {texts.length === 0 ? (
                <p className="text-xs text-[#5a635d]">Bu SVG içinde metin öğesi bulunmuyor.</p>
              ) : (
                <div className="space-y-2.5">
                  {texts.map((t) => (
                    <div key={t.index} className="space-y-1">
                      <label className="text-xs text-[#5a635d]">Metin {t.index + 1}</label>
                      <input
                        type="text"
                        value={t.text}
                        onChange={(e) =>
                          setSvgMarkup((prev) => updateSvgText(prev, t.index, e.target.value))
                        }
                        className="w-full px-3 py-2 text-sm bg-[#faf8f4] border border-[#d9d3c7] rounded-lg text-[#1e2421] focus:outline-none focus:border-[#0f6e6e]"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
