import { useEffect, useRef, useState } from 'react';
import {
  Coins,
  Gift,
  Lock,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Snowflake,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { Minimap } from './components/Minimap';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { TouchControls } from './components/TouchControls';
import { SnowPlowEngine } from './game/engine';
import { HudSnapshot, LEVEL_CONFIGS } from './game/types';

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

function StarRow({ count, size = 'h-4 w-4' }: { count: number; size?: string }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          className={`${size} ${
            n <= count ? 'fill-[#f0b24a] text-[#f0b24a]' : 'text-white/22'
          }`}
        />
      ))}
    </div>
  );
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SnowPlowEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [showTouch, setShowTouch] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 900
    );
  });

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new SnowPlowEngine(el, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const clearedInt = hud ? Math.floor(hud.clearedPct) : 0;
  const lowTime = hud !== null && hud.timeRemaining <= 20;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#d6e6f2] touch-none">
      {/* Isolated full-viewport WebGL container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* TITLE SCREEN OVERLAY */}
      {hud?.phase === 'title' && (
        <div
          className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-between px-6 py-10"
          style={{
            background:
              'linear-gradient(180deg, rgba(16, 28, 38, 0.34) 0%, rgba(16, 28, 38, 0.08) 42%, rgba(16, 28, 38, 0.44) 100%)',
          }}
        >
          {/* Bespoke inline SVG Title Lockup */}
          <div className="mt-4 flex flex-col items-center text-center">
            <svg
              viewBox="0 0 420 120"
              className="h-24 w-auto drop-shadow-[0_4px_14px_rgba(12,24,34,0.45)] sm:h-28"
              role="img"
              aria-label="Timberline Plow"
            >
              <path
                d="M174 36 L196 11 L210 26 L224 9 L246 36 Z"
                fill="#f6f2e9"
                fillOpacity="0.96"
              />
              <path
                d="M189 20 L196 11 L202 18 Z M217 19 L224 9 L232 20 Z"
                fill="#a9d6e5"
              />
              <path
                d="M158 38 L262 38"
                stroke="#f0a63a"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <text
                x="210"
                y="84"
                textAnchor="middle"
                fill="#f6f2e9"
                fontFamily="Fraunces, Georgia, serif"
                fontWeight="700"
                fontSize="50"
                letterSpacing="-0.5"
              >
                Timberline
              </text>
              <text
                x="210"
                y="110"
                textAnchor="middle"
                fill="#f0b24a"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="700"
                fontSize="16"
                letterSpacing="7"
              >
                PLOW
              </text>
            </svg>
          </div>

          {/* Primary Actions */}
          <div className="pointer-events-auto mb-2 flex flex-col items-center gap-3.5">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.startNewShift(hud.shift)}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#ffd88a]/40 bg-[#f0a63a] px-8 py-3.5 text-base font-bold text-[#17232e] shadow-[0_10px_28px_rgba(14,24,33,0.35)] transition-transform duration-150 hover:scale-[1.03] hover:bg-[#f6b856] active:scale-[0.99] whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Start Shift</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.openLevels()}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/25 px-5 py-3.5 text-sm font-bold text-[#f6f2e9] shadow-lg transition-colors hover:bg-white/20 whitespace-nowrap"
                style={{ backgroundColor: 'rgba(20, 32, 42, 0.82)' }}
              >
                <MapIcon className="h-4 w-4 text-[#a9d6e5]" />
                <span>Levels</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.openSettings()}
                aria-label="Open settings"
                className="flex h-[52px] w-[52px] cursor-pointer items-center justify-center rounded-xl border border-white/25 text-[#f6f2e9] shadow-lg transition-colors hover:bg-white/20"
                style={{ backgroundColor: 'rgba(20, 32, 42, 0.82)' }}
              >
                <Settings className="h-5 w-5" />
              </button>
            </div>

            <p className="max-w-md text-center text-xs font-medium tracking-wide text-[#f6f2e9]/92 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)] sm:text-sm">
              {showTouch
                ? 'Choose Joystick, Buttons, or Steering Wheel in Settings'
                : 'WASD / Arrows Drive · Space Drift · Shift Turbo · B Workshop · Esc Pause'}
            </p>
          </div>
        </div>
      )}

      {/* ACTIVE GAME HUD */}
      {hud && hud.phase !== 'title' && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-5">
          {/* Top Perimeter Row */}
          <div className="flex flex-wrap items-start justify-between gap-2 sm:flex-nowrap sm:gap-4">
            {/* Top-Left: Shift & Active District Mission Progress */}
            <div
              className="w-52 rounded-xl border border-white/12 px-3 py-2 text-[#f6f2e9] shadow-lg sm:w-72 sm:px-4 sm:py-3"
              style={{ backgroundColor: 'rgba(20, 32, 42, 0.88)' }}
            >
              <div className="flex items-baseline justify-between gap-2 text-[11px] text-[#b5c7d4] sm:text-xs">
                <span className="truncate font-semibold text-[#f6f2e9]">
                  Lv {hud.shift}
                  <span className="hidden sm:inline"> · {hud.shiftName}</span>
                  <span className="text-[#a9d6e5]"> · Z{hud.activeZoneIndex + 1}/{hud.totalZones}</span>
                </span>
                <span className="font-mono-num shrink-0 font-bold text-[#a9d6e5]">
                  {clearedInt}%
                </span>
              </div>

              <div className="mt-0.5 flex items-baseline justify-between gap-2 text-[11px] font-semibold text-[#f0b24a]">
                <span className="truncate">{hud.activeZoneName}</span>
                {hud.activeZoneDistM > 4 && (
                  <span className="font-mono-num shrink-0 text-[10px] text-[#ffd88a]">
                    {hud.activeZoneDistM}m
                  </span>
                )}
              </div>

              <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/12 sm:h-2.5">
                <div
                  className="h-full rounded-full transition-[width] duration-150"
                  style={{
                    width: `${Math.min(100, (hud.clearedPct / hud.targetPct) * 100)}%`,
                    backgroundColor: hud.clearedPct >= hud.targetPct ? '#52b788' : hud.biomeAccent,
                  }}
                />
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-[#9cb4c5] sm:text-[11px]">
                <span className="font-mono-num">Goal {hud.targetPct}%</span>
                <div className="flex items-center gap-2 font-mono-num">
                  <span>
                    {hud.driftsCleared}/{hud.driftsTotal} Drifts
                  </span>
                  <span className="hidden items-center gap-1 text-[#ffd166] sm:inline-flex">
                    <Gift className="h-3 w-3" />
                    {hud.giftsCollected}/{hud.giftsTotal}
                  </span>
                  {hud.crystalsTotal > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-[#64f4ea]">
                      <Sparkles className="h-3 w-3" />
                      {hud.crystalsCollected}/{hud.crystalsTotal}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Top-Right: Timer, Coins, Action Controls (+ compact Minimap on touch) */}
            <div className="flex flex-col items-end gap-2">
              <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
                <div
                  className="flex items-center gap-2.5 rounded-xl border border-white/12 px-2.5 py-2 text-[#f6f2e9] shadow-lg sm:gap-3.5 sm:px-4 sm:py-2.5"
                  style={{ backgroundColor: 'rgba(20, 32, 42, 0.88)' }}
                >
                  <span
                    className={`font-mono-num text-sm font-bold sm:text-lg ${
                      lowTime ? 'text-[#e86a58]' : 'text-[#f6f2e9]'
                    }`}
                  >
                    {formatTimer(hud.timeRemaining)}
                  </span>
                  <span className="h-3.5 w-px bg-white/15 sm:h-4" aria-hidden="true" />
                  <div className="flex items-center gap-1 text-[#f0b24a] sm:gap-1.5">
                    <Coins className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span className="font-mono-num text-sm font-bold sm:text-lg">
                      {hud.coins.toLocaleString()}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => engineRef.current?.openShop()}
                  title="Workshop Shop (B)"
                  className="flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 px-2.5 text-sm font-semibold text-[#f6f2e9] shadow-lg transition-colors hover:bg-[#24394b] whitespace-nowrap sm:h-11 sm:px-3.5"
                  style={{ backgroundColor: 'rgba(20, 32, 42, 0.88)' }}
                >
                  <Wrench className="h-4 w-4 text-[#f0b24a]" />
                  <span className="hidden md:inline">Shop</span>
                </button>

                <button
                  type="button"
                  onClick={() => engineRef.current?.openSettings()}
                  aria-label="Settings"
                  title="Controls & Audio Settings"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/12 text-[#f6f2e9] shadow-lg transition-colors hover:bg-[#24394b] sm:h-11 sm:w-11"
                  style={{ backgroundColor: 'rgba(20, 32, 42, 0.88)' }}
                >
                  <Settings className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleMute()}
                  aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
                  className="hidden h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/12 text-[#f6f2e9] shadow-lg transition-colors hover:bg-[#24394b] sm:flex sm:h-11 sm:w-11"
                  style={{ backgroundColor: 'rgba(20, 32, 42, 0.88)' }}
                >
                  {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    engineRef.current?.setPhase(hud.phase === 'paused' ? 'playing' : 'paused')
                  }
                  aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/12 text-[#f6f2e9] shadow-lg transition-colors hover:bg-[#24394b] sm:h-11 sm:w-11"
                  style={{ backgroundColor: 'rgba(20, 32, 42, 0.88)' }}
                >
                  {hud.phase === 'paused' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                </button>
              </div>

              {hud.phase === 'playing' && showTouch && (
                <Minimap
                  data={hud.minimap}
                  activeZoneName={hud.activeZoneName}
                  activeZoneDistM={hud.activeZoneDistM}
                  activeZoneIndex={hud.activeZoneIndex}
                  totalZones={hud.totalZones}
                  compact
                />
              )}
            </div>
          </div>

          {/* Floating Combo Cash-in Pop */}
          {hud.lastComboPop && (
            <div
              key={hud.lastComboPop.id}
              className="animate-pop-fade pointer-events-none absolute top-20 left-1/2 flex items-baseline gap-2 whitespace-nowrap rounded-lg border px-3.5 py-1.5 shadow-lg sm:top-24"
              style={{
                backgroundColor: hud.lastComboPop.isPenalty
                  ? 'rgba(130, 38, 30, 0.92)'
                  : 'rgba(20, 32, 42, 0.92)',
                borderColor: hud.lastComboPop.isPenalty
                  ? 'rgba(240, 120, 105, 0.5)'
                  : 'rgba(240, 178, 74, 0.55)',
              }}
            >
              <span
                className={`font-mono-num text-base font-bold ${
                  hud.lastComboPop.isPenalty ? 'text-[#ffd0c7]' : 'text-[#f0b24a]'
                }`}
              >
                {hud.lastComboPop.isPenalty ? '-' : '+'}
                {hud.lastComboPop.amount}
              </span>
              <span className="text-xs font-medium text-[#f6f2e9]">
                {hud.lastComboPop.label}
              </span>
            </div>
          )}

          {/* Bottom Perimeter Row */}
          <div className="flex items-end justify-between gap-4">
            {!showTouch && (
              <div
                className="w-48 rounded-xl border border-white/12 px-3.5 py-2.5 text-[#f6f2e9] shadow-lg"
                style={{ backgroundColor: 'rgba(20, 32, 42, 0.88)' }}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono-num text-xl font-bold leading-none text-[#f6f2e9]">
                    {hud.speedKph}
                    <span className="ml-1 text-[11px] font-medium text-[#9cb4c5]">km/h</span>
                  </span>
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    {hud.onIce && (
                      <span className="inline-flex items-center gap-0.5 text-[#7bdff2]">
                        <Snowflake className="h-3 w-3" /> Ice
                      </span>
                    )}
                    {hud.isDrifting && <span className="text-[#f0b24a]">Drift</span>}
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[11px] font-medium text-[#9cb4c5]">Turbo</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/12">
                    <div
                      className="h-full rounded-full bg-[#a9d6e5] transition-[width] duration-100"
                      style={{ width: `${Math.round(hud.boostRatio * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Active Combo Counter */}
            {hud.comboPoints > 0 && hud.phase === 'playing' && (
              <div
                className={`mx-auto flex flex-col items-center rounded-xl border border-[#f0b24a]/45 px-4 py-1.5 text-[#f6f2e9] shadow-lg sm:px-5 sm:py-2 ${
                  showTouch ? 'mb-24' : ''
                }`}
                style={{ backgroundColor: 'rgba(20, 32, 42, 0.9)' }}
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono-num text-xl font-bold leading-none text-[#f0b24a] sm:text-2xl">
                    x{hud.comboMultiplier}
                  </span>
                  <span className="font-mono-num text-base font-bold leading-none text-[#f6f2e9] sm:text-lg">
                    {Math.round(hud.comboPoints)}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-white/15 sm:w-32">
                  <div
                    className="h-full rounded-full bg-[#f0b24a]"
                    style={{ width: `${Math.round(hud.comboTimerRatio * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {!showTouch && (
              <div className="flex flex-col items-end gap-2">
                {hud.phase === 'playing' && (
                  <Minimap
                    data={hud.minimap}
                    activeZoneName={hud.activeZoneName}
                    activeZoneDistM={hud.activeZoneDistM}
                    activeZoneIndex={hud.activeZoneIndex}
                    totalZones={hud.totalZones}
                  />
                )}
                <div className="hidden text-right text-xs font-medium text-[#1b2b38]/80 drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)] md:block">
                  WASD Drive · Space Drift · Shift Turbo · Q/E Zoom
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Responsive Multi-Touch Controls (Joystick / Buttons / Steering Wheel) */}
      {hud?.phase === 'playing' && showTouch && (
        <TouchControls
          mode={hud.touchMode}
          boostRatio={hud.boostRatio}
          isDrifting={hud.isDrifting}
          onDrive={(s, t) => engineRef.current?.setTouchDrive(s, t)}
          onDrift={(held) => engineRef.current?.setTouchDrift(held)}
          onBoost={(held) => engineRef.current?.setTouchBoost(held)}
        />
      )}

      {/* LEVEL SELECT MODAL */}
      {hud?.phase === 'levels' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5"
          style={{ backgroundColor: 'rgba(12, 22, 30, 0.74)' }}
          onClick={() => engineRef.current?.closeLevels()}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#f0e6d2]/18 text-[#f6f2e9] shadow-2xl"
            style={{ backgroundColor: 'rgba(20, 32, 42, 0.98)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <h2 className="font-display text-2xl font-bold">Alpine Routes</h2>
                <p className="mt-0.5 text-xs text-[#b2c4d2]">
                  Clear each biome to unlock tougher storms and richer payouts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => engineRef.current?.closeLevels()}
                aria-label="Close level select"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/18 bg-white/8 hover:bg-white/16"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-3.5 overflow-y-auto p-5 sm:grid-cols-2">
              {LEVEL_CONFIGS.map((lv) => {
                const unlocked = lv.level <= hud.highestUnlockedLevel || lv.level === 1;
                const stars = hud.levelStars[lv.level] ?? 0;
                return (
                  <button
                    key={lv.level}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => engineRef.current?.selectLevel(lv.level)}
                    className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                      unlocked
                        ? 'cursor-pointer border-white/15 bg-white/[0.04] hover:border-[#f0a63a]/70 hover:bg-white/[0.08]'
                        : 'cursor-not-allowed border-white/8 bg-white/[0.02] opacity-65'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono-num text-sm font-bold text-[#14222c]"
                            style={{ backgroundColor: unlocked ? lv.accentHex : '#4b5f6e' }}
                          >
                            {unlocked ? lv.level : <Lock className="h-4 w-4 text-white/80" />}
                          </span>
                          <div>
                            <div className="font-display text-lg font-bold leading-tight text-[#f6f2e9]">
                              {lv.name}
                            </div>
                            <div className="text-[11px] font-medium text-[#a9d6e5]">
                              {lv.features}
                            </div>
                          </div>
                        </div>
                        <StarRow count={stars} />
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-[#b2c4d2]">{lv.tagline}</p>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-white/10 pt-2.5 font-mono-num text-xs text-[#c7d8e4]">
                      <span>
                        {lv.zones.length} {lv.zones.length === 1 ? 'Zone' : 'Zones'}
                      </span>
                      <span>{formatTimer(lv.duration)}</span>
                      <span className="font-bold text-[#f0b24a]">+{lv.reward} coins</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {hud?.phase === 'paused' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(14, 24, 33, 0.6)' }}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-white/15 p-6 text-center text-[#f6f2e9] shadow-2xl"
            style={{ backgroundColor: 'rgba(22, 35, 46, 0.96)' }}
          >
            <h2 className="font-display text-2xl font-bold">Shift Paused</h2>
            <p className="mt-1 text-sm text-[#a9bccb]">
              Lv {hud.shift} · {hud.shiftName} · Zone {hud.activeZoneIndex + 1}/{hud.totalZones} ({clearedInt}%)
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase('playing')}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#f0a63a] px-5 py-2.5 text-sm font-bold text-[#17232e] transition-colors hover:bg-[#f6b856]"
              >
                <Play className="h-4 w-4 fill-current" /> Resume
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.openShop()}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/6 px-5 py-2.5 text-sm font-semibold text-[#f6f2e9] transition-colors hover:bg-white/12"
              >
                <Wrench className="h-4 w-4 text-[#f0b24a]" /> Workshop Shop
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.openLevels()}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/6 px-5 py-2.5 text-sm font-semibold text-[#f6f2e9] transition-colors hover:bg-white/12"
              >
                <MapIcon className="h-4 w-4 text-[#a9d6e5]" /> Select Level
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.openSettings()}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/4 px-5 py-2.5 text-sm font-semibold text-[#e1ebf2] transition-colors hover:bg-white/10"
              >
                <Settings className="h-4 w-4" /> Settings
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.restartShift()}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent px-5 py-2 text-sm font-medium text-[#c0d1de] transition-colors hover:bg-white/8"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restart Level
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SHIFT COMPLETE MODAL */}
      {hud?.phase === 'shiftComplete' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(14, 24, 33, 0.62)' }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#f0b24a]/35 p-6 text-center text-[#f6f2e9] shadow-2xl"
            style={{ backgroundColor: 'rgba(22, 35, 46, 0.96)' }}
          >
            <div className="mb-2 flex justify-center">
              <StarRow count={hud.earnedStars} size="h-7 w-7" />
            </div>
            <p className="text-xs font-semibold tracking-wider text-[#f0b24a] uppercase">
              Roads Cleared
            </p>
            <h2 className="font-display mt-1 text-3xl font-bold">
              Level {hud.shift} Complete
            </h2>
            <p className="mt-1 text-sm text-[#b0c2d0]">
              {hud.shiftName} · All {hud.totalZones} {hud.totalZones === 1 ? 'zone' : 'zones'} cleared
            </p>

            <div className="mt-5 space-y-2 border-y border-white/10 py-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[#b5c7d4]">Route Reward</span>
                <span className="font-mono-num font-semibold text-[#f6f2e9]">
                  +{hud.shiftReward}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#b5c7d4]">Time Bonus</span>
                <span className="font-mono-num font-semibold text-[#a9d6e5]">
                  +{hud.timeBonus}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#b5c7d4]">Snowdrift Bonus</span>
                <span className="font-mono-num font-semibold text-[#f0b24a]">
                  +{hud.comboBonus}
                </span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-base font-bold">
                <span>Shift Score</span>
                <span className="font-mono-num text-[#f0b24a]">
                  {hud.shiftScore.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => engineRef.current?.openShop()}
                className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/8 px-4 py-2.5 text-sm font-semibold text-[#f6f2e9] transition-colors hover:bg-white/14 whitespace-nowrap"
              >
                <Wrench className="h-4 w-4 text-[#f0b24a]" /> Shop
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.nextShift()}
                className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#f0a63a] px-4 py-2.5 text-sm font-bold text-[#17232e] transition-colors hover:bg-[#f6b856] whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" /> Next Level
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SHIFT FAILED MODAL */}
      {hud?.phase === 'shiftFailed' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(14, 24, 33, 0.62)' }}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#e05a47]/35 p-6 text-center text-[#f6f2e9] shadow-2xl"
            style={{ backgroundColor: 'rgba(22, 35, 46, 0.96)' }}
          >
            <h2 className="font-display text-2xl font-bold">Storm Rolled In</h2>
            <p className="mt-1.5 text-sm text-[#b0c2d0]">
              On Zone {hud.activeZoneIndex + 1}/{hud.totalZones} ({hud.activeZoneName}) you cleared{' '}
              <span className="font-mono-num font-bold text-[#f6f2e9]">{clearedInt}%</span> of the {hud.targetPct}% goal. You kept your coins.
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => engineRef.current?.openShop()}
                className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/8 px-4 py-2.5 text-sm font-semibold text-[#f6f2e9] transition-colors hover:bg-white/14 whitespace-nowrap"
              >
                <Wrench className="h-4 w-4 text-[#f0b24a]" /> Shop
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.restartShift()}
                className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#f0a63a] px-4 py-2.5 text-sm font-bold text-[#17232e] transition-colors hover:bg-[#f6b856] whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" /> Retry Level
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WORKSHOP SHOP MODAL */}
      {hud?.phase === 'shop' && (
        <ShopModal
          hud={hud}
          onBuyUpgrade={(k) => engineRef.current?.buyUpgrade(k)}
          onSelectVehicle={(id) => engineRef.current?.selectOrBuyVehicle(id)}
          onSelectPaint={(id) => engineRef.current?.selectOrBuyPaint(id)}
          onClose={() => engineRef.current?.closeShop()}
        />
      )}

      {/* SETTINGS MODAL */}
      {hud?.phase === 'settings' && (
        <SettingsModal
          hud={hud}
          showTouch={showTouch}
          onSetShowTouch={setShowTouch}
          onSetTouchMode={(m) => engineRef.current?.setTouchMode(m)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onClose={() => engineRef.current?.closeSettings()}
        />
      )}
    </div>
  );
}
