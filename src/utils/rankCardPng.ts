import type { Mission, UserProgress } from '../types/hl7';
import { getAccuracyPct, getRankForXp, getRankProgressPct } from './progress';
import { getReadinessBadges, getTrackSummaries } from './shareSummary';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Renders a crisp 1200x760 PNG credential badge card with the user's rank,
 * metrics, track progress, and subtle bottom-right host watermark.
 */
export function renderRankCardPng(
  progress: UserProgress,
  missions: Mission[],
  watermarkHost: string
): string {
  const width = 1200;
  const height = 880;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const rank = getRankForXp(progress.xp);
  const rankPct = getRankProgressPct(progress.xp);
  const accuracy = progress.totalAttempts > 0 ? `${getAccuracyPct(progress)}%` : '—';
  const tracks = getTrackSummaries(missions, progress.completedMissionIds);
  const completedCount = progress.completedMissionIds.length;
  const totalCount = missions.length;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0F1726');
  bg.addColorStop(0.55, '#0C121D');
  bg.addColorStop(1, '#0A1A1E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Outer frame border
  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 28);
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top edge glow accent
  const topGlow = ctx.createLinearGradient(120, 28, width - 120, 28);
  topGlow.addColorStop(0, 'rgba(34,211,238,0)');
  topGlow.addColorStop(0.5, 'rgba(34,211,238,0.8)');
  topGlow.addColorStop(1, 'rgba(34,211,238,0)');
  ctx.strokeStyle = topGlow;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(120, 28);
  ctx.lineTo(width - 120, 28);
  ctx.stroke();

  // Brand emblem box
  drawRoundedRect(ctx, 76, 76, 68, 68, 18);
  ctx.fillStyle = 'rgba(6, 182, 212, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Pulse glyph
  ctx.strokeStyle = '#67E8F9';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(92, 110);
  ctx.lineTo(102, 110);
  ctx.lineTo(108, 93);
  ctx.lineTo(116, 127);
  ctx.lineTo(123, 104);
  ctx.lineTo(129, 110);
  ctx.lineTo(132, 110);
  ctx.stroke();

  // Brand title
  ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#F1F5F9';
  ctx.fillText('HL7', 164, 106);
  const hl7Width = ctx.measureText('HL7 ').width;
  ctx.fillStyle = '#22D3EE';
  ctx.fillText('LiveLab', 164 + hl7Width, 106);

  ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('Clinical Interface Credential', 164, 136);

  // Missions cleared top-right
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillStyle = '#6EE7B7';
  ctx.textAlign = 'right';
  ctx.fillText(`${completedCount}/${totalCount} cleared`, width - 76, 118);
  ctx.textAlign = 'left';

  // Optional learner name right-aligned above progress bar or under credential subtitle
  const cleanName = (progress.displayName ?? '').trim();

  // Rank label + title
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillStyle = '#22D3EE';
  ctx.fillText(
    cleanName
      ? `${cleanName} · Analyst Rank L${rank.level}`
      : `Analyst Rank · Level ${rank.level}`,
    76,
    224
  );

  ctx.font = '700 54px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(rank.title, 76, 286);

  // Rank progress bar
  const barX = 76;
  const barY = 316;
  const barW = width - 310;
  const barH = 14;
  drawRoundedRect(ctx, barX, barY, barW, barH, 7);
  ctx.fillStyle = '#1E293B';
  ctx.fill();

  const fillW = Math.max(0, Math.round((barW * rankPct) / 100));
  if (fillW > 0) {
    drawRoundedRect(ctx, barX, barY, Math.max(fillW, 14), barH, 7);
    const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    barGrad.addColorStop(0, '#22D3EE');
    barGrad.addColorStop(1, '#34D399');
    ctx.fillStyle = barGrad;
    ctx.fill();
  }

  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillStyle = '#CBD5E1';
  ctx.textAlign = 'right';
  ctx.fillText(
    rank.nextTitle ? `${rankPct}% to L${rank.level + 1}` : 'Max Rank',
    width - 76,
    330
  );
  ctx.textAlign = 'left';

  // 3-Column Metrics Panel
  const metricsY = 374;
  const metricsH = 118;
  drawRoundedRect(ctx, 76, metricsY, width - 152, metricsH, 20);
  ctx.fillStyle = 'rgba(10, 14, 22, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.95)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const colW = (width - 152) / 3;
  const cols = [
    { value: `${progress.xp}`, label: 'Total XP', color: '#F1F5F9' },
    { value: `${progress.streak}d`, label: 'Streak', color: '#FCD34D' },
    { value: accuracy, label: 'Accuracy', color: '#6EE7B7' },
  ];

  cols.forEach((col, i) => {
    const cx = 76 + colW * i + colW / 2;
    if (i > 0) {
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.9)';
      ctx.beginPath();
      ctx.moveTo(76 + colW * i, metricsY + 22);
      ctx.lineTo(76 + colW * i, metricsY + metricsH - 22);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.font = '700 38px "JetBrains Mono", monospace';
    ctx.fillStyle = col.color;
    ctx.fillText(col.value, cx, metricsY + 60);
    ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(col.label, cx, metricsY + 92);
  });
  ctx.textAlign = 'left';

  // Track Progress Bars (5 tracks)
  let ty = 528;
  tracks.forEach((track) => {
    const pct = track.total > 0 ? Math.round((track.done / track.total) * 100) : 0;
    ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#E2E8F0';
    ctx.fillText(track.label, 76, ty);

    ctx.textAlign = 'right';
    ctx.font = '600 19px "JetBrains Mono", monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(`${track.done}/${track.total}`, width - 76, ty);
    ctx.textAlign = 'left';

    const tBarY = ty + 12;
    const tBarW = width - 152;
    drawRoundedRect(ctx, 76, tBarY, tBarW, 9, 5);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fill();

    if (pct > 0) {
      drawRoundedRect(ctx, 76, tBarY, Math.max(Math.round((tBarW * pct) / 100), 9), 9, 5);
      ctx.fillStyle = track.done === track.total ? '#34D399' : '#22D3EE';
      ctx.fill();
    }

    ty += 48;
  });

  // Readiness Badges row
  const readiness = getReadinessBadges(missions, progress.completedMissionIds);
  let bx = 76;
  const by = 770;
  readiness.forEach((badge) => {
    const label = `${badge.label} ${badge.done}/${badge.total}`;
    ctx.font = '600 16px "JetBrains Mono", monospace';
    const bw = ctx.measureText(label).width + 32;
    drawRoundedRect(ctx, bx, by, bw, 34, 8);
    ctx.fillStyle = badge.earned ? 'rgba(16, 185, 129, 0.16)' : 'rgba(15, 23, 42, 0.8)';
    ctx.fill();
    ctx.strokeStyle = badge.earned ? 'rgba(52, 211, 153, 0.6)' : 'rgba(51, 65, 85, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = badge.earned ? '#A7F3D0' : '#94A3B8';
    ctx.fillText(label, bx + 16, by + 22);
    bx += bw + 12;
  });

  // Bottom-left optional pager count + bottom-right clean URL watermark
  ctx.font = '500 16px "JetBrains Mono", monospace';
  if ((progress.dailyPagerClears ?? 0) > 0) {
    ctx.fillStyle = '#FCD34D';
    ctx.fillText(`On-Call Pager drills cleared: ${progress.dailyPagerClears}`, 76, height - 42);
  }

  if (watermarkHost) {
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.fillText(watermarkHost, width - 76, height - 42);
    ctx.textAlign = 'left';
  }

  return canvas.toDataURL('image/png');
}

export function downloadRankCardPng(
  progress: UserProgress,
  missions: Mission[],
  watermarkHost: string
): boolean {
  const dataUrl = renderRankCardPng(progress, missions, watermarkHost);
  if (!dataUrl) return false;
  const rank = getRankForXp(progress.xp);
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `hl7-livelab-rank-l${rank.level}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
