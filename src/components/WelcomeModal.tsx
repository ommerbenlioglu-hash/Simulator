import { Car, Pizza, Play, Truck } from "lucide-react";

interface WelcomeModalProps {
  onStart: () => void;
}

export function WelcomeModal({ onStart }: WelcomeModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101613]/72 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#faf8f4] border-2 border-[#d4cbb9] shadow-2xl overflow-hidden">
        <div className="bg-[#16241d] px-6 py-5 text-white text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#1ea84f]/20 border border-[#22c55e]/50 mb-2.5">
            <Car className="w-6 h-6 text-[#4ade80]" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
            Mahalle 3D
          </h1>
        </div>

        <div className="px-6 py-5 space-y-4 text-center">
          <p className="text-sm sm:text-base font-semibold leading-relaxed text-[#1e2421]">
            Merhaba! Oyuna geldin kendi kariyerini kur işini yap BMW ve Mercedese Sahip ol ! Ayrica Kurye olabilirsin Pizzacı olabilirsin bu tamamen sana bağlı
          </p>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="flex flex-col items-center gap-1 rounded-xl bg-[#eef3ef] border border-[#d1ddd4] px-2 py-2.5">
              <Car className="w-4 h-4 text-[#0f6e6e]" />
              <span className="text-[11px] font-bold text-[#1e2421]">BMW & Mercedes</span>
            </div>
            <div className="flex flex-col items-center gap-1 rounded-xl bg-[#f5efe8] border border-[#e3d6c5] px-2 py-2.5">
              <Pizza className="w-4 h-4 text-[#b8292f]" />
              <span className="text-[11px] font-bold text-[#1e2421]">Pizzacı Ol</span>
            </div>
            <div className="flex flex-col items-center gap-1 rounded-xl bg-[#f5f1e6] border border-[#e1d9c5] px-2 py-2.5">
              <Truck className="w-4 h-4 text-[#c87a19]" />
              <span className="text-[11px] font-bold text-[#1e2421]">Kurye Ol</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] active:scale-[0.99] text-white font-display text-base sm:text-lg font-extrabold shadow-lg shadow-[#16a34a]/25 cursor-pointer transition-all"
          >
            <Play className="w-5 h-5 fill-white" />
            Oyuna Başla
          </button>
        </div>
      </div>
    </div>
  );
}
