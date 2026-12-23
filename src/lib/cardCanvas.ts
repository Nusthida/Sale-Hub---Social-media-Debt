import type { UserAccount } from '../types/models';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Renders the exact 16:9 Social Media Club Member Card onto a 1600x900 Canvas
 * and downloads it as a crisp PNG file.
 */
export async function downloadSocialCardPng(user: UserAccount): Promise<void> {
  await document.fonts.ready;

  const W = 1600;
  const H = 900;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Background (Custom uploaded image or default gradient mesh)
  if (user.card_bg_url) {
    const bgImg = await loadImage(user.card_bg_url);
    if (bgImg) {
      const scale = Math.max(W / bgImg.width, H / bgImg.height);
      const sw = bgImg.width * scale;
      const sh = bgImg.height * scale;
      ctx.drawImage(bgImg, (W - sw) / 2, (H - sh) / 2, sw, sh);
    }
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#F68B1F');
    g.addColorStop(0.24, '#FFB347');
    g.addColorStop(0.56, '#00B4DB');
    g.addColorStop(0.84, '#002D63');
    g.addColorStop(1, '#001B44');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Subtle glass inner frame
    const fx = W * 0.045;
    const fy = H * 0.045;
    const fw = W * 0.91;
    const fh = H * 0.91;
    ctx.save();
    roundRect(ctx, fx, fy, fw, fh, 44);
    const glass = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
    glass.addColorStop(0, 'rgba(255,255,255,0.88)');
    glass.addColorStop(0.55, 'rgba(226,240,255,0.78)');
    glass.addColorStop(1, 'rgba(205,228,255,0.72)');
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.stroke();
    ctx.clip();

    // Top White Header Strip
    ctx.fillStyle = 'rgba(255,255,255,0.97)';
    ctx.fillRect(fx, fy, fw, fh * 0.225);

    // Wordmark
    ctx.font = '800 84px Prompt, sans-serif';
    ctx.textBaseline = 'middle';
    const hy = fy + fh * 0.1125;
    ctx.fillStyle = '#0066FF';
    ctx.fillText('t', fx + 78, hy);
    ctx.fillStyle = '#F68B1F';
    ctx.fillText('t', fx + 114, hy);
    ctx.fillStyle = '#002D63';
    ctx.fillText('b', fx + 150, hy);

    // Divider
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(fx + 228, hy - 34, 3, 68);

    // Header Title
    ctx.font = '700 50px Prompt, sans-serif';
    ctx.fillStyle = '#002D63';
    ctx.fillText('Social Media Club Member Card', fx + 260, hy + 2);

    // Accent Strip
    const acc = ctx.createLinearGradient(fx, 0, fx + fw, 0);
    acc.addColorStop(0, '#F68B1F');
    acc.addColorStop(0.25, '#FFB347');
    acc.addColorStop(0.55, '#002D63');
    acc.addColorStop(1, '#0066FF');
    ctx.fillStyle = acc;
    ctx.fillRect(fx, fy + fh * 0.225, fw, fh * 0.025);

    ctx.restore();
  }

  // 2. Profile Image
  const px = W * 0.068;
  const py = H * 0.31;
  const pw = W * 0.205;
  const ph = H * 0.455;
  ctx.save();
  roundRect(ctx, px - 8, py - 8, pw + 16, ph + 16, 36);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  const avatarImg = await loadImage(user.avatar_url);
  ctx.save();
  roundRect(ctx, px, py, pw, ph, 28);
  ctx.clip();
  if (avatarImg) {
    const scale = Math.max(pw / avatarImg.width, ph / avatarImg.height);
    const sw = avatarImg.width * scale;
    const sh = avatarImg.height * scale;
    ctx.drawImage(avatarImg, px + (pw - sw) / 2, py + (ph - sh) / 2, sw, sh);
  } else {
    ctx.fillStyle = '#002D63';
    ctx.fillRect(px, py, pw, ph);
  }
  ctx.restore();

  // Certified Badge
  const bx = W * 0.088;
  const by = H * 0.675;
  const bw = W * 0.165;
  const bh = 78;
  roundRect(ctx, bx, by, bw, bh, 39);
  ctx.fillStyle = '#002D63';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#F68B1F';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '700 20px Prompt, sans-serif';
  ctx.fillStyle = '#FDBA74';
  ctx.fillText('CERTIFIED', bx + bw / 2, by + 30);
  ctx.font = '600 18px Prompt, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Social Media 2026', bx + bw / 2, by + 56);

  // 3. Employee Details
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const tx = W * 0.315;
  ctx.font = '700 66px Prompt, sans-serif';
  ctx.fillStyle = '#003366';
  ctx.fillText(user.card_display_name || `${user.first_name} ${user.last_name}`, tx, H * 0.285);

  ctx.font = '600 34px Prompt, sans-serif';
  ctx.fillStyle = '#D97736';
  ctx.fillText(user.position_th || user.position_code, tx, H * 0.388);

  if (!user.card_bg_url) {
    ctx.fillStyle = 'rgba(0,45,99,0.35)';
    ctx.fillRect(tx, H * 0.455, W * 0.61, 2);
  }

  const infoRows: Array<[string, string]> = [
    ['รหัสพนักงาน', user.emp_id],
    ['Member ID', user.member_id || '-'],
    ['สำนักงานเขต', user.zone || user.branch_name],
    ['วันหมดอายุ', '1 มกราคม 2569 - 31 ธันวาคม 2569'],
  ];

  infoRows.forEach(([label, val], i) => {
    const ry = H * (0.482 + i * 0.044);
    ctx.font = '700 28px Prompt, sans-serif';
    ctx.fillStyle = '#003366';
    ctx.fillText(`${label} :  ${val}`, tx, ry);
  });

  // 4. Navy Ribbon
  if (!user.card_bg_url) {
    ctx.fillStyle = '#002D63';
    ctx.fillRect(W * 0.295, H * 0.675, W * 0.66, H * 0.072);
    ctx.font = '700 30px Prompt, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'middle';
    ctx.fillText('Authorized Social Channels', W * 0.315, H * 0.711);
  }

  // 5. Social Capsules
  const pillY = H * 0.77;
  const pillH = H * 0.135;
  const pillW = W * 0.305;
  const pills = [
    { label: 'ชื่อช่อง Facebook', val: user.fb_channel || '-', bg: '#1877F2', tag: 'f', x: W * 0.30 },
    { label: 'ชื่อช่อง TikTok', val: user.tiktok_channel || '-', bg: '#0F172A', tag: 'TT', x: W * 0.625 },
  ];

  for (const pill of pills) {
    roundRect(ctx, pill.x, pillY, pillW, pillH, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fill();

    // Icon circle
    ctx.beginPath();
    ctx.arc(pill.x + 56, pillY + pillH / 2, 34, 0, Math.PI * 2);
    ctx.fillStyle = pill.bg;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 32px Prompt, sans-serif';
    ctx.fillText(pill.tag, pill.x + 56, pillY + pillH / 2 + 2);

    // Channel text
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#475569';
    ctx.font = '600 20px Prompt, sans-serif';
    ctx.fillText(pill.label, pill.x + 108, pillY + 26);

    ctx.fillStyle = '#003366';
    ctx.font = '700 26px Prompt, sans-serif';
    ctx.fillText(pill.val.slice(0, 24), pill.x + 108, pillY + 58);
  }

  // Trigger download
  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `social-card-${user.emp_id}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
