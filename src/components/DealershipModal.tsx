import { Car, Check, KeyRound, X } from "lucide-react";
import { DEALERSHIP_CARS, type DealershipCarSpec, type ShowroomCarId } from "../types";

interface DealershipModalProps {
  budgetTl: number;
  ownedCars: ShowroomCarId[];
  activeCarId: ShowroomCarId | null;
  onBuyCar: (car: DealershipCarSpec) => void;
  onSelectActiveCar: (carId: ShowroomCarId) => void;
  onClose: () => void;
}

export function DealershipModal({
  budgetTl,
  ownedCars,
  activeCarId,
  onBuyCar,
  onSelectActiveCar,
  onClose,
}: DealershipModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#101613]/60 p-3 sm:p-5">
      <div className="w-full max-w-2xl bg-[#faf8f4] border border-[#d6cfc2] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 bg-[#0f172a] text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <Car className="w-6 h-6 text-[#facc15]" />
            <div>
              <h2 className="font-display text-lg font-extrabold leading-tight">
                OTO GALERİ · Kasa &amp; Fiyatlar
              </h2>
              <p className="text-xs text-[#cbd5e1]">
                Bütçen: <span className="text-[#4ade80] font-bold">{budgetTl} TL</span> · Satın aldığın araca G tuşuyla bin!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 rounded-lg text-[#cbd5e1] hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-2.5">
          {DEALERSHIP_CARS.map((car) => {
            const isOwned = ownedCars.includes(car.id);
            const isSelected = activeCarId === car.id;
            const canAfford = budgetTl >= car.priceTl;

            return (
              <div
                key={car.id}
                className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                  isSelected
                    ? "bg-[#ecfdf5] border-[#16a34a]"
                    : "bg-white border-[#e0d9cc]"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-11 h-11 rounded-xl border-2 border-black/15 shrink-0 flex items-center justify-center shadow-inner"
                    style={{ backgroundColor: car.colorHex }}
                  >
                    <Car className="w-5 h-5 text-white drop-shadow" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display text-sm sm:text-base font-bold text-[#1e2421]">
                        {car.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#f1f5f9] text-[#334155] text-[10px] font-bold font-mono-tabular">
                        Max {car.topSpeedKmh} km/s
                      </span>
                    </div>
                    <p className="text-xs text-[#5a635d] truncate">{car.tagline}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-auto">
                  {isOwned ? (
                    <button
                      type="button"
                      onClick={() => onSelectActiveCar(car.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-[#16a34a] text-white"
                          : "bg-[#1e293b] hover:bg-[#0f172a] text-white"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Dışarıda Hazır
                        </>
                      ) : (
                        <>
                          <KeyRound className="w-3.5 h-3.5 text-[#facc15]" /> Kapıya Çıkar
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyCar(car)}
                      className={`px-4 py-2 rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors ${
                        canAfford
                          ? "bg-[#16a34a] hover:bg-[#15803d] text-white cursor-pointer"
                          : "bg-[#e5e0d6] text-[#8a908c] cursor-not-allowed"
                      }`}
                    >
                      {car.priceTl} TL · Satın Al
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-5 py-3 bg-[#f2eee7] border-t border-[#e0d9cc] flex items-center justify-between text-xs text-[#5a635d]">
          <span>Aracı satın alınca galeri önünde belirir; yaklaşıp G ile binebilirsin.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold text-[#1e2421] bg-white border border-[#cfc8ba] rounded-lg hover:bg-[#f6f3ec] cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
