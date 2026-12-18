import { CircleDot, Gamepad2, Gauge, Volume2, VolumeX, X } from 'lucide-react';
import { HudSnapshot, TouchControlMode } from '../game/types';

interface SettingsModalProps {
  hud: HudSnapshot;
  showTouch: boolean;
  onSetShowTouch: (v: boolean) => void;
  onSetTouchMode: (mode: TouchControlMode) => void;
  onToggleMute: () => void;
  onClose: () => void;
}

const CONTROL_MODES: { id: TouchControlMode; label: string; desc: string; icon: typeof Gamepad2 }[] = [
  { id: 'joystick', label: 'Joystick', desc: 'Smooth analog thumbstick', icon: CircleDot },
  { id: 'buttons', label: 'Buttons', desc: 'Arrows & gas/brake pedals', icon: Gamepad2 },
  { id: 'steering', label: 'Steering Wheel', desc: 'Rotatable wheel & pedals', icon: Gauge },
];

export function SettingsModal({
  hud,
  showTouch,
  onSetShowTouch,
  onSetTouchMode,
  onToggleMute,
  onClose,
}: SettingsModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: 'rgba(12, 22, 30, 0.72)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#f0e6d2]/18 p-5 text-[#f6f2e9] shadow-2xl sm:p-6"
        style={{ backgroundColor: 'rgba(20, 32, 42, 0.98)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight">Settings</h2>
            <p className="mt-0.5 text-xs text-[#b2c4d2]">Controls & audio preferences</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/18 bg-white/8 text-[#f6f2e9] transition-colors hover:bg-white/16"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Touch Control Mode Selector */}
        <div className="mt-5">
          <div className="text-xs font-semibold tracking-wider text-[#9cb4c5] uppercase">
            Touch Control Style
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5">
            {CONTROL_MODES.map((m) => {
              const Icon = m.icon;
              const active = hud.touchMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSetTouchMode(m.id)}
                  className={`flex cursor-pointer items-center gap-3.5 rounded-xl border px-3.5 py-3 text-left transition-colors ${
                    active
                      ? 'border-[#f0a63a] bg-[#f0a63a]/14 text-[#f6f2e9]'
                      : 'border-white/12 bg-white/[0.03] text-[#c8d8e4] hover:border-white/25 hover:bg-white/[0.07]'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                      active ? 'bg-[#f0a63a] text-[#17232e]' : 'bg-white/10 text-[#d4e3ee]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold">{m.label}</div>
                    <div className="text-xs text-[#9cb4c5]">{m.desc}</div>
                  </div>
                  <div
                    className={`h-4 w-4 rounded-full border-2 ${
                      active ? 'border-[#f0a63a] bg-[#f0a63a]' : 'border-white/30'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggles */}
        <div className="mt-5 space-y-2.5 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => onSetShowTouch(!showTouch)}
            className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 text-sm transition-colors hover:bg-white/[0.08]"
          >
            <span className="font-semibold">Show On-Screen Controls</span>
            <span
              className={`font-mono-num text-xs font-bold ${
                showTouch ? 'text-[#f0b24a]' : 'text-[#8ea5b6]'
              }`}
            >
              {showTouch ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 text-sm transition-colors hover:bg-white/[0.08]"
          >
            <span className="flex items-center gap-2 font-semibold">
              {hud.muted ? (
                <VolumeX className="h-4 w-4 text-[#e86a58]" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#a9d6e5]" />
              )}
              Sound Effects
            </span>
            <span
              className={`font-mono-num text-xs font-bold ${
                hud.muted ? 'text-[#e86a58]' : 'text-[#a9d6e5]'
              }`}
            >
              {hud.muted ? 'MUTED' : 'ON'}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 min-h-[44px] w-full cursor-pointer rounded-xl bg-[#f0a63a] px-5 py-2.5 text-sm font-bold text-[#17232e] transition-colors hover:bg-[#f7bc5c]"
        >
          Done
        </button>
      </div>
    </div>
  );
}
