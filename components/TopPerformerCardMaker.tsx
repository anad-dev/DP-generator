"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  Transform, RenderOpts, AWARD_TYPES, MONTHS, WEEKS, COLOR_PRESETS,
  rrect, drawPhoto, autoFit, shade, wrapAwardText, renderProfilePic, renderLandscapeCard,
  Sec, Sep, Inp, Lbl, SlRow
} from "./TopPerformerShared";

// ─── Canvas Renderers ─────────────────────────────────────────────────────────

function tModernStack(ctx: CanvasRenderingContext2D, W: number, H: number, o: RenderOpts) {
  const { photo, logoImg, tf, name, role, awardType, periodLabel, tagline, orgName, primary, secondary, bg, txt } = o;
  const light = txt !== "#ffffff";

  // 1. Clean Background with Subtle Ambient Top Glow
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const grad1 = ctx.createLinearGradient(0, 0, 0, H);
  grad1.addColorStop(0, primary + "0d"); // 5% opacity primary glow
  grad1.addColorStop(1, primary + "00");
  ctx.fillStyle = grad1;
  ctx.fillRect(0, 0, W, H);

  const cX = W / 2;
  const ratioVal = W / H;
  const isLandscape = ratioVal > 1.1;
  const isPortraitStory = ratioVal < 0.6;

  // 1. Logo size & Y offset (aspect-ratio aware)
  let logoY = H * 0.06;
  let lw = Math.round(W * 0.24);

  if (isLandscape) {
    logoY = H * 0.05;
    lw = Math.round(W * 0.16);
  } else if (isPortraitStory) {
    logoY = H * 0.08;
    lw = Math.round(W * 0.26);
  }

  // Calculate actual logo height
  let logoH = 0;
  if (logoImg) {
    ctx.save();
    const lh = logoImg.naturalHeight * (lw / logoImg.naturalWidth);
    ctx.drawImage(logoImg, cX - lw / 2, logoY, lw, lh);
    ctx.restore();
    logoH = lh;
  } else if (orgName) {
    ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "top";
    const fsz = Math.round(W * 0.024);
    ctx.font = `800 ${fsz}px Inter,system-ui`;
    ctx.fillStyle = primary;
    ctx.fillText(orgName.toUpperCase(), cX, logoY);
    ctx.restore();
    logoH = fsz;
  }

  // 2. Profile Picture Radius (aspect-ratio aware)
  const pR = isLandscape ? Math.round(H * 0.15) : Math.round(W * 0.13);

  // 3. Main Card Spacing & Sizing
  const cardW = W * 0.82;

  // Position cardY such that the top curve of the profile photo starts below the logo
  const baseMargin = isLandscape ? Math.round(H * 0.04) : Math.round(H * 0.05);
  const cardY = logoY + logoH + pR + baseMargin;
  const pCy = cardY;

  // Dynamically set card height for a well-proportioned layout
  let cardH = H * 0.48;
  if (isLandscape) cardH = H * 0.50;
  if (isPortraitStory) cardH = H * 0.52;

  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.04)"; // Premium ultra-soft shadow
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  rrect(ctx, cX - cardW / 2, cardY, cardW, cardH, 24); // Modern subtle corner radius
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  // Clean, thin border
  ctx.strokeStyle = "rgba(15, 23, 42, 0.06)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // 4. Profile Picture
  ctx.save();
  ctx.beginPath(); ctx.arc(cX, pCy, pR + 5, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(15, 23, 42, 0.04)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fill();
  ctx.restore();

  drawPhoto(ctx, photo, cX, pCy, pR, pR, tf, "circle");

  // 5. Typography Content
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "top";

  const nameY = cardY + pR + 24;
  const nFsz = autoFit(ctx, name || "Your Name", cardW * 0.8, Math.round(W * 0.055), 24);
  ctx.font = `700 ${nFsz}px Inter,system-ui`;
  ctx.fillStyle = "#0f172a";
  ctx.fillText(name || "Your Name", cX, nameY);

  const roleY = nameY + nFsz + 6;
  ctx.font = `500 ${Math.round(W * 0.018)}px Inter,system-ui`;
  ctx.fillStyle = "#64748b"; // Clean Slate gray for secondary typography
  ctx.fillText((role || "Department · Role").toUpperCase(), cX, roleY);

  // Award Type
  if (awardType) {
    const awardY = roleY + 36;
    ctx.textBaseline = "middle";
    const { lines: aLines, sz: aFsz } = wrapAwardText(ctx, awardType, cardW * 0.8, Math.round(W * 0.042));
    ctx.font = `800 ${aFsz}px Inter,system-ui`;
    ctx.fillStyle = primary;

    const totalHAward = aLines.length * (aFsz + 8);
    const startY = awardY + (aFsz / 2);
    aLines.forEach((line, i) => {
      ctx.fillText(line, cX, startY + i * (aFsz + 8));
    });

    // Period Label Pill Badge
    if (periodLabel) {
      ctx.textBaseline = "middle";
      const pY = startY + totalHAward + 16;
      ctx.font = `600 ${Math.round(W * 0.016)}px Inter,system-ui`;
      const pW = ctx.measureText(periodLabel).width + 24;
      const pH = Math.round(W * 0.032);

      ctx.beginPath();
      rrect(ctx, cX - pW / 2, pY - pH / 2, pW, pH, pH / 2);
      ctx.fillStyle = primary + "0d"; // 5% opacity fill
      ctx.fill();

      ctx.strokeStyle = primary + "20"; // Subtle border
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = primary;
      ctx.fillText(periodLabel, cX, pY);
    }
  }

  ctx.restore();

  // Tagline
  if (tagline) {
    ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    const tY = cardY + cardH - 20;
    const { lines: tLines, sz: tFsz } = wrapAwardText(ctx, tagline, cardW * 0.8, Math.round(W * 0.02));
    ctx.font = `400 ${tFsz}px Inter,system-ui`;
    ctx.fillStyle = "#94a3b8";

    // Draw from bottom up
    const lineHeight = tFsz + 6;
    tLines.reverse().forEach((line, i) => {
      ctx.fillText(line, cX, tY - i * lineHeight);
    });
    ctx.restore();
  }
}

