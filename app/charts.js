/* Hearth & Ledger — tiny canvas charts. No libraries, no network:
   a donut for spending by category and a helper that draws a simple
   vertical bar chart. Everything is drawn crisp on HiDPI screens. */

function setupCanvas(canvas, width, height) {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

/* Draw a donut chart. segments: [{label, color, amount}].
   Returns nothing; the legend is built as HTML beside the canvas. */
function drawDonut(canvas, segments, opts) {
  const options = Object.assign({ size: 190, thickness: 34, centerLabel: '', centerSub: '' }, opts || {});
  const total = segments.reduce((s, seg) => s + seg.amount, 0);
  const ctx = setupCanvas(canvas, options.size, options.size);
  const cx = options.size / 2;
  const cy = options.size / 2;
  const radius = options.size / 2 - 4;
  ctx.clearRect(0, 0, options.size, options.size);
  if (total <= 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius - options.thickness / 2, 0, Math.PI * 2);
    ctx.strokeStyle = '#e7dfd3';
    ctx.lineWidth = options.thickness;
    ctx.stroke();
  } else {
    let start = -Math.PI / 2;
    for (const seg of segments) {
      const sweep = (seg.amount / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius - options.thickness / 2, start, start + sweep);
      ctx.strokeStyle = seg.color;
      ctx.lineWidth = options.thickness;
      ctx.stroke();
      start += sweep;
    }
  }
  if (options.centerLabel) {
    ctx.fillStyle = '#22302a';
    ctx.font = '700 21px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(options.centerLabel, cx, cy - (options.centerSub ? 10 : 0));
    if (options.centerSub) {
      ctx.fillStyle = '#6f7a72';
      ctx.font = '13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(options.centerSub, cx, cy + 13);
    }
  }
}

/* Draw a vertical bar chart. bars: [{label, value, color}].
   The tallest bar sets the scale; values print above each bar. */
function drawBars(canvas, bars, opts) {
  const options = Object.assign({ width: 520, height: 220, format: (v) => String(v) }, opts || {});
  const ctx = setupCanvas(canvas, options.width, options.height);
  const padTop = 26, padBottom = 26, padX = 8;
  const max = Math.max(1, ...bars.map((b) => b.value));
  const slot = (options.width - padX * 2) / bars.length;
  const barW = Math.min(46, slot * 0.55);
  ctx.clearRect(0, 0, options.width, options.height);
  ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  bars.forEach((bar, i) => {
    const x = padX + slot * i + slot / 2;
    const h = ((options.height - padTop - padBottom) * bar.value) / max;
    const y = options.height - padBottom - h;
    ctx.fillStyle = bar.color;
    ctx.beginPath();
    const r = 5;
    ctx.roundRect(x - barW / 2, y, barW, h, [r, r, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#22302a';
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(options.format(bar.value), x, y - 8);
    ctx.fillStyle = '#6f7a72';
    ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(bar.label, x, options.height - 8);
  });
}
