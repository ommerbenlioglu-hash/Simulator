import { useRef, useState } from "react";
import type { JoystickVector } from "../types";

interface CircularJoystickProps {
  onChange: (vec: JoystickVector) => void;
  size?: number;
}

export function CircularJoystick({ onChange, size = 104 }: CircularJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const maxRadius = size * 0.34;

  const updateFromClientPos = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const ox = dist > 0.5 ? Math.cos(angle) * clamped : 0;
    const oy = dist > 0.5 ? Math.sin(angle) * clamped : 0;

    setKnobOffset({ x: ox, y: oy });

    const mag = Math.min(1, dist / maxRadius);
    onChange({
      x: dist > 1 ? dx / dist * mag : 0,
      y: dist > 1 ? dy / dist * mag : 0,
      magnitude: dist > 1 ? mag : 0,
    });
  };

  const reset = () => {
    pointerIdRef.current = null;
    setActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onChange({ x: 0, y: 0, magnitude: 0 });
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Yuvarlak yön kontrolü"
      onPointerDown={(e) => {
        e.preventDefault();
        pointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        setActive(true);
        updateFromClientPos(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        updateFromClientPos(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current === e.pointerId) reset();
      }}
      onPointerCancel={(e) => {
        if (pointerIdRef.current === e.pointerId) reset();
      }}
      style={{ width: size, height: size }}
      className="relative rounded-full bg-[#e9e4da]/95 border-2 border-[#cfc6b6] shadow-inner touch-none cursor-grab active:cursor-grabbing shrink-0 flex items-center justify-center"
    >
      {/* Subtle circular direction compass ring */}
      <span className="absolute inset-2.5 rounded-full border border-dashed border-[#bbb2a2] pointer-events-none" />
      <span className="absolute top-1.5 text-[9px] leading-none text-[#6e746e] pointer-events-none">▲</span>
      <span className="absolute bottom-1.5 text-[9px] leading-none text-[#6e746e] pointer-events-none">▼</span>
      <span className="absolute left-2 text-[9px] leading-none text-[#6e746e] pointer-events-none">◀</span>
      <span className="absolute right-2 text-[9px] leading-none text-[#6e746e] pointer-events-none">▶</span>

      {/* Movable 360° Thumb Knob */}
      <div
        style={{
          transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
        }}
        className={`w-11 h-11 rounded-full border-2 shadow-md pointer-events-none transition-colors ${
          active
            ? "bg-[#0f6e6e] border-[#0a4d4d]"
            : "bg-[#ffffff] border-[#0f6e6e]/60"
        }`}
      />
    </div>
  );
}