function tMinimalSplit(ctx: CanvasRenderingContext2D, W: number, H: number, o: RenderOpts) {
  const { photo, logoImg, tf, name, role, awardType, periodLabel, tagline, orgName, primary, secondary, bg, txt } = o;
  const light = txt !== "#ffffff";

  // 1. Clean Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2. Card Proportions (maximize space usage, perfectly centered on all ratios)
  const cardW = W * 0.90;
  const cardH = H * 0.88;
  const cX = (W - cardW) / 2;
  const cY = (H - cardH) / 2;
  const rad = 24; // Modern subtle corner radius

  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.04)"; // Premium ultra-soft shadow
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  rrect(ctx, cX, cY, cardW, cardH, rad);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  // Clean border
  ctx.strokeStyle = "rgba(15, 23, 42, 0.06)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // 3. Clip Content to Rounded Card for Split Background
  ctx.save();
  rrect(ctx, cX, cY, cardW, cardH, rad);
  ctx.clip();

  // Left Band Fill (using clean primary-secondary gradient)
  const splitW = cardW * 0.35;
  const grad = ctx.createLinearGradient(cX, cY, cX + splitW, cY + cardH);
  grad.addColorStop(0, primary);
  grad.addColorStop(1, secondary || primary);
  ctx.fillStyle = grad;
  ctx.fillRect(cX, cY, splitW, cardH);
  ctx.restore();

  const leftCenter = cX + splitW / 2;

  // 4. Left Band Content (vertically centered as a group to eliminate vacant space)
  let logoH = 0;
  const lw = Math.round(W * 0.13); // logo width
  if (logoImg) {
    logoH = logoImg.naturalHeight * (lw / logoImg.naturalWidth);
  } else if (orgName) {
    logoH = Math.round(W * 0.022);
  }

  const pR = Math.round(Math.min(W, H) * 0.11); // Sleek profile picture radius
  const periodH = periodLabel ? Math.round(W * 0.032) : 0;

  const gapLogoToPhoto = Math.round(H * 0.05);
  const gapPhotoToPeriod = periodLabel ? 24 : 0;

  const totalLeftH = logoH + gapLogoToPhoto + (pR * 2) + gapPhotoToPeriod + periodH;
  const leftStartY = cY + (cardH - totalLeftH) / 2;

  // Render Logo / Org Name
  if (logoImg) {
    ctx.save();
    ctx.drawImage(logoImg, leftCenter - lw / 2, leftStartY, lw, logoH);
    ctx.restore();
  } else if (orgName) {
    ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.font = `800 ${logoH}px Inter,system-ui`;
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillText(orgName.toUpperCase(), leftCenter, leftStartY);
    ctx.restore();
  }

  // Render Profile Picture
  const pCy = leftStartY + logoH + gapLogoToPhoto + pR;
  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.06)";
  ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.arc(leftCenter, pCy, pR + 4, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  drawPhoto(ctx, photo, leftCenter, pCy, pR, pR, tf, "circle");

  // Render Period Label Pill Badge
  if (periodLabel) {
    ctx.save();
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    const pY = pCy + pR + gapPhotoToPeriod + periodH / 2;
    ctx.font = `600 ${Math.round(W * 0.016)}px Inter,system-ui`;
    const pW = ctx.measureText(periodLabel).width + 24;
    const pH = periodH;

    ctx.beginPath();
    rrect(ctx, leftCenter - pW / 2, pY - pH / 2, pW, pH, pH / 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.fillText(periodLabel, leftCenter, pY);
    ctx.restore();
  }

  // 5. Right Side Content Layout (vertically centered as a group to eliminate vacant space)
  const rightStart = cX + splitW + W * 0.045;
  const rightMaxW = cardW - splitW - W * 0.08;

  // Pre-calculate heights
  // Wrap Award Type
  const { lines: aLines, sz: aFsz } = wrapAwardText(ctx, awardType, rightMaxW, Math.round(W * 0.038));
  const totalHAward = aLines.length * (aFsz + 6);

  // Wrap Name
  const nFsz = autoFit(ctx, name || "Your Name", rightMaxW, Math.round(W * 0.042), 20);
  const totalHName = nFsz;

  // Role
  const roleFsz = Math.round(W * 0.018);
  const totalHRole = roleFsz;

  // Wrap Tagline
  let tLines: string[] = [];
  let tFsz = 0;
  let totalHTagline = 0;
  if (tagline) {
    const wrapped = wrapAwardText(ctx, tagline, rightMaxW, Math.round(W * 0.02));
    tLines = wrapped.lines;
    tFsz = wrapped.sz;
    totalHTagline = tLines.length * (tFsz + 6);
  }

  const gapAwardToName = 20;
  const gapNameToRole = 8;
  const gapRoleToTagline = tagline ? 44 : 0;

  const totalRightH = totalHAward + gapAwardToName + totalHName + gapNameToRole + totalHRole + gapRoleToTagline + totalHTagline;
  const startY = cY + (cardH - totalRightH) / 2;

  // Render Award Type
  ctx.save(); ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillStyle = primary;
  ctx.font = `800 ${aFsz}px Inter,system-ui`;
  aLines.forEach((line, i) => {
    ctx.fillText(line, rightStart, startY + i * (aFsz + 6));
  });
  ctx.restore();

  // Render Name
  const nameY = startY + totalHAward + gapAwardToName;
  ctx.save(); ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillStyle = "#0f172a";
  ctx.font = `700 ${nFsz}px Inter,system-ui`;
  ctx.fillText(name || "Your Name", rightStart, nameY);
  ctx.restore();

  // Render Role
  const roleY = nameY + nFsz + gapNameToRole;
  ctx.save(); ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillStyle = "#64748b";
  ctx.font = `500 ${roleFsz}px Inter,system-ui`;
  ctx.fillText((role || "Department · Role").toUpperCase(), rightStart, roleY);
  ctx.restore();

  // Render Tagline
  if (tagline) {
    const taglineY = roleY + roleFsz + gapRoleToTagline;
    ctx.save(); ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.font = `400 ${tFsz}px Inter,system-ui`;
    ctx.fillStyle = "#94a3b8";
    tLines.forEach((line, i) => {
      ctx.fillText(line, rightStart, taglineY + i * (tFsz + 6));
    });
    ctx.restore();
  }
}

function tGlowFrame(ctx: CanvasRenderingContext2D, W: number, H: number, o: RenderOpts) {
  const { photo, logoImg, tf, name, role, awardType, periodLabel, tagline, orgName, primary, secondary, bg, txt } = o;
  const light = txt !== "#ffffff";

  // 1. Clean Dark Background
  ctx.fillStyle = "#0c0d14"; // Deep professional dark base
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient radial glow in the background
  ctx.save();
  const bgGlow = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, W * 0.7);
  bgGlow.addColorStop(0, primary + "12"); // Very soft 7% ambient glow
  bgGlow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // 2. Card Proportions (perfectly centered, maximizing area)
  const cardW = W * 0.82;
  const cardH = H * 0.80;
  const cX = W / 2;
  const cardY = (H - cardH) / 2;
  const rad = 24;

  // Solid dark professional card with clean border and soft shadow
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  rrect(ctx, cX - cardW / 2, cardY, cardW, cardH, rad);
  ctx.fillStyle = "#0f111a"; // Dark card background
  ctx.fill();

  // Clean, thin glowing border
  ctx.strokeStyle = primary + "aa"; // Subtle colored border
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // 3. Logo / Org Name Calculation
  let logoH = 0;
  const lw = Math.round(W * 0.22);
  if (logoImg) {
    logoH = logoImg.naturalHeight * (lw / logoImg.naturalWidth);
  } else if (orgName) {
    logoH = Math.round(W * 0.035);
  }

  // 4. Dimensions & Spacings
  const pR = Math.round(Math.min(W, H) * 0.17); // Classic circle profile picture radius
  const periodH = periodLabel ? Math.round(W * 0.032) : 0;

  const gap1 = Math.round(H * 0.015); // logo to photo
  const gap2 = 24; // photo to name
  const gap3 = 6;  // name to role
  const gap4 = 24; // role to award
  const gap5 = 16; // award to period

  // Pre-calculate typography heights
  const rightMaxW = cardW * 0.85;

  // Wrap Award Type
  const { lines: aLines, sz: aFsz } = wrapAwardText(ctx, awardType, rightMaxW, Math.round(W * 0.042));
  const totalHAward = aLines.length * (aFsz + 6);

  // Wrap Name
  const nFsz = autoFit(ctx, name || "Your Name", rightMaxW, Math.round(W * 0.045), 20);

  // Wrap Tagline
  let tLines: string[] = [];
  let tFsz = 0;
  let totalHTagline = 0;
  if (tagline) {
    const wrapped = wrapAwardText(ctx, tagline, rightMaxW, Math.round(W * 0.02));
    tLines = wrapped.lines;
    tFsz = wrapped.sz;
    totalHTagline = tLines.length * (tFsz + 6);
  }
  const gap6 = tagline ? 32 : 0;

  const totalContentH = logoH + gap1 + (pR * 2) + gap2 + nFsz + gap3 + Math.round(W * 0.018) + gap4 + totalHAward + (periodLabel ? gap5 + periodH : 0) + (tagline ? gap6 + totalHTagline : 0);
  const startY = cardY + (cardH - totalContentH) / 2;

  // Render Logo
  const logoY = startY;
  if (logoImg) {
    ctx.save();
    ctx.drawImage(logoImg, cX - lw / 2, logoY, lw, logoH);
    ctx.restore();
  } else if (orgName) {
    ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.font = `800 ${logoH}px Inter,system-ui`;
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.fillText(orgName.toUpperCase(), cX, logoY);
    ctx.restore();
  }

  // Render Profile Photo (Classic circle with elegant colored ring)
  const pCy = logoY + logoH + gap1 + pR;
  ctx.save();
  ctx.beginPath(); ctx.arc(cX, pCy, pR + 4, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(0, 0, 0, 0.15)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fill();

  ctx.strokeStyle = primary;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  drawPhoto(ctx, photo, cX, pCy, pR, pR, tf, "circle");

  // Render Name
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.fillStyle = "#ffffff";
  const nameY = pCy + pR + gap2;
  ctx.font = `700 ${nFsz}px Inter,system-ui`;
  ctx.fillText(name || "Your Name", cX, nameY);
  ctx.restore();

  // Render Role
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "top";
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)"; // Neutral gray for secondary info
  const roleY = nameY + nFsz + gap3;
  ctx.font = `600 ${Math.round(W * 0.018)}px Inter,system-ui`;
  ctx.fillText((role || "Department · Role").toUpperCase(), cX, roleY);
  ctx.restore();

  // Render Award Type (Crisp, solid text color for professionalism)
  const awardY = roleY + Math.round(W * 0.018) + gap4;
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "top";
  ctx.fillStyle = primary;
  ctx.font = `800 ${aFsz}px Inter,system-ui`;
  aLines.forEach((line, i) => {
    ctx.fillText(line, cX, awardY + i * (aFsz + 6));
  });
  ctx.restore();

  // Render Period Pill Badge
  let periodBadgeBottomY = awardY + totalHAward;
  if (periodLabel) {
    const pY = awardY + totalHAward + gap5 + periodH / 2;
    ctx.save();
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.font = `600 ${Math.round(W * 0.016)}px Inter,system-ui`;
    const pW = ctx.measureText(periodLabel).width + 24;
    const pH = periodH;

    ctx.beginPath();
    rrect(ctx, cX - pW / 2, pY - pH / 2, pW, pH, pH / 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.fillText(periodLabel, cX, pY);
    ctx.restore();
    periodBadgeBottomY = pY + pH / 2;
  }

  // Render Tagline
  if (tagline) {
    const taglineY = periodBadgeBottomY + gap6;
    ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.font = `400 ${tFsz}px Inter,system-ui`;
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    tLines.forEach((line, i) => {
      ctx.fillText(line, cX, taglineY + i * (tFsz + 6));
    });
    ctx.restore();
  }
}

function tElegantClassic(ctx: CanvasRenderingContext2D, W: number, H: number, o: RenderOpts) {
  const { photo, logoImg, tf, name, role, awardType, periodLabel, tagline, orgName, primary, secondary, bg, txt } = o;
  const light = txt !== "#ffffff";
  ctx.fillStyle = "#f6f7fb"; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.fillStyle = primary + "1a";
  for (let x = 20; x < W; x += 20) for (let y = 20; y < H; y += 20) {
    ctx.beginPath(); ctx.arc(x, y, 1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  const cX = W / 2, cardW = W * 0.78, cardH = H * 0.68;
  const cardY = H * 0.16;
  const rad = Math.min(W, H) * 0.03;
  const leftMargin = cX - cardW / 2 + W * 0.06;

  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.05)"; ctx.shadowBlur = 28;
  rrect(ctx, cX - cardW / 2, cardY, cardW, cardH, rad); ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.08)"; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();

  // Render Centered Logo / Org Name (increased size)
  let logoH = 0;
  const lw = Math.round(W * 0.22);
  const logoY = cardY + cardH * 0.08;
  if (logoImg) {
    ctx.save();
    logoH = logoImg.naturalHeight * (lw / logoImg.naturalWidth);
    ctx.drawImage(logoImg, cX - lw / 2, logoY, lw, logoH);
    ctx.restore();
  } else if (orgName) {
    ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "top";
    logoH = Math.round(W * 0.024);
    ctx.font = `800 ${logoH}px Inter,system-ui`;
    ctx.fillStyle = "rgba(17,24,39,0.7)";
    ctx.fillText(orgName.toUpperCase(), cX, logoY);
    ctx.restore();
  }

  // Month moved to bottom of main content

  const pR = Math.min(W, H) * 0.12;
  const pCx = cX + cardW / 2 - W * 0.19; // Shifted slightly left (from 0.11 to 0.15)
  const pCy = cardY + cardH * 0.53; // Moved main contents downwards

  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.15)"; ctx.shadowBlur = 24;
  ctx.beginPath(); ctx.arc(pCx, pCy, pR + 6, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.restore();
  drawPhoto(ctx, photo, pCx, pCy, pR, pR, tf, "circle");
  ctx.save(); ctx.strokeStyle = primary; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(pCx, pCy, pR + 6, 0, Math.PI * 2); ctx.stroke(); ctx.restore();

  ctx.save(); ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillStyle = primary;
  const { lines: aLines, sz: aFsz } = wrapAwardText(ctx, awardType.toUpperCase(), cardW * 0.48, Math.round(W * 0.046));
  ctx.font = `900 ${aFsz}px Inter,system-ui`; aLines.forEach((line, i) => ctx.fillText(line, leftMargin, cardY + cardH * 0.34 + i * (aFsz + 6))); ctx.restore();

  ctx.save(); ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillStyle = "#111827";
  const nFsz = autoFit(ctx, name || "Your Name", cardW * 0.48, Math.round(W * 0.045), 20);
  ctx.font = `700 ${nFsz}px Inter,system-ui`; ctx.fillText(name || "Your Name", leftMargin, pCy - 10);
  ctx.font = `400 ${Math.round(W * 0.022)}px Inter,system-ui`; ctx.fillStyle = "rgba(17,24,39,0.5)";
  ctx.fillText(role || "Department · Role", leftMargin, pCy - 10 + nFsz + 8); ctx.restore();

  // Render Month (Centered at the bottom of the card, premium character tracking)
  if (periodLabel) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.font = `700 ${Math.round(W * 0.018)}px Inter,system-ui`;
    ctx.fillStyle = primary;
    const trackingText = periodLabel.toUpperCase().split('').join(String.fromCharCode(8202));
    ctx.fillText(trackingText, cX, cardY + cardH - 70);
    ctx.restore();
  }

  if (tagline) {
    ctx.save(); ctx.textAlign = "center"; ctx.font = `400 ${Math.round(W * 0.021)}px Inter,system-ui`;
    ctx.fillStyle = light ? "rgba(0,0,0,0.4)" : "rgba(255,255,255,0.4)"; ctx.fillText(tagline, cX, H * 0.92); ctx.restore();
  }
}

