import { useEffect, useRef } from 'react';
import { MinimapSnapshot, WORLD_SIZE } from '../game/types';

interface MinimapProps {
  data: MinimapSnapshot;
  activeZoneName: string;
  activeZoneDistM: number;
  activeZoneIndex: number;
  totalZones: number;
  compact?: boolean;
}

// Building footprints mirroring town.ts layout so the radar reads like the real city
const BUILDING_BLOCKS: [number, number, number, number][] = [
  // Core village chalets (inner quadrants)
  [-11.2, -9.2, 4.4, 3.8],
  [10.2, -9.6, 4.6, 3.6],
  [-10.4, 9.6, 4.2, 3.8],
  [10.8, 9.2, 4.4, 3.6],
  // Outer neighborhood cottages
  [-24.2, -16.8, 4.8, 4.0],
  [24.2, -16.8, 4.8, 4.0],
  [-24.5, 16.5, 4.6, 4.0],
  [24.5, 16.5, 4.6, 4.0],
  [-9.5, -24.5, 4.2, 3.4],
  [9.5, -24.5, 4.2, 3.4],
];

export function Minimap({
  data,
  activeZoneName,
  activeZoneDistM,
  activeZoneIndex,
  totalZones,
  compact = false,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const size = compact ? 114 : 152;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const toPx = (v: number) => (v / WORLD_SIZE + 0.5) * size;
    const toLen = (w: number) => (w / WORLD_SIZE) * size;

    const drawRect = (cx: number, cz: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(toPx(cx - w / 2), toPx(cz - h / 2), toLen(w), toLen(h));
    };

    // Base radar terrain
    ctx.fillStyle = '#0e1923';
    ctx.fillRect(0, 0, size, size);

    // Subtle tactical grid
    ctx.strokeStyle = 'rgba(169, 214, 229, 0.08)';
    ctx.lineWidth = 1;
    const step = size / 4;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * step);
      ctx.lineTo(size, i * step);
      ctx.stroke();
    }

    // Playable road & district courtyard footprint (mirrors town.ts)
    const roadColor = '#273848';
    drawRect(0, -18.2, 43.2, 6.8, roadColor);
    drawRect(0, 18.2, 43.2, 6.8, roadColor);
    drawRect(-18.2, 0, 6.8, 43.2, roadColor);
    drawRect(18.2, 0, 6.8, 43.2, roadColor);
    drawRect(0, 0, 64.0, 7.2, roadColor);
    drawRect(0, -5.2, 7.2, 53.6, roadColor);
    drawRect(-8, -12.8, 5.0, 4.8, roadColor);
    drawRect(8, 12.8, 5.0, 4.8, roadColor);
    // Expanded districts
    drawRect(26.3, 0, 10.2, 21.6, roadColor);
    drawRect(-26.3, 0, 10.2, 21.6, roadColor);
    drawRect(0, -26.3, 26.0, 10.2, roadColor);

    // Central plaza circle & clocktower island
    ctx.fillStyle = roadColor;
    ctx.beginPath();
    ctx.arc(toPx(0), toPx(0), toLen(8.8), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0e1923';
    ctx.beginPath();
    ctx.arc(toPx(0), toPx(0), toLen(3.0), 0, Math.PI * 2);
    ctx.fill();

    // Subtle building silhouettes
    for (const [bx, bz, bw, bh] of BUILDING_BLOCKS) {
      drawRect(bx, bz, bw, bh, 'rgba(220, 232, 242, 0.16)');
    }

    // District mission zones
    const activeZone = data.zones.find((z) => z.status === 'active') ?? null;

    for (const z of data.zones) {
      const x1 = toPx(z.minX);
      const y1 = toPx(z.minZ);
      const w = toPx(z.maxX) - x1;
      const h = toPx(z.maxZ) - y1;

      if (z.status === 'completed') {
        ctx.fillStyle = 'rgba(82, 183, 136, 0.22)';
        ctx.fillRect(x1, y1, w, h);
        ctx.strokeStyle = 'rgba(82, 183, 136, 0.72)';
        ctx.lineWidth = 1.25;
        ctx.setLineDash([]);
        ctx.strokeRect(x1, y1, w, h);
      } else if (z.status === 'pending') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.fillRect(x1, y1, w, h);
        ctx.strokeStyle = 'rgba(180, 200, 215, 0.32)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.strokeRect(x1, y1, w, h);
      } else {
        ctx.fillStyle = `${z.colorHex}33`;
        ctx.fillRect(x1, y1, w, h);
        ctx.strokeStyle = z.colorHex;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 2]);
        ctx.strokeRect(x1, y1, w, h);
      }
      ctx.setLineDash([]);
    }

    // PUBG-style navigation dashed guide line to the active objective center
    const px = toPx(data.playerX);
    const py = toPx(data.playerZ);
    if (activeZone) {
      const zx = toPx((activeZone.minX + activeZone.maxX) * 0.5);
      const zy = toPx((activeZone.minZ + activeZone.maxZ) * 0.5);
      const distPx = Math.hypot(zx - px, zy - py);
      if (distPx > 6) {
        ctx.save();
        ctx.strokeStyle = activeZone.colorHex;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.3;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(zx, zy);
        ctx.stroke();
        ctx.restore();
      }
      // Target crosshair dot
      ctx.fillStyle = activeZone.colorHex;
      ctx.beginPath();
      ctx.arc(zx, zy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Walking villagers (warm cream dots)
    ctx.fillStyle = '#f6e6c2';
    for (let i = 0; i < data.villagers.length; i++) {
      const v = data.villagers[i];
      ctx.beginPath();
      ctx.arc(toPx(v.x), toPx(v.z), compact ? 1.4 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Collectibles: gifts (gold) & crystals (cyan)
    for (let i = 0; i < data.collectibles.length; i++) {
      const c = data.collectibles[i];
      ctx.fillStyle = c.kind === 'gift' ? '#ffd166' : '#64f4ea';
      ctx.beginPath();
      ctx.arc(toPx(c.x), toPx(c.z), compact ? 1.9 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rolling snowballs (warning red dots)
    for (let i = 0; i < data.snowballs.length; i++) {
      const s = data.snowballs[i];
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(toPx(s.x), toPx(s.z), compact ? 2.4 : 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Player heading chevron (matches engine fwdX=sin(heading), fwdZ=cos(heading))
    const fwdX = Math.sin(data.heading);
    const fwdZ = Math.cos(data.heading);
    const angle = Math.atan2(fwdZ, fwdX) + Math.PI / 2;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    const r = compact ? 4.4 : 5.4;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#101d28';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.15);
    ctx.lineTo(r * 0.82, r * 0.9);
    ctx.lineTo(0, r * 0.35);
    ctx.lineTo(-r * 0.82, r * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Crisp compass N indicator
    ctx.fillStyle = 'rgba(246, 242, 233, 0.75)';
    ctx.font = `700 ${compact ? 8 : 9}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('N', size / 2, compact ? 9 : 11);
  }, [data, size, compact]);

  return (
    <div
      className="pointer-events-none overflow-hidden rounded-xl border border-white/20 shadow-xl"
      style={{ backgroundColor: 'rgba(14, 25, 35, 0.92)', width: size + 2 }}
      aria-label={`Radar minimap. Objective: ${activeZoneName}, ${activeZoneDistM} meters away.`}
    >
      <canvas
        ref={canvasRef}
        className="block"
        style={{ width: size, height: size }}
      />
      <div className="flex items-center justify-between gap-1.5 border-t border-white/12 px-2 py-1 text-[10px] leading-tight text-[#d8e6ef]">
        <span className="truncate font-semibold">
          {activeZoneIndex + 1}/{totalZones} {activeZoneName}
        </span>
        {activeZoneDistM > 4 && (
          <span className="font-mono-num shrink-0 font-bold text-[#f0b24a]">
            {activeZoneDistM}m
          </span>
        )}
      </div>
    </div>
  );
}
