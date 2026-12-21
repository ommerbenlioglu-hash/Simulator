import { Pause, Play, Smartphone } from "lucide-react";
import type { ActivePanel } from "../types";

interface TopBarProps {
  activePanel: ActivePanel;
  isPaused: boolean;
  unreadNotifications: number;
  onSelectPanel: (panel: ActivePanel) => void;
  onTogglePhone: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
}

export function TopBar({
  activePanel,
  isPaused,
  unreadNotifications,
  onSelectPanel,
  onTogglePhone,
  onTogglePause,
  onRestart,
}: TopBarProps) {
  const navItems: Array<{ id: ActivePanel; label: string; shortLabel?: string }> = [
    { id: "game", label: "Mahalle" },
    { id: "map", label: "Harita" },
    { id: "controls", label: "Kontroller", shortLabel: "Tuşlar" },
    { id: "studio", label: "SVG Atölyesi", shortLabel: "Atölye" },
  ];

  return (
    <header className="relative z-20 flex items-center justify-between gap-2 sm:gap-6 px-3 sm:px-7 h-11 sm:h-14 bg-[#f3f1ec] border-b border-[#d9d3c7] shrink-0">
      <button
        type="button"
        onClick={() => onSelectPanel("game")}
        className="font-display text-sm sm:text-lg font-bold tracking-tight text-[#1e2421] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#0f6e6e] transition-colors"
      >
        Mahalle 3D
      </button>

      <nav className="flex items-center gap-2.5 sm:gap-6">
        {navItems.map((item) => {
          const isActive = activePanel === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPanel(item.id)}
              className={`relative py-1 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isActive ? "text-[#0f6e6e]" : "text-[#5a635d] hover:text-[#1e2421]"
              }`}
            >
              <span className="hidden sm:inline">{item.label}</span>
              <span className="sm:hidden">{item.shortLabel ?? item.label}</span>
              {isActive && (
                <span className="absolute left-0 right-0 -bottom-[11px] sm:-bottom-[17px] h-[2px] bg-[#0f6e6e]" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={isPaused ? "Oyunu devam ettir" : "Oyunu durdur"}
          className={`inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold text-white rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
            isPaused
              ? "bg-[#16a34a] hover:bg-[#15803d]"
              : "bg-[#b45309] hover:bg-[#92400e]"
          }`}
        >
          {isPaused ? (
            <>
              <Play className="w-3.5 h-3.5 fill-white" />
              <span className="hidden sm:inline">Play</span>
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Durdur</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onTogglePhone}
          aria-label="Telefonu aç"
          className="relative inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold text-white bg-[#1e2a24] hover:bg-[#2c3d35] rounded-lg whitespace-nowrap cursor-pointer transition-colors"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#f2c94c]" />
          <span className="hidden sm:inline">Telefon</span>
          {unreadNotifications > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#b8292f] text-white text-[9px] flex items-center justify-center font-bold">
              {unreadNotifications}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-white bg-[#0f6e6e] hover:bg-[#0b5555] rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          Başa Dön
        </button>
      </div>
    </header>
  );
}