// ─── Template Registry ────────────────────────────────────────────────────────

type TemplateId = "modern-stack" | "minimal-split" | "glow-frame" | "elegant-classic";

const TEMPLATES: { id: TemplateId; name: string; desc: string; emoji: string }[] = [
  { id: "modern-stack", name: "Modern Stack", desc: "Bold centered layout", emoji: "🎴" },
  { id: "minimal-split", name: "Minimal Split", desc: "Clean left-band design", emoji: "⬛" },
  { id: "glow-frame", name: "Glow Frame", desc: "Neon-lit dark card", emoji: "✨" },
  { id: "elegant-classic", name: "Elegant Classic", desc: "Clean asymmetric style", emoji: "🏅" },
];

function renderTemplate(id: TemplateId, canvas: HTMLCanvasElement, opts: RenderOpts, W: number, H: number) {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = true;
  (ctx as any).imageSmoothingQuality = "high";
  if (id === "modern-stack") tModernStack(ctx, W, H, opts);
  if (id === "minimal-split") tMinimalSplit(ctx, W, H, opts);
  if (id === "glow-frame") tGlowFrame(ctx, W, H, opts);
  if (id === "elegant-classic") tElegantClassic(ctx, W, H, opts);
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function TopPerformerCardMaker() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const photoRef = useRef<HTMLImageElement | null>(null);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [imgVersion, setImgVersion] = useState(0);
  const [tab, setTab] = useState<"template" | "content" | "style">("template");
  const [templateId, setTemplateId] = useState<TemplateId>("modern-stack");
  const [ratio, setRatio] = useState<"1:1" | "4:5" | "16:9" | "9:16">("1:1");

  const [awardType, setAwardType] = useState("Employee of the Month");
  const [periodType, setPeriodType] = useState<"week" | "month" | "year" | "custom">("month");
  const [periodLabel, setPeriodLabel] = useState(MONTHS[new Date().getMonth()]);
  const [name, setName] = useState("John Doe");
  const [role, setRole] = useState("Digital Marketing");
  const [tagline, setTagline] = useState("Thank you for your passion and impact!");
  const [orgName, setOrgName] = useState("TemplateStudio");
  const [tf, setTf] = useState<Transform>({ scale: 1, x: 0, y: 0, rotate: 0 });

  const [preset, setPreset] = useState(COLOR_PRESETS[0]);
  const [primary, setPrimary] = useState(COLOR_PRESETS[0].primary);
  const [secondary, setSecondary] = useState(COLOR_PRESETS[0].secondary);
  const [bg, setBg] = useState(COLOR_PRESETS[0].bg);
  const [txt, setTxt] = useState(COLOR_PRESETS[0].txt);

  useEffect(() => {
    const img = new Image(); img.src = "/Aibi_Primary Logo_Gradient.png";
    img.onload = () => setLogoImg(img);
  }, []);

  const opts: RenderOpts = { photo: photoRef.current, logoImg, tf, name, role, awardType, periodLabel, tagline, orgName, primary, secondary, bg, txt };

  const dimMap: Record<string, [number, number]> = {
    "1:1": [800, 800],
    "4:5": [800, 1000],
    "16:9": [1200, 675],
    "9:16": [1080, 1920]
  };
  const [targetW, targetH] = dimMap[ratio];

  const draw = useCallback(() => {
    if (!canvasRef.current) return;
    renderTemplate(templateId, canvasRef.current, opts, targetW, targetH);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId, logoImg, tf, name, role, awardType, periodLabel, tagline, orgName, primary, secondary, bg, txt, imgVersion, targetW, targetH]);

  useEffect(() => { draw(); }, [draw]);

  function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    const img = new Image();
    img.onload = () => { photoRef.current = img; setTf({ scale: 1, x: 0, y: 0, rotate: 0 }); setHasPhoto(true); setImgVersion(v => v + 1); };
    img.src = URL.createObjectURL(f);
  }

  function dl(filename: string, renderFn: (c: HTMLCanvasElement) => void) {
    const tmp = document.createElement("canvas");
    renderFn(tmp);
    const a = document.createElement("a");
    a.download = filename; a.href = tmp.toDataURL("image/png"); a.click();
  }

  function applyPreset(p: typeof COLOR_PRESETS[0]) {
    setPreset(p); setPrimary(p.primary); setSecondary(p.secondary); setBg(p.bg); setTxt(p.txt);
  }

  const slug = (name || "performer").replace(/\s+/g, "-").toLowerCase();
  const currentTemplate = TEMPLATES.find(t => t.id === templateId)!;

  // ── Shared style tokens ──
  const panel: React.CSSProperties = {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 16,
  };

  function Pill({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
    return (
      <button onClick={onClick} style={{
        padding: "4px 10px", borderRadius: 20, fontSize: 11, fontWeight: 500, cursor: "pointer",
        background: active ? primary : "rgba(255,255,255,0.05)",
        color: active ? "#fff" : "rgba(255,255,255,0.45)",
        border: "1px solid " + (active ? primary : "rgba(255,255,255,0.07)"),
        transition: "all .14s",
      }}>{label}</button>
    );
  }

  return (
    <div style={{ background: "linear-gradient(135deg, #0a0a14 0%, #0e0e1e 50%, #080810 100%)", minHeight: "100vh", color: "#fff", fontFamily: "'Inter',system-ui,sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }
        input[type=range] { -webkit-appearance: none; appearance: none; height: 3px; background: rgba(255,255,255,0.1); border-radius: 2px; outline: none; cursor: pointer; width: 100%; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 13px; height: 13px; border-radius: 50%; background: #fff; cursor: pointer; box-shadow: 0 0 6px rgba(255,255,255,0.35); }
        input[type=range]::-moz-range-thumb { width: 13px; height: 13px; border-radius: 50%; background: #fff; border: none; cursor: pointer; }
        select option { background: #12121e; color: #fff; }
        .tab-btn { padding: 7px 0; flex: 1; border-radius: 10px; font-size: 12px; font-weight: 600; cursor: pointer; transition: all .15s; border: none; font-family: inherit; }
        .tab-btn.active { background: rgba(255,255,255,0.12); color: #fff; }
        .tab-btn.inactive { background: transparent; color: rgba(255,255,255,0.35); }
        .tab-btn:hover { color: rgba(255,255,255,0.8); }
        .dl-btn { width: 100%; padding: 11px; border-radius: 12px; font-size: 13px; font-weight: 600; cursor: pointer; border: none; font-family: inherit; transition: all .2s; display: flex; align-items: center; justify-content: center; gap: 7px; }
        .dl-btn-secondary { padding: 10px; border-radius: 11px; font-size: 12px; font-weight: 600; cursor: pointer; border: 1px solid rgba(255,255,255,0.09); font-family: inherit; transition: all .2s; display: flex; align-items: center; justify-content: center; gap: 6px; background: rgba(255,255,255,0.04); color: rgba(255,255,255,0.65); }
        .dl-btn-secondary:hover { background: rgba(255,255,255,0.09); color: #fff; border-color: rgba(255,255,255,0.18); }
        .tmpl-card { display: flex; align-items: center; gap: 12px; padding: 11px 14px; border-radius: 12px; cursor: pointer; border: 1px solid transparent; transition: all .15s; font-family: inherit; text-align: left; width: 100%; }
        .tmpl-card.active { background: rgba(255,255,255,0.07); border-color: rgba(255,255,255,0.18); }
        .tmpl-card.inactive { background: transparent; color: rgba(255,255,255,0.5); }
        .tmpl-card:hover { background: rgba(255,255,255,0.06); color: #fff; border-color: rgba(255,255,255,0.12); }
        .field-inp { width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; padding: 9px 12px; color: #fff; font-size: 13px; outline: none; font-family: inherit; transition: border-color .15s; }
        .field-inp:focus { border-color: rgba(255,255,255,0.2); }
        .upload-zone { display: flex; align-items: center; justify-content: center; gap: 10px; border-radius: 12px; padding: 18px; cursor: pointer; border: 1.5px dashed rgba(255,255,255,0.1); background: rgba(255,255,255,0.02); color: rgba(255,255,255,0.4); font-size: 13px; font-weight: 500; transition: all .2s; font-family: inherit; width: 100%; }
        .upload-zone:hover { border-color: rgba(255,255,255,0.22); background: rgba(255,255,255,0.05); color: rgba(255,255,255,0.7); }
        .maker-layout { display: flex; gap: 16px; align-items: start; }
        .maker-sidebar { width: 290px; flex-shrink: 0; display: flex; flex-direction: column; gap: 8px; }
        .maker-preview { flex-grow: 1; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
        @media (max-width: 768px) {
          .maker-layout { flex-direction: column-reverse; align-items: stretch; }
          .maker-sidebar { width: 100%; }
        }
      `}</style>

      <div style={{ maxWidth: 1160, margin: "0 auto", padding: "32px 20px 60px" }}>

        {/* ── Header ── */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 100, padding: "4px 14px 4px 10px", marginBottom: 14 }}>
            <span style={{ fontSize: 14 }}>{currentTemplate.emoji}</span>
            <span style={{ fontSize: 11, fontWeight: 600, color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em", textTransform: "uppercase" }}>{currentTemplate.name}</span>
          </div>
          <h1 style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.6px", lineHeight: 1.15, background: "linear-gradient(135deg, #030303ff 30%, rgba(255,255,255,0.45))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Top Performer Card Maker
          </h1>
          <p style={{ fontSize: 14, color: "rgba(255,255,255,0.3)", marginTop: 8, fontWeight: 400 }}>Design and download professional award cards in seconds</p>
        </div>

        <div className="maker-layout">

          {/* ── Left Sidebar ── */}
          <div className="maker-sidebar">

            {/* Tab Nav */}
            <div style={{ ...panel, padding: 6, display: "flex", gap: 4 }}>
              {(["template", "content", "style"] as const).map(t => (
                <button key={t} className={`tab-btn ${tab === t ? "active" : "inactive"}`} onClick={() => setTab(t)}>
                  {t === "template" ? "Template" : t === "content" ? "Content" : "Style"}
                </button>
              ))}
            </div>

            {/* Tab Body */}
            <div style={{ ...panel, padding: 16 }}>

              {/* ── Template Tab ── */}
              {tab === "template" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <p style={{ fontSize: 10, letterSpacing: "0.15em", fontWeight: 700, color: "rgba(255,255,255,0.2)", textTransform: "uppercase", marginBottom: 4 }}>Aspect Ratio</p>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {(["1:1", "4:5", "16:9", "9:16"] as const).map(r => (
                        <Pill key={r} active={ratio === r} onClick={() => setRatio(r as any)} label={r === "1:1" ? "Square (1:1)" : r === "4:5" ? "Portrait (4:5)" : r === "16:9" ? "Landscape (16:9)" : "Story (9:16)"} />
                      ))}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <p style={{ fontSize: 10, letterSpacing: "0.15em", fontWeight: 700, color: "rgba(255,255,255,0.2)", textTransform: "uppercase", marginBottom: 8 }}>Choose a Layout</p>
                    {TEMPLATES.map(t => (
                      <button key={t.id} className={`tmpl-card ${templateId === t.id ? "active" : "inactive"}`} onClick={() => setTemplateId(t.id)}>
                        <span style={{ fontSize: 22, lineHeight: 1 }}>{t.emoji}</span>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: templateId === t.id ? "#fff" : "rgba(255,255,255,0.6)" }}>{t.name}</div>
                          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.28)", marginTop: 2 }}>{t.desc}</div>
                        </div>
                        {templateId === t.id && (
                          <span style={{ fontSize: 10, background: primary + "33", color: primary, borderRadius: 6, padding: "2px 8px", fontWeight: 700, border: `1px solid ${primary}44`, whiteSpace: "nowrap" }}>Active</span>
                        )}
                      </button>
                    ))}
                    <p style={{ fontSize: 11, color: "rgba(255,255,255,0.18)", marginTop: 8, lineHeight: 1.5 }}>
                      Your edits are preserved when switching.
                    </p>
                  </div>
                </div>
              )}

              {/* ── Content Tab ── */}
              {tab === "content" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

                  {/* Photo Upload */}
                  <div>
                    <p style={{ fontSize: 10, letterSpacing: "0.15em", fontWeight: 700, color: "rgba(255,255,255,0.2)", textTransform: "uppercase", marginBottom: 10 }}>Photo</p>
                    <label className="upload-zone" style={{ cursor: "pointer" }}>
                      <span style={{ fontSize: 18 }}>↑</span>
                      <span>{hasPhoto ? "Replace photo" : "Upload photo"}</span>
                      <input type="file" accept="image/*" style={{ display: "none" }} onChange={upload} />
                    </label>
                  </div>

                  {hasPhoto && (
                    <div>
                      <p style={{ fontSize: 10, letterSpacing: "0.15em", fontWeight: 700, color: "rgba(255,255,255,0.2)", textTransform: "uppercase", marginBottom: 10 }}>Adjust Image</p>
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        <SlRow label="Zoom" min={0.5} max={3} step={0.01} value={tf.scale} onChange={v => setTf(p => ({ ...p, scale: v }))} />
                        <SlRow label="Pan X" min={-250} max={250} step={1} value={tf.x} onChange={v => setTf(p => ({ ...p, x: v }))} />
                        <SlRow label="Pan Y" min={-250} max={250} step={1} value={tf.y} onChange={v => setTf(p => ({ ...p, y: v }))} />
                        <SlRow label="Rotate" min={-180} max={180} step={1} value={tf.rotate} onChange={v => setTf(p => ({ ...p, rotate: v }))} />
                        <button onClick={() => setTf({ scale: 1, x: 0, y: 0, rotate: 0 })}
                          style={{ color: "rgba(255,255,255,0.25)", background: "none", border: "none", cursor: "pointer", fontSize: 11, textAlign: "left", padding: 0, fontFamily: "inherit" }}>
                          ↺ Reset
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Text Fields */}
                  <div>
                    <p style={{ fontSize: 10, letterSpacing: "0.15em", fontWeight: 700, color: "rgba(255,255,255,0.2)", textTransform: "uppercase", marginBottom: 10 }}>Award</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <input className="field-inp" value={awardType} onChange={e => setAwardType(e.target.value)} placeholder="Type custom award..." style={{ flex: 1 }} />
                        <div style={{ position: "relative", width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <span style={{ position: "absolute", pointerEvents: "none", fontSize: 18, color: "rgba(255,255,255,0.4)" }}>▾</span>
                          <select value={AWARD_TYPES.includes(awardType) ? awardType : ""} onChange={e => setAwardType(e.target.value)} style={{ opacity: 0, position: "absolute", width: "100%", height: "100%", cursor: "pointer", left: 0, top: 0 }}>
                            <option value="" disabled>Select</option>
                            {AWARD_TYPES.map(a => <option key={a} value={a}>{a}</option>)}
                          </select>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {(["week", "month", "year", "custom"] as const).map(p => (
                          <Pill key={p} active={periodType === p} onClick={() => setPeriodType(p)} label={p[0].toUpperCase() + p.slice(1)} />
                        ))}
                      </div>
                      {periodType === "month" && (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4 }}>
                          {MONTHS.map(m => <Pill key={m} active={periodLabel === m} onClick={() => setPeriodLabel(m)} label={m.slice(0, 3)} />)}
                        </div>
                      )}
                      {periodType === "week" && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                          {WEEKS.map(w => <Pill key={w} active={periodLabel === w} onClick={() => setPeriodLabel(w)} label={w} />)}
                        </div>
                      )}
                      {periodType === "year" && (
                        <div style={{ display: "flex", gap: 4 }}>
                          {["2024", "2025", "2026"].map(y => <Pill key={y} active={periodLabel === y} onClick={() => setPeriodLabel(y)} label={y} />)}
                        </div>
                      )}
                      {periodType === "custom" && (
                        <input className="field-inp" value={periodLabel} onChange={e => setPeriodLabel(e.target.value)} placeholder="e.g. Q1 2025" />
                      )}
                    </div>
                  </div>

                  <div>
                    <p style={{ fontSize: 10, letterSpacing: "0.15em", fontWeight: 700, color: "rgba(255,255,255,0.2)", textTransform: "uppercase", marginBottom: 10 }}>Person</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                      {[
                        { label: "Full Name", val: name, set: setName },
                        { label: "Role / Department", val: role, set: setRole },
                        { label: "Tagline", val: tagline, set: setTagline },
                        { label: "Organisation", val: orgName, set: setOrgName },
                      ].map(({ label, val, set }) => (
                        <div key={label}>
                          <label style={{ fontSize: 10, color: "rgba(255,255,255,0.25)", display: "block", marginBottom: 4, fontWeight: 600 }}>{label}</label>
                          <input className="field-inp" value={val} onChange={e => set(e.target.value)} placeholder={label} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ── Style Tab ── */}
              {tab === "style" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                  <div>
                    <p style={{ fontSize: 10, letterSpacing: "0.15em", fontWeight: 700, color: "rgba(255,255,255,0.2)", textTransform: "uppercase", marginBottom: 10 }}>Color Theme</p>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
                      {COLOR_PRESETS.map((p, i) => (
                        <button key={i} title={p.name} onClick={() => applyPreset(p)} style={{
                          aspectRatio: "1", borderRadius: 10, cursor: "pointer",
                          background: `linear-gradient(135deg, ${p.bg}, ${p.primary})`,
                          border: preset === p ? `2px solid ${p.primary}` : "2px solid rgba(255,255,255,0.06)",
                          boxShadow: preset === p ? `0 0 12px ${p.primary}55` : "none",
                          transform: preset === p ? "scale(1.1)" : "scale(1)",
                          transition: "all .15s", outline: "none",
                        }} />
                      ))}
                    </div>
                    <p style={{ fontSize: 11, color: "rgba(255,255,255,0.22)", marginTop: 8 }}>Active: {preset.name}</p>
                  </div>

                  <div>
                    <p style={{ fontSize: 10, letterSpacing: "0.15em", fontWeight: 700, color: "rgba(255,255,255,0.2)", textTransform: "uppercase", marginBottom: 10 }}>Custom Colors</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {[
                        { label: "Primary", val: primary, set: setPrimary },
                        { label: "Secondary", val: secondary, set: setSecondary },
                        { label: "Background", val: bg, set: setBg },
                      ].map(({ label, val, set }) => (
                        <div key={label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px", background: "rgba(255,255,255,0.03)", borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{ width: 10, height: 10, borderRadius: "50%", background: val }} />
                            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", fontWeight: 500 }}>{label}</span>
                          </div>
                          <input type="color" value={val} onChange={e => set(e.target.value)}
                            style={{ width: 28, height: 22, borderRadius: 6, border: "none", background: "none", cursor: "pointer", padding: 0 }} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── Right Panel ── */}
          <div className="maker-preview">

            {/* Canvas */}
            <div style={{ ...panel, display: "flex", alignItems: "center", justifyContent: "center", padding: 32, minHeight: 420 }}>
              <div style={{ borderRadius: 14, overflow: "hidden", boxShadow: "0 24px 72px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.04)" }}>
                <canvas ref={canvasRef} style={{ display: "block", maxWidth: "100%", maxHeight: 560, width: "auto", height: "auto" }} />
              </div>
            </div>

            {/* Downloads */}
            <div style={{ ...panel, padding: 16 }}>
              <p style={{ fontSize: 10, letterSpacing: "0.15em", fontWeight: 700, color: "rgba(255,255,255,0.2)", textTransform: "uppercase", marginBottom: 12 }}>Export</p>

              <button className="dl-btn" onClick={() => dl(`${slug}-award.png`, c => renderTemplate(templateId, c, opts, targetW, targetH))} style={{
                background: `linear-gradient(135deg, ${primary}, ${secondary || primary})`, color: "#fff",
                boxShadow: `0 4px 14px ${primary}44`, marginBottom: 8,
              }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.filter = "brightness(1.12)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.filter = "none"; }}
              >
                <span>↓</span> Download Image ({targetW}×{targetH})
              </button>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button className="dl-btn-secondary" onClick={() => dl(`${slug}-avatar.png`, c => renderProfilePic(c, opts))}>
                  <span>👤</span> Profile Avatar
                </button>
                <button className="dl-btn-secondary" onClick={() => dl(`${slug}-banner.png`, c => renderLandscapeCard(c, opts))}>
                  <span>🖥</span> Landscape Banner
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
