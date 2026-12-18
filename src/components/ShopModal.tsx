import { Check, Coins, Flame, Paintbrush, Truck, Wrench, X } from 'lucide-react';
import { useState } from 'react';
import {
  getUpgradeCost,
  HudSnapshot,
  SHOP_BANNER_IMAGE,
  TRUCK_PAINTS,
  UpgradeKey,
  UPGRADES,
  VehicleId,
  VEHICLES,
} from '../game/types';

type ShopTab = 'upgrades' | 'vehicles' | 'paint';

interface ShopModalProps {
  hud: HudSnapshot;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onSelectVehicle: (id: VehicleId) => void;
  onSelectPaint: (id: string) => void;
  onClose: () => void;
}

function StatBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <span className="w-12 shrink-0 text-[#9cb4c5]">{label}</span>
      <div className="flex flex-1 gap-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-1.5 flex-1 rounded-sm"
            style={{ backgroundColor: i < value ? '#f0a63a' : 'rgba(255,255,255,0.12)' }}
          />
        ))}
      </div>
    </div>
  );
}

export function ShopModal({
  hud,
  onBuyUpgrade,
  onSelectVehicle,
  onSelectPaint,
  onClose,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('upgrades');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const markFailed = (key: string) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  const tabs: { id: ShopTab; label: string; icon: typeof Wrench }[] = [
    { id: 'upgrades', label: 'Upgrades', icon: Wrench },
    { id: 'vehicles', label: 'Vehicles', icon: Truck },
    { id: 'paint', label: 'Paint', icon: Paintbrush },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-5"
      style={{ backgroundColor: 'rgba(12, 22, 30, 0.72)' }}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#f0e6d2]/18 text-[#f6f2e9] shadow-2xl"
        style={{ backgroundColor: 'rgba(20, 32, 42, 0.98)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hero Alpine Workshop Banner */}
        <div className="relative h-28 shrink-0 overflow-hidden sm:h-36">
          {!failedImages.banner ? (
            <img
              src={SHOP_BANNER_IMAGE}
              alt="Alpine Snow-Plow Workshop"
              referrerPolicy="no-referrer"
              onError={() => markFailed('banner')}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#284052] via-[#34495e] to-[#6b4d38]" />
          )}

          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(16, 26, 35, 0.35) 0%, rgba(18, 29, 39, 0.55) 48%, rgba(20, 32, 42, 0.98) 100%)',
            }}
          />

          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-4 pb-3 sm:px-6 sm:pb-3.5">
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#f6f2e9] sm:text-3xl">
                Alpine Workshop
              </h2>
              <p className="mt-0.5 truncate text-xs text-[#d2e0ea] sm:text-sm">
                Tune upgrades, unlock new rigs, and swap custom finishes.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
              <div
                className="flex items-center gap-1.5 rounded-xl border border-[#f0b24a]/35 px-3 py-1.5 text-[#f0b24a]"
                style={{ backgroundColor: 'rgba(18, 29, 39, 0.85)' }}
              >
                <Coins className="h-4 w-4" />
                <span className="font-mono-num text-base font-bold sm:text-lg">
                  {hud.coins.toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close workshop"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/20 text-[#f6f2e9] transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#f0b24a]"
                style={{ backgroundColor: 'rgba(18, 29, 39, 0.78)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Segmented Tab Bar */}
        <div className="flex shrink-0 gap-1.5 border-b border-white/10 px-4 py-2.5 sm:px-6">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#f0a63a] text-[#17232e]'
                    : 'bg-white/[0.04] text-[#c2d4e0] hover:bg-white/10 hover:text-[#f6f2e9]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-5 sm:px-6">
          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {UPGRADES.map((u) => {
                const level = hud.upgrades[u.key];
                const isMax = level >= u.maxLevel;
                const cost = getUpgradeCost(u, level);
                const canAfford = !isMax && hud.coins >= cost;
                return (
                  <div
                    key={u.key}
                    className="group flex flex-col overflow-hidden rounded-xl border border-white/12 bg-white/[0.03] transition-colors hover:border-[#f0b24a]/45"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#17242f]">
                      {!failedImages[u.key] ? (
                        <img
                          src={u.image}
                          alt={u.name}
                          referrerPolicy="no-referrer"
                          onError={() => markFailed(u.key)}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#23384a] to-[#3f586b] text-xs text-[#c7d7e3]">
                          {u.name}
                        </div>
                      )}
                      <div
                        className="absolute inset-x-0 bottom-0 h-14"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(20,32,42,0) 0%, rgba(20,32,42,0.9) 100%)',
                        }}
                      />
                      <div className="absolute inset-x-3 bottom-2 flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-mono-num font-bold text-[#f0b24a]">
                          Lv. {level}/{u.maxLevel}
                        </span>
                        <span className="font-mono-num font-semibold text-[#c4e3ee]">
                          {u.effectLabel(level)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-3.5">
                      <div>
                        <h3 className="text-base font-bold text-[#f6f2e9]">{u.name}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#b2c4d2]">
                          {u.description}
                        </p>
                        <div className="mt-3 flex gap-1">
                          {Array.from({ length: u.maxLevel }).map((_, i) => (
                            <div
                              key={i}
                              className="h-1.5 flex-1 rounded-sm transition-colors"
                              style={{
                                backgroundColor: i < level ? '#f0a63a' : 'rgba(255,255,255,0.12)',
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyUpgrade(u.key)}
                        className={`mt-3.5 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#f0b24a] ${
                          isMax
                            ? 'cursor-default border border-white/10 bg-white/5 text-[#9eb5c6]'
                            : canAfford
                              ? 'cursor-pointer bg-[#f0a63a] text-[#17232e] hover:bg-[#f7bc5c]'
                              : 'cursor-not-allowed border border-white/10 bg-white/5 text-[#7c92a2]'
                        }`}
                      >
                        {isMax ? (
                          <>
                            <Check className="h-4 w-4" /> Maxed
                          </>
                        ) : (
                          <>
                            <Coins className="h-4 w-4" />
                            <span className="font-mono-num">Upgrade · {cost.toLocaleString()}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Progression Tip Card */}
              <div
                className="flex flex-col justify-between rounded-xl border border-[#a9d6e5]/25 p-4"
                style={{
                  background:
                    'linear-gradient(145deg, rgba(35, 62, 79, 0.7) 0%, rgba(22, 37, 49, 0.9) 100%)',
                }}
              >
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-[#a9d6e5]">
                    <Flame className="h-4 w-4 text-[#f0a63a]" />
                    <span>Pro Tip</span>
                  </div>
                  <h3 className="font-display mt-2 text-xl font-bold text-[#f6f2e9]">
                    Clear Districts, Earn Faster
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#c6d6e3]">
                    Follow the radar line to each marked city district. Upgrade the Rotary Blower, Ice Chains, and Beacon Magnet to tame slick turns and pull in gifts &amp; starlight crystals across all 4 biomes.
                  </p>
                </div>
                <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3 text-xs text-[#b5c7d4]">
                  <div className="flex justify-between">
                    <span>Best Shift Score</span>
                    <span className="font-mono-num font-bold text-[#f0b24a]">
                      {hud.bestShiftScore.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Lifetime Coins</span>
                    <span className="font-mono-num font-bold text-[#f6f2e9]">
                      {hud.totalCoinsEarned.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'vehicles' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {VEHICLES.map((v) => {
                const owned = hud.ownedVehicles.includes(v.id);
                const active = hud.activeVehicleId === v.id;
                const affordable = hud.coins >= v.cost;
                return (
                  <div
                    key={v.id}
                    className={`flex flex-col overflow-hidden rounded-xl border transition-colors ${
                      active
                        ? 'border-[#f0a63a] bg-[#f0a63a]/[0.07]'
                        : 'border-white/12 bg-white/[0.03] hover:border-white/25'
                    }`}
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#17242f]">
                      {!failedImages[v.id] ? (
                        <img
                          src={v.image}
                          alt={v.name}
                          referrerPolicy="no-referrer"
                          onError={() => markFailed(v.id)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#23384a] to-[#3f586b] text-sm font-semibold text-[#c7d7e3]">
                          {v.name}
                        </div>
                      )}
                      <div
                        className="absolute inset-x-0 bottom-0 h-14"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(20,32,42,0) 0%, rgba(20,32,42,0.92) 100%)',
                        }}
                      />
                      <div className="absolute inset-x-3.5 bottom-2 flex items-baseline justify-between gap-2">
                        <span className="font-display text-lg font-bold text-[#f6f2e9]">
                          {v.name}
                        </span>
                        <span className="font-mono-num text-xs font-bold text-[#a9d6e5]">
                          {v.coinMult.toFixed(2)}x Coins
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <p className="text-xs leading-relaxed text-[#b5c7d4]">{v.tagline}</p>
                        <div className="mt-3 space-y-1.5">
                          <StatBar label="Speed" value={v.stats.speed} />
                          <StatBar label="Blade" value={v.stats.blade} />
                          <StatBar label="Drift" value={v.stats.drift} />
                          <StatBar label="Income" value={v.stats.income} />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!owned && !affordable}
                        onClick={() => onSelectVehicle(v.id)}
                        className={`mt-4 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors ${
                          active
                            ? 'cursor-default border border-[#f0a63a]/50 bg-[#f0a63a]/15 text-[#f0b24a]'
                            : owned
                              ? 'cursor-pointer bg-white/12 text-[#f6f2e9] hover:bg-white/20'
                              : affordable
                                ? 'cursor-pointer bg-[#f0a63a] text-[#17232e] hover:bg-[#f7bc5c]'
                                : 'cursor-not-allowed border border-white/10 bg-white/5 text-[#7c92a2]'
                        }`}
                      >
                        {active ? (
                          <>
                            <Check className="h-4 w-4" /> Equipped
                          </>
                        ) : owned ? (
                          'Drive This Rig'
                        ) : (
                          <>
                            <Coins className="h-4 w-4" />
                            <span className="font-mono-num">Unlock · {v.cost.toLocaleString()}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'paint' && (
            <div>
              <p className="text-xs text-[#b5c7d4]">
                Custom alpine liveries apply to every unlocked plow vehicle.
              </p>
              <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {TRUCK_PAINTS.map((p) => {
                  const owned = hud.ownedPaints.includes(p.id);
                  const active = hud.activePaintId === p.id;
                  const affordable = hud.coins >= p.cost;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={!owned && !affordable}
                      onClick={() => onSelectPaint(p.id)}
                      className={`flex min-h-[68px] cursor-pointer items-center gap-4 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#f0b24a] ${
                        active
                          ? 'border-[#f0a63a] bg-[#f0a63a]/14 text-[#f6f2e9]'
                          : owned
                            ? 'border-white/12 bg-white/[0.04] text-[#d9e5ee] hover:bg-white/10'
                            : affordable
                              ? 'border-white/12 bg-white/[0.04] text-[#d9e5ee] hover:border-[#f0a63a]/60'
                              : 'cursor-not-allowed border-white/8 bg-white/[0.02] text-[#7a8f9e]'
                      }`}
                    >
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${p.bodyHex} 60%, ${p.accentHex} 100%)`,
                        }}
                      >
                        {active && <Check className="h-5 w-5 text-white drop-shadow" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-base font-bold">{p.name}</div>
                        <div className="font-mono-num mt-0.5 text-xs text-[#9cb4c5]">
                          {active ? 'Equipped' : owned ? 'Owned — Tap to equip' : `${p.cost} coins`}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 items-center justify-end border-t border-white/10 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] cursor-pointer rounded-xl bg-white/12 px-6 py-2 text-sm font-bold text-[#f6f2e9] transition-colors hover:bg-white/18 whitespace-nowrap"
          >
            Back to Town
          </button>
        </div>
      </div>
    </div>
  );
}
