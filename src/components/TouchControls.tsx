import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Flame, Wind } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { TouchControlMode } from '../game/types';

interface TouchControlsProps {
  mode: TouchControlMode;
  boostRatio: number;
  isDrifting: boolean;
  onDrive: (steer: number, throttle: number) => void;
  onDrift: (held: boolean) => void;
  onBoost: (held: boolean) => void;
}

export function TouchControls({
  mode,
  boostRatio,
  isDrifting,
  onDrive,
  onDrift,
  onBoost,
}: TouchControlsProps) {
  const cbRef = useRef({ onDrive, onDrift, onBoost });
  cbRef.current = { onDrive, onDrift, onBoost };

  // Shared action button state
  const [driftHeld, setDriftHeld] = useState(false);
  const [boostHeld, setBoostHeld] = useState(false);

  // Joystick state
  const padRef = useRef<HTMLDivElement | null>(null);
  const stickPointerRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 42;

  // Buttons mode held state
  const heldRef = useRef({ left: false, right: false, gas: false, rev: false });
  const [btnUi, setBtnUi] = useState({ left: false, right: false, gas: false, rev: false });

  // Steering wheel state
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const wheelPointerRef = useRef<number | null>(null);
  const wheelLastAngleRef = useRef(0);
  const wheelAngleRef = useRef(0);
  const [wheelAngle, setWheelAngle] = useState(0);
  const wheelSteerRef = useRef(0);

  // Reset all touch inputs on unmount OR control mode switch
  useEffect(() => {
    heldRef.current = { left: false, right: false, gas: false, rev: false };
    setBtnUi({ left: false, right: false, gas: false, rev: false });
    setKnob({ x: 0, y: 0 });
    wheelAngleRef.current = 0;
    wheelSteerRef.current = 0;
    setWheelAngle(0);
    setDriftHeld(false);
    setBoostHeld(false);
    cbRef.current.onDrive(0, 0);
    cbRef.current.onDrift(false);
    cbRef.current.onBoost(false);
  }, [mode]);

  useEffect(() => {
    return () => {
      cbRef.current.onDrive(0, 0);
      cbRef.current.onDrift(false);
      cbRef.current.onBoost(false);
    };
  }, []);

  const syncButtonsDrive = () => {
    const h = heldRef.current;
    const steer = mode === 'steering' ? wheelSteerRef.current : (h.left ? 1 : 0) - (h.right ? 1 : 0);
    const throttle = (h.gas ? 1 : 0) - (h.rev ? 1 : 0);
    cbRef.current.onDrive(steer, throttle);
  };

  // Joystick helpers
  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    cbRef.current.onDrive(-dx / maxRadius, -dy / maxRadius);
  };

  const resetStick = () => {
    stickPointerRef.current = null;
    setKnob({ x: 0, y: 0 });
    cbRef.current.onDrive(0, 0);
  };

  // Steering wheel helpers (tracks continuous angle delta clamped to ±135°)
  const getWheelAngleDeg = (clientX: number, clientY: number) => {
    const el = wheelRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const handleWheelMove = (clientX: number, clientY: number) => {
    const curr = getWheelAngleDeg(clientX, clientY);
    let delta = curr - wheelLastAngleRef.current;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    wheelLastAngleRef.current = curr;

    const clamped = Math.max(-135, Math.min(135, wheelAngleRef.current + delta));
    wheelAngleRef.current = clamped;
    setWheelAngle(clamped);
    // Turning left (CCW, negative deg) => positive steer in engine
    wheelSteerRef.current = -clamped / 110;
    syncButtonsDrive();
  };

  const resetWheel = () => {
    wheelPointerRef.current = null;
    wheelAngleRef.current = 0;
    wheelSteerRef.current = 0;
    setWheelAngle(0);
    syncButtonsDrive();
  };

  const setBtn = (key: 'left' | 'right' | 'gas' | 'rev', down: boolean) => {
    heldRef.current[key] = down;
    setBtnUi({ ...heldRef.current });
    syncButtonsDrive();
  };

  const driftButton = (sizeClass = 'h-16 w-16 sm:h-18 sm:w-18') => (
    <button
      type="button"
      className={`flex ${sizeClass} touch-none flex-col items-center justify-center rounded-2xl border-2 text-xs font-bold shadow-xl transition-transform active:scale-95`}
      style={{
        backgroundColor: driftHeld || isDrifting ? 'rgba(240, 166, 58, 0.92)' : 'rgba(18, 30, 40, 0.68)',
        borderColor: driftHeld || isDrifting ? '#fff3d6' : 'rgba(255, 255, 255, 0.28)',
        color: driftHeld || isDrifting ? '#17232e' : '#f6f2e9',
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDriftHeld(true);
        cbRef.current.onDrift(true);
      }}
      onPointerUp={() => {
        setDriftHeld(false);
        cbRef.current.onDrift(false);
      }}
      onPointerCancel={() => {
        setDriftHeld(false);
        cbRef.current.onDrift(false);
      }}
    >
      <Wind className="h-5 w-5" />
      <span className="mt-0.5 text-[11px]">Drift</span>
    </button>
  );

  const turboButton = (sizeClass = 'h-18 w-18 sm:h-20 sm:w-20') => (
    <button
      type="button"
      className={`relative flex ${sizeClass} touch-none flex-col items-center justify-center overflow-hidden rounded-2xl border-2 text-xs font-bold shadow-xl transition-transform active:scale-95`}
      style={{
        backgroundColor: 'rgba(18, 30, 40, 0.68)',
        borderColor: boostHeld ? '#a9d6e5' : 'rgba(255, 255, 255, 0.28)',
        color: boostHeld ? '#142430' : '#f6f2e9',
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setBoostHeld(true);
        cbRef.current.onBoost(true);
      }}
      onPointerUp={() => {
        setBoostHeld(false);
        cbRef.current.onBoost(false);
      }}
      onPointerCancel={() => {
        setBoostHeld(false);
        cbRef.current.onBoost(false);
      }}
    >
      <div
        className="absolute inset-x-0 bottom-0 transition-[height] duration-100"
        style={{
          height: `${Math.round(boostRatio * 100)}%`,
          backgroundColor: boostHeld ? 'rgba(169, 214, 229, 0.92)' : 'rgba(78, 179, 209, 0.42)',
        }}
      />
      <Flame className="relative z-10 h-5 w-5 sm:h-6 sm:w-6" />
      <span className="relative z-10 mt-0.5 text-[11px]">Turbo</span>
    </button>
  );

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-4 sm:px-6 sm:pb-6">
      {/* LEFT SIDE */}
      {mode === 'joystick' && (
        <div
          ref={padRef}
          className="pointer-events-auto relative flex h-32 w-32 touch-none items-center justify-center rounded-full border-2 border-white/28 shadow-xl"
          style={{ backgroundColor: 'rgba(18, 30, 40, 0.56)' }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            stickPointerRef.current = e.pointerId;
            updateStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (stickPointerRef.current === e.pointerId) updateStick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (stickPointerRef.current === e.pointerId) resetStick();
          }}
          onPointerCancel={(e) => {
            if (stickPointerRef.current === e.pointerId) resetStick();
          }}
        >
          <span className="absolute top-2.5 text-[10px] font-bold text-white/45">▲</span>
          <span className="absolute bottom-2.5 text-[10px] font-bold text-white/45">▼</span>
          <span className="absolute left-3 text-[10px] font-bold text-white/45">◀</span>
          <span className="absolute right-3 text-[10px] font-bold text-white/45">▶</span>
          <div
            className="h-14 w-14 rounded-full border-2 border-[#f6f2e9]/80 shadow-lg transition-transform duration-75"
            style={{
              background: 'radial-gradient(circle at 35% 30%, #f6c465 0%, #e09128 100%)',
              transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
            }}
          />
        </div>
      )}

      {mode === 'buttons' && (
        <div className="pointer-events-auto flex items-end gap-3">
          <button
            type="button"
            aria-label="Steer left"
            className="flex h-16 w-16 touch-none items-center justify-center rounded-2xl border-2 text-[#f6f2e9] shadow-xl active:scale-95 sm:h-18 sm:w-18"
            style={{
              backgroundColor: btnUi.left ? 'rgba(240, 166, 58, 0.92)' : 'rgba(18, 30, 40, 0.68)',
              borderColor: btnUi.left ? '#fff3d6' : 'rgba(255, 255, 255, 0.28)',
              color: btnUi.left ? '#17232e' : '#f6f2e9',
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setBtn('left', true);
            }}
            onPointerUp={() => setBtn('left', false)}
            onPointerCancel={() => setBtn('left', false)}
          >
            <ArrowLeft className="h-7 w-7" />
          </button>
          <button
            type="button"
            aria-label="Steer right"
            className="flex h-16 w-16 touch-none items-center justify-center rounded-2xl border-2 text-[#f6f2e9] shadow-xl active:scale-95 sm:h-18 sm:w-18"
            style={{
              backgroundColor: btnUi.right ? 'rgba(240, 166, 58, 0.92)' : 'rgba(18, 30, 40, 0.68)',
              borderColor: btnUi.right ? '#fff3d6' : 'rgba(255, 255, 255, 0.28)',
              color: btnUi.right ? '#17232e' : '#f6f2e9',
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setBtn('right', true);
            }}
            onPointerUp={() => setBtn('right', false)}
            onPointerCancel={() => setBtn('right', false)}
          >
            <ArrowRight className="h-7 w-7" />
          </button>
        </div>
      )}

      {mode === 'steering' && (
        <div
          ref={wheelRef}
          className="pointer-events-auto relative flex h-34 w-34 touch-none items-center justify-center rounded-full shadow-2xl select-none sm:h-36 sm:w-36"
          style={{ backgroundColor: 'rgba(18, 30, 40, 0.42)' }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            wheelPointerRef.current = e.pointerId;
            wheelLastAngleRef.current = getWheelAngleDeg(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (wheelPointerRef.current === e.pointerId) {
              handleWheelMove(e.clientX, e.clientY);
            }
          }}
          onPointerUp={(e) => {
            if (wheelPointerRef.current === e.pointerId) resetWheel();
          }}
          onPointerCancel={(e) => {
            if (wheelPointerRef.current === e.pointerId) resetWheel();
          }}
        >
          {/* Interactive Alpine Brass & Leather Steering Wheel */}
          <svg
            viewBox="0 0 120 120"
            className="h-full w-full drop-shadow-md transition-transform duration-75"
            style={{ transform: `rotate(${wheelAngle}deg)` }}
          >
            <circle cx="60" cy="60" r="49" fill="none" stroke="#2f2724" strokeWidth="14" />
            <circle cx="60" cy="60" r="49" fill="none" stroke="#75523b" strokeWidth="8" />
            <circle cx="60" cy="60" r="49" fill="none" stroke="#f0b24a" strokeWidth="1.5" strokeOpacity="0.65" />
            {/* Top centering marker */}
            <rect x="56" y="4" width="8" height="14" rx="3" fill="#f0a63a" />
            {/* Spokes */}
            <path d="M16 60 L44 60 M76 60 L104 60 M60 76 L60 104" stroke="#b98a4a" strokeWidth="9" strokeLinecap="round" />
            {/* Brass Hub */}
            <circle cx="60" cy="60" r="16" fill="#20303d" stroke="#f0b24a" strokeWidth="3" />
            <circle cx="60" cy="60" r="5" fill="#f0b24a" />
          </svg>
        </div>
      )}

      {/* RIGHT SIDE */}
      {mode === 'joystick' ? (
        <div className="pointer-events-auto flex items-end gap-3.5">
          {driftButton('h-18 w-18')}
          {turboButton('h-20 w-20')}
        </div>
      ) : (
        <div className="pointer-events-auto flex flex-col items-end gap-2.5">
          {/* Top row: Drift + Turbo */}
          <div className="flex items-end gap-2.5">
            {driftButton('h-14 w-16')}
            {turboButton('h-14 w-18')}
          </div>
          {/* Bottom row: Brake/Reverse + Gas pedals */}
          <div className="flex items-end gap-2.5">
            <button
              type="button"
              aria-label="Brake or reverse"
              className="flex h-16 w-16 touch-none flex-col items-center justify-center rounded-2xl border-2 text-[11px] font-bold shadow-xl active:scale-95"
              style={{
                backgroundColor: btnUi.rev ? 'rgba(224, 90, 71, 0.92)' : 'rgba(18, 30, 40, 0.72)',
                borderColor: btnUi.rev ? '#ffd0c7' : 'rgba(255, 255, 255, 0.28)',
                color: '#f6f2e9',
              }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setBtn('rev', true);
              }}
              onPointerUp={() => setBtn('rev', false)}
              onPointerCancel={() => setBtn('rev', false)}
            >
              <ArrowDown className="h-5 w-5" />
              <span className="mt-0.5">Rev</span>
            </button>
            <button
              type="button"
              aria-label="Accelerate"
              className="flex h-18 w-20 touch-none flex-col items-center justify-center rounded-2xl border-2 text-xs font-bold shadow-xl active:scale-95"
              style={{
                backgroundColor: btnUi.gas ? 'rgba(82, 183, 136, 0.92)' : 'rgba(18, 30, 40, 0.72)',
                borderColor: btnUi.gas ? '#d8f3dc' : 'rgba(255, 255, 255, 0.28)',
                color: btnUi.gas ? '#12241a' : '#f6f2e9',
              }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setBtn('gas', true);
              }}
              onPointerUp={() => setBtn('gas', false)}
              onPointerCancel={() => setBtn('gas', false)}
            >
              <ArrowUp className="h-6 w-6" />
              <span className="mt-0.5">Gas</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
