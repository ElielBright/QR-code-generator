(function () {
  'use strict';

  // ── DOM refs ────────────────────────────────────────────────────────────────
  const textInput       = document.getElementById('text-input');
  const fgColor         = document.getElementById('fg-color');
  const bgColor         = document.getElementById('bg-color');
  const fgHex           = document.getElementById('fg-hex');
  const bgHex           = document.getElementById('bg-hex');
  const errorBtns       = document.querySelectorAll('#error-level .ec-btn');
  const qrSizeRange     = document.getElementById('qr-size');
  const sizeValue       = document.getElementById('size-value');
  const canvas          = document.getElementById('qr-canvas');
  const ctx             = canvas.getContext('2d');
  const canvasBg        = document.getElementById('canvas-bg');
  const emptyState      = document.getElementById('empty-state');
  const previewActions  = document.getElementById('preview-actions');
  const statusDot       = document.getElementById('status-dot');
  const statusText      = document.getElementById('status-text');
  const generateBtn     = document.getElementById('generate-btn');
  const downloadPngBtn  = document.getElementById('download-png');
  const downloadSvgBtn  = document.getElementById('download-svg');
  const copyBtn         = document.getElementById('copy-clipboard');
  const qrTip           = document.getElementById('qr-tip');

  const logoFile        = document.getElementById('logo-file');
  const logoDrop        = document.getElementById('logo-drop');
  const logoPlaceholder = document.getElementById('logo-placeholder');
  const logoPreviewEl   = document.getElementById('logo-preview');
  const logoImg         = document.getElementById('logo-img');
  const logoNameEl      = document.getElementById('logo-name');
  const logoRemove      = document.getElementById('logo-remove');
  const logoSizeRange   = document.getElementById('logo-size');
  const logoSizeVal     = document.getElementById('logo-size-value');
  const logoPadRange    = document.getElementById('logo-padding');
  const logoPadVal      = document.getElementById('logo-padding-value');
  const logoOptions     = document.getElementById('logo-options');
  const logoFrameBtns   = document.querySelectorAll('#logo-frame-opts .frame-btn');

  const patternBtns     = document.querySelectorAll('#pattern-grid .pattern-btn');
  const presetSwatches  = document.querySelectorAll('.preset-swatch');

  // ── State ────────────────────────────────────────────────────────────────────
  let currentLogo   = null;
  let dotStyle      = 'square';
  let logoFrame     = 'square';
  let lastQRData    = null;

  // ── Helpers ──────────────────────────────────────────────────────────────────

  function isValidHex(v) { return /^#[0-9a-fA-F]{6}$/.test(v); }

  function syncHex(colorInput, hexInput) {
    colorInput.addEventListener('input', () => { hexInput.value = colorInput.value; generateQR(); });
    hexInput.addEventListener('input', () => {
      const v = hexInput.value.trim();
      if (!v.startsWith('#')) hexInput.value = '#' + v;
      if (isValidHex(hexInput.value)) { colorInput.value = hexInput.value; generateQR(); }
    });
    hexInput.addEventListener('blur', () => {
      if (!isValidHex(hexInput.value)) { hexInput.value = colorInput.value; }
    });
  }

  function getEC() {
    const a = document.querySelector('#error-level .ec-btn.active');
    return a ? a.dataset.value : 'H';
  }

  // ── Module drawing ────────────────────────────────────────────────────────────

  function drawModule(ctx, col, row, ms, style) {
    const x = col * ms;
    const y = row * ms;
    const r = ms / 2;

    switch (style) {
      case 'dots':
        ctx.beginPath();
        ctx.arc(x + r, y + r, r * 0.88, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'rounded':
        drawRoundRect(ctx, x, y, ms, ms, ms * 0.32);
        ctx.fill();
        break;
      case 'extra-rounded':
        drawRoundRect(ctx, x, y, ms, ms, ms * 0.48);
        ctx.fill();
        break;
      case 'classy':
        drawRoundRect(ctx, x, y, ms, ms, ms * 0.22);
        ctx.fill();
        break;
      case 'diamond':
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + ms, y + r);
        ctx.lineTo(x + r, y + ms);
        ctx.lineTo(x, y + r);
        ctx.closePath();
        ctx.fill();
        break;
      default: // square
        ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(ms), Math.ceil(ms));
        break;
    }
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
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

  // Finder cells must always render as solid squares — stylised dots break scanner detection
  function isFinderCell(row, col, mc) {
    return (row < 7 && col < 7) || (row < 7 && col >= mc - 7) || (row >= mc - 7 && col < 7);
  }

  // ── Core QR render ────────────────────────────────────────────────────────────

  function renderQR(canvasEl, canvasCtx, size, fg, bg, ecLevel, text, logoPct, logoPad, customLogo) {
    let qr;
    try {
      qr = qrcode(0, ecLevel);
      qr.addData(text);
      qr.make();
    } catch (e) {
      return null;
    }

    const mc  = qr.getModuleCount();
    const ms  = size / mc;

    canvasEl.width  = size;
    canvasEl.height = size;

    // Background
    canvasCtx.fillStyle = bg;
    canvasCtx.fillRect(0, 0, size, size);

    // Compute logo exclusion zone (slightly larger than rendered logo)
    let exStart = -1, exEnd = -1;
    if (customLogo) {
      const logoSz       = size * (logoPct / 100);
      const totalSz      = logoSz + logoPad * 2 + ms * 2;  // add buffer
      const modulesSpan  = Math.ceil(totalSz / ms);
      const half         = Math.ceil(modulesSpan / 2);
      const mid          = Math.floor(mc / 2);
      exStart = Math.max(0, mid - half);
      exEnd   = Math.min(mc - 1, mid + half);
    }

    // Draw all dark modules; finders always as plain squares, data with chosen style
    canvasCtx.fillStyle = fg;
    for (let row = 0; row < mc; row++) {
      for (let col = 0; col < mc; col++) {
        if (!qr.isDark(row, col)) continue;
        // Skip logo zone
        if (exStart >= 0 && row >= exStart && row <= exEnd && col >= exStart && col <= exEnd) continue;
        if (isFinderCell(row, col, mc)) {
          canvasCtx.fillRect(Math.round(col * ms), Math.round(row * ms), Math.ceil(ms), Math.ceil(ms));
        } else {
          drawModule(canvasCtx, col, row, ms, dotStyle);
        }
      }
    }

    // Draw logo
    if (customLogo) {
      const logoSz  = size * (logoPct / 100);
      const pad     = logoPad;
      const frameW  = logoSz + pad * 2;
      const frameX  = (size - frameW) / 2;
      const frameY  = (size - frameW) / 2;
      const lx      = (size - logoSz) / 2;
      const ly      = (size - logoSz) / 2;

      canvasCtx.save();

      // White scanning margin — always white for scan reliability, independent of bg
      if (logoFrame !== 'none') {
        canvasCtx.fillStyle = '#ffffff';
        if (logoFrame === 'circle') {
          canvasCtx.beginPath();
          canvasCtx.arc(size / 2, size / 2, frameW / 2, 0, Math.PI * 2);
          canvasCtx.fill();
        } else if (logoFrame === 'rounded') {
          drawRoundRect(canvasCtx, frameX, frameY, frameW, frameW, frameW * 0.2);
          canvasCtx.fill();
        } else {
          drawRoundRect(canvasCtx, frameX, frameY, frameW, frameW, frameW * 0.08);
          canvasCtx.fill();
        }

        // Clip logo to frame shape
        canvasCtx.beginPath();
        if (logoFrame === 'circle') {
          canvasCtx.arc(size / 2, size / 2, frameW / 2, 0, Math.PI * 2);
        } else if (logoFrame === 'rounded') {
          drawRoundRect(canvasCtx, frameX, frameY, frameW, frameW, frameW * 0.2);
        } else {
          drawRoundRect(canvasCtx, frameX, frameY, frameW, frameW, frameW * 0.08);
        }
        canvasCtx.clip();
      }

      // Semi-transparent logo so scanners can still detect the original module pattern
      canvasCtx.globalAlpha = 0.85;
      canvasCtx.drawImage(customLogo, lx, ly, logoSz, logoSz);
      canvasCtx.restore();
    }

    return qr;
  }

  // ── Public generate ───────────────────────────────────────────────────────────

  function generateQR() {
    const text    = textInput.value.trim() || 'https://qrstudio.app';
    const ecLevel = getEC();
    const size    = parseInt(qrSizeRange.value, 10);
    const fg      = fgColor.value;
    const bg      = bgColor.value;
    const logoPct = parseInt(logoSizeRange.value, 10);
    const logoPad = parseInt(logoPadRange.value, 10);

    const qr = renderQR(canvas, ctx, size, fg, bg, ecLevel, text, logoPct, logoPad, currentLogo);
    if (!qr) return;

    lastQRData = { text, ecLevel, size, fg, bg, logoPct, logoPad, hasLogo: !!currentLogo };
    showResult();
  }

  function showResult() {
    emptyState.style.display   = 'none';
    canvasBg.style.display     = 'flex';
    previewActions.style.display = 'flex';
    statusDot.className        = 'status-dot ready';
    statusText.textContent     = 'Ready';
    qrTip.style.display        = currentLogo ? 'flex' : 'none';
  }

  // ── Logo ──────────────────────────────────────────────────────────────────────

  function loadLogo(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        currentLogo          = img;
        logoImg.src          = e.target.result;
        logoNameEl.textContent = file.name || 'logo';
        logoPlaceholder.style.display  = 'none';
        logoPreviewEl.style.display    = 'flex';
        logoOptions.style.display      = 'flex';
        logoOptions.style.flexDirection = 'column';
        logoOptions.style.gap          = '10px';
        generateQR();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function removeLogo() {
    currentLogo = null;
    logoImg.src = '';
    logoFile.value = '';
    logoPlaceholder.style.display  = 'flex';
    logoPreviewEl.style.display    = 'none';
    logoOptions.style.display      = 'none';
    qrTip.style.display            = 'none';
    generateQR();
  }

  logoDrop.addEventListener('click', (e) => {
    if (!e.target.closest('.logo-remove-btn')) logoFile.click();
  });
  logoDrop.addEventListener('dragover', (e) => { e.preventDefault(); logoDrop.classList.add('drag-over'); });
  logoDrop.addEventListener('dragleave', () => logoDrop.classList.remove('drag-over'));
  logoDrop.addEventListener('drop', (e) => {
    e.preventDefault(); logoDrop.classList.remove('drag-over');
    if (e.dataTransfer.files.length) loadLogo(e.dataTransfer.files[0]);
  });
  logoFile.addEventListener('change', () => { if (logoFile.files.length) loadLogo(logoFile.files[0]); });
  logoRemove.addEventListener('click', (e) => { e.stopPropagation(); removeLogo(); });

  // ── Pattern selector ──────────────────────────────────────────────────────────
  patternBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      patternBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      dotStyle = btn.dataset.pattern;
      generateQR();
    });
  });

  // ── EC buttons ────────────────────────────────────────────────────────────────
  errorBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      errorBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      generateQR();
    });
  });

  // ── Logo frame buttons ────────────────────────────────────────────────────────
  logoFrameBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      logoFrameBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      logoFrame = btn.dataset.frame;
      generateQR();
    });
  });

  // ── Color presets ─────────────────────────────────────────────────────────────
  presetSwatches.forEach((btn) => {
    btn.addEventListener('click', () => {
      fgColor.value  = btn.dataset.fg;
      bgColor.value  = btn.dataset.bg;
      fgHex.value    = btn.dataset.fg;
      bgHex.value    = btn.dataset.bg;
      generateQR();
    });
  });

  // ── Hex sync ──────────────────────────────────────────────────────────────────
  syncHex(fgColor, fgHex);
  syncHex(bgColor, bgHex);

  // ── Size range ────────────────────────────────────────────────────────────────
  qrSizeRange.addEventListener('input', () => { sizeValue.textContent = qrSizeRange.value; });
  qrSizeRange.addEventListener('change', generateQR);

  // ── Logo controls ─────────────────────────────────────────────────────────────
  logoSizeRange.addEventListener('input', () => { logoSizeVal.textContent = logoSizeRange.value + '%'; });
  logoSizeRange.addEventListener('change', generateQR);
  logoPadRange.addEventListener('input', () => { logoPadVal.textContent = logoPadRange.value + 'px'; });
  logoPadRange.addEventListener('change', generateQR);

  // ── Generate button ───────────────────────────────────────────────────────────
  generateBtn.addEventListener('click', generateQR);
  textInput.addEventListener('input', debounce(generateQR, 280));

  // ── Downloads ────────────────────────────────────────────────────────────────

  function downloadPNG() {
    if (!canvas.width) return;
    const a = document.createElement('a');
    a.download = 'qr-studio.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
  }

  function downloadSVG() {
    if (!lastQRData) return;
    const { text, ecLevel, fg, bg, logoPct, logoPad } = lastQRData;
    let qr;
    try {
      qr = qrcode(0, ecLevel);
      qr.addData(text);
      qr.make();
    } catch (e) { return; }

    const mc   = qr.getModuleCount();
    const size = 800;
    const ms   = size / mc;

    let exStart = -1, exEnd = -1;
    if (currentLogo) {
      const logoSz    = size * (logoPct / 100);
      const totalSz   = logoSz + logoPad * 2 + ms * 2;
      const span      = Math.ceil(totalSz / ms);
      const half      = Math.ceil(span / 2);
      const mid       = Math.floor(mc / 2);
      exStart = Math.max(0, mid - half);
      exEnd   = Math.min(mc - 1, mid + half);
    }

    let rects = '';
    for (let row = 0; row < mc; row++) {
      for (let col = 0; col < mc; col++) {
        if (!qr.isDark(row, col)) continue;
        if (exStart >= 0 && row >= exStart && row <= exEnd && col >= exStart && col <= exEnd) continue;
        const x = col * ms, y = row * ms;
        if (isFinderCell(row, col, mc)) {
          rects += `<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.ceil(ms)}" height="${Math.ceil(ms)}" fill="${fg}"/>`;
        } else {
          rects += svgModule(x, y, ms, dotStyle, fg);
        }
      }
    }

    // Logo
    let logoSvg = '';
    if (currentLogo && lastQRData.hasLogo) {
      const logoSz = size * (logoPct / 100);
      const pad    = logoPad;
      const frameW = logoSz + pad * 2;
      const frameX = (size - frameW) / 2;
      const frameY = (size - frameW) / 2;
      const lx     = (size - logoSz) / 2;
      const ly     = (size - logoSz) / 2;
      let clip = '', shape = '';
      if (logoFrame === 'circle') {
        clip  = `<clipPath id="lc"><circle cx="${size/2}" cy="${size/2}" r="${frameW/2}"/></clipPath>`;
        shape = `<circle cx="${size/2}" cy="${size/2}" r="${frameW/2}" fill="#ffffff"/>`;
      } else if (logoFrame === 'rounded') {
        const r = frameW * 0.2;
        clip  = `<clipPath id="lc"><rect x="${frameX}" y="${frameY}" width="${frameW}" height="${frameW}" rx="${r}"/></clipPath>`;
        shape = `<rect x="${frameX}" y="${frameY}" width="${frameW}" height="${frameW}" rx="${r}" fill="#ffffff"/>`;
      } else if (logoFrame !== 'none') {
        const r = frameW * 0.08;
        clip  = `<clipPath id="lc"><rect x="${frameX}" y="${frameY}" width="${frameW}" height="${frameW}" rx="${r}"/></clipPath>`;
        shape = `<rect x="${frameX}" y="${frameY}" width="${frameW}" height="${frameW}" rx="${r}" fill="#ffffff"/>`;
      }
      const clipAttr = (logoFrame !== 'none') ? ' clip-path="url(#lc)"' : '';
      logoSvg = `<defs>${clip}</defs>${shape}<image x="${lx}" y="${ly}" width="${logoSz}" height="${logoSz}" href="${currentLogo.src}" preserveAspectRatio="xMidYMid meet" opacity="0.85"${clipAttr}/>`;
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
  <rect width="${size}" height="${size}" fill="${bg}"/>
  ${rects}
  ${logoSvg}
</svg>`;

    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const a    = document.createElement('a');
    a.download = 'qr-studio.svg';
    a.href     = URL.createObjectURL(blob);
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function svgModule(x, y, ms, style, fg) {
    const r = ms / 2;
    switch (style) {
      case 'dots':
        return `<circle cx="${x + r}" cy="${y + r}" r="${r * 0.88}" fill="${fg}"/>`;
      case 'rounded':
        return `<rect x="${x}" y="${y}" width="${ms}" height="${ms}" rx="${ms * 0.32}" fill="${fg}"/>`;
      case 'extra-rounded':
        return `<rect x="${x}" y="${y}" width="${ms}" height="${ms}" rx="${ms * 0.48}" fill="${fg}"/>`;
      case 'classy':
        return `<rect x="${x}" y="${y}" width="${ms}" height="${ms}" rx="${ms * 0.22}" fill="${fg}"/>`;
      case 'diamond': {
        const cx = x + r, cy = y + r;
        return `<polygon points="${cx},${y} ${x+ms},${cy} ${cx},${y+ms} ${x},${cy}" fill="${fg}"/>`;
      }
      default:
        return `<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.ceil(ms)}" height="${Math.ceil(ms)}" fill="${fg}"/>`;
    }
  }

  async function copyToClipboard() {
    if (!canvas.width) return;
    try {
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      copyBtn.innerHTML = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"/></svg> Copied!';
      setTimeout(() => {
        copyBtn.innerHTML = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4 1.5H3a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3.5a2 2 0 0 0-2-2h-1v1h1a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1h1v-1z"/><path d="M9.5 1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5h3zm-3-1A1.5 1.5 0 0 0 5 1.5v1A1.5 1.5 0 0 0 6.5 4h3A1.5 1.5 0 0 0 11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3z"/></svg> Copy';
      }, 2200);
    } catch {
      downloadPNG();
    }
  }

  downloadPngBtn.addEventListener('click', downloadPNG);
  downloadSvgBtn.addEventListener('click', downloadSVG);
  copyBtn.addEventListener('click', copyToClipboard);

  // ── Util ──────────────────────────────────────────────────────────────────────
  function debounce(fn, ms) {
    let t;
    return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  }

  // ── Init ──────────────────────────────────────────────────────────────────────
  generateQR();
})();
