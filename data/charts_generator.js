(() => {
  "use strict";

  // ========= モノクロ（白黒）スタイル定義 =========
  // SVGパターンIDは複数SVGが同一ページに並んでも衝突しないよう連番を付与する
  let svgUidCounter = 0;
  function nextSvgPrefix() {
    svgUidCounter += 1;
    return `bw${svgUidCounter}`;
  }

  function buildMonoDefs(prefix) {
    return `
      <defs>
        <pattern id="${prefix}-diag" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#ffffff"/>
          <line x1="0" y1="0" x2="0" y2="6" stroke="#111111" stroke-width="2"/>
        </pattern>
        <pattern id="${prefix}-back" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <rect width="6" height="6" fill="#e5e5e5"/>
          <line x1="0" y1="0" x2="0" y2="6" stroke="#111111" stroke-width="1.6"/>
        </pattern>
        <pattern id="${prefix}-dot" width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="5" fill="#ffffff"/>
          <circle cx="2.5" cy="2.5" r="1.2" fill="#111111"/>
        </pattern>
        <pattern id="${prefix}-grid" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#ffffff"/>
          <path d="M 6 0 L 0 0 0 6" fill="none" stroke="#222222" stroke-width="1"/>
        </pattern>
      </defs>
    `;
  }

  // 白黒で明確に見分けられる塗りパターン（黒・中灰・斜線・白抜・ドット・格子）
  function monoFill(prefix, idx) {
    const fills = [
      "#1a1a1a",
      `url(#${prefix}-diag)`,
      "#9e9e9e",
      "#ffffff",
      `url(#${prefix}-dot)`,
      `url(#${prefix}-back)`,
      `url(#${prefix}-grid)`
    ];
    return fills[idx % fills.length];
  }

  // 積み上げ棒や円グラフの内部ラベル文字色（背景の濃さに応じて白/黒＋白フチ）
  function monoTextOnFill(idx) {
    const mod = idx % 7;
    if (mod === 0) return { fill: "#ffffff", stroke: "none" };
    return { fill: "#111111", stroke: "#ffffff" };
  }

  // 折れ線グラフ用：モノクロ線種とマーカー形状
  const LINE_STYLES = [
    { stroke: "#111111", dash: "", marker: "circle-fill" },
    { stroke: "#111111", dash: "6,3", marker: "square-white" },
    { stroke: "#444444", dash: "2,2.5", marker: "triangle-fill" },
    { stroke: "#111111", dash: "8,3,2,3", marker: "diamond-white" },
    { stroke: "#666666", dash: "", marker: "circle-white" }
  ];

  function renderMarker(x, y, style, size = 3.6) {
    const xf = x.toFixed(1);
    const yf = y.toFixed(1);
    switch (style.marker) {
      case "circle-fill":
        return `<circle cx="${xf}" cy="${yf}" r="${size}" fill="#111111" stroke="#ffffff" stroke-width="0.8"/>`;
      case "square-white":
        return `<rect x="${(x - size).toFixed(1)}" y="${(y - size).toFixed(1)}" width="${(size * 2).toFixed(1)}" height="${(size * 2).toFixed(1)}" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>`;
      case "triangle-fill": {
        const p1 = `${xf},${(y - size - 0.8).toFixed(1)}`;
        const p2 = `${(x - size - 0.5).toFixed(1)},${(y + size).toFixed(1)}`;
        const p3 = `${(x + size + 0.5).toFixed(1)},${(y + size).toFixed(1)}`;
        return `<polygon points="${p1} ${p2} ${p3}" fill="#333333" stroke="#ffffff" stroke-width="0.7"/>`;
      }
      case "diamond-white": {
        const d = size + 0.8;
        const pts = `${xf},${(y - d).toFixed(1)} ${(x + d).toFixed(1)},${yf} ${xf},${(y + d).toFixed(1)} ${(x - d).toFixed(1)},${yf}`;
        return `<polygon points="${pts}" fill="#ffffff" stroke="#111111" stroke-width="1.5"/>`;
      }
      default:
        return `<circle cx="${xf}" cy="${yf}" r="${size}" fill="#ffffff" stroke="#111111" stroke-width="1.6"/>`;
    }
  }

  // ========= 基本乱数・数値ユーティリティ =========
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function roundTo(val, decimals = 1) {
    const p = Math.pow(10, decimals);
    return Math.round((val + Number.EPSILON) * p) / p;
  }

  function fmtNum(n, decimals = 0) {
    if (decimals === 0) {
      return Math.round(n).toLocaleString("ja-JP");
    }
    return roundTo(n, decimals).toLocaleString("ja-JP", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function fmtSignedPct(val, decimals = 1) {
    const r = roundTo(val, decimals);
    const sign = r > 0 ? "+" : "";
    return `${sign}${r.toFixed(decimals)}%`;
  }

  function sum(arr) {
    return arr.reduce((a, b) => a + b, 0);
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // 合計がちょうど100になる重複なし整数構成比を生成
  function generateShares(count, minVal, maxVal) {
    for (let attempt = 0; attempt < 250; attempt++) {
      const raw = [];
      for (let i = 0; i < count; i++) raw.push(randInt(minVal, maxVal));
      const total = sum(raw);
      const scaled = raw.map((v) => Math.max(minVal, Math.round((v / total) * 100)));
      scaled[0] += 100 - sum(scaled);
      if (scaled.every((v) => v >= minVal && v <= maxVal) && new Set(scaled).size === count) {
        return scaled;
      }
    }
    const base = Math.floor(100 / count);
    const res = Array(count).fill(base);
    res[0] += 100 - sum(res);
    return res;
  }

  // 数値選択肢は本番同様、小さい値から昇順（A→E）に並べる
  function buildNumericChoices(correctVal, distractors, formatter, opts = {}) {
    const { allowNegative = false, minStep = 1, decimals = 1 } = opts;
    const correctRounded = roundTo(correctVal, decimals);
    const correctStr = formatter(correctRounded);
    const usedLabels = new Set([correctStr]);
    const entries = [{ val: correctRounded, text: correctStr, isCorrect: true }];

    const tryAdd = (v) => {
      if (!Number.isFinite(v)) return false;
      const rv = roundTo(v, decimals);
      if (!allowNegative && rv <= 0) return false;
      const label = formatter(rv);
      if (usedLabels.has(label)) return false;
      usedLabels.add(label);
      entries.push({ val: rv, text: label, isCorrect: false });
      return true;
    };

    for (const d of shuffle(distractors)) {
      if (entries.length >= 5) break;
      tryAdd(d);
    }

    const multipliers = shuffle([0.85, 1.15, 0.72, 1.28, 0.92, 1.08, 0.65, 1.35]);
    for (const m of multipliers) {
      if (entries.length >= 5) break;
      tryAdd(correctRounded * m);
    }
    let k = 1;
    while (entries.length < 5 && k < 50) {
      if (!tryAdd(correctRounded + k * minStep)) {
        tryAdd(correctRounded - k * minStep);
      }
      k++;
    }

    // 小さい値から昇順にソートして A〜E に割り当て
    entries.sort((a, b) => a.val - b.val);

    const keys = ["A", "B", "C", "D", "E"];
    const choices = {};
    let answer = "A";
    entries.slice(0, 5).forEach((item, idx) => {
      choices[keys[idx]] = item.text;
      if (item.isCorrect) answer = keys[idx];
    });
    return { choices, answer };
  }

  function buildTextChoices(correctText, wrongTexts) {
    const uniqueWrongs = [];
    const seen = new Set([correctText]);
    for (const w of wrongTexts) {
      if (!seen.has(w)) {
        seen.add(w);
        uniqueWrongs.push(w);
      }
      if (uniqueWrongs.length === 4) break;
    }
    const all = shuffle([
      { text: correctText, isCorrect: true },
      ...uniqueWrongs.map((text) => ({ text, isCorrect: false }))
    ]);
    const keys = ["A", "B", "C", "D", "E"];
    const choices = {};
    let answer = "A";
    all.forEach((item, idx) => {
      choices[keys[idx]] = item.text;
      if (item.isCorrect) answer = keys[idx];
    });
    return { choices, answer };
  }

  // ========= モノクロ SVG グラフ描画 =========

  // 1. 集合縦棒グラフ（単一表示時は数値ラベル表示対応）
  function renderGroupedBarSvg({ title, unit, labels, series, showValues = false, width = 520 }) {
    const prefix = nextSvgPrefix();
    const W = width;
    const H = showValues ? 242 : 224;
    const pad = { top: 30, right: 16, bottom: 48, left: 50 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const allVals = series.flatMap((s) => s.values);
    const maxRaw = Math.max(...allVals, 1);
    const maxVal = Math.ceil((maxRaw * 1.18) / 10) * 10 || Math.ceil(maxRaw * 1.2);

    const ticks = 4;
    let gridLines = "";
    for (let i = 0; i <= ticks; i++) {
      const val = (maxVal / ticks) * i;
      const y = pad.top + plotH - (plotH * i) / ticks;
      gridLines += `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="${i === 0 ? "#111111" : "#bbbbbb"}" stroke-dasharray="${i === 0 ? "" : "3,3"}" stroke-width="${i === 0 ? "1.2" : "0.9"}"/>`;
      gridLines += `<text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-size="9.5" fill="#222222">${fmtNum(val)}</text>`;
    }

    const groupW = plotW / labels.length;
    const barGap = 3;
    const innerW = Math.min(groupW * 0.78, series.length * 32);
    const barW = Math.max(8, (innerW - barGap * (series.length - 1)) / series.length);

    let bars = "";
    labels.forEach((lbl, gIdx) => {
      const gx = pad.left + gIdx * groupW + (groupW - innerW) / 2;
      series.forEach((s, sIdx) => {
        const v = s.values[gIdx];
        const bh = (v / maxVal) * plotH;
        const x = gx + sIdx * (barW + barGap);
        const y = pad.top + plotH - bh;
        bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" fill="${monoFill(prefix, sIdx)}" stroke="#111111" stroke-width="1"/>`;
        if (showValues) {
          const fontSize = series.length >= 4 ? "7.8" : "8.5";
          bars += `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 3).toFixed(1)}" text-anchor="middle" font-size="${fontSize}" font-weight="700" fill="#111111">${fmtNum(v)}</text>`;
        }
      });
      const cx = pad.left + gIdx * groupW + groupW / 2;
      bars += `<text x="${cx.toFixed(1)}" y="${pad.top + plotH + 15}" text-anchor="middle" font-size="10" fill="#111111" font-weight="700">${esc(lbl)}</text>`;
    });

    let legend = "";
    if (series.length > 1) {
      const legItemW = Math.min(96, (W - 24) / series.length);
      const legStartX = (W - legItemW * series.length) / 2;
      series.forEach((s, idx) => {
        const lx = legStartX + idx * legItemW;
        const ly = H - 10;
        legend += `<rect x="${lx.toFixed(1)}" y="${ly - 8}" width="10" height="9" fill="${monoFill(prefix, idx)}" stroke="#111111" stroke-width="0.9"/>`;
        legend += `<text x="${(lx + 14).toFixed(1)}" y="${ly}" font-size="9.5" fill="#111111">${esc(s.name)}</text>`;
      });
    }

    return `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="${esc(title)}">
        ${buildMonoDefs(prefix)}
        <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
        <text x="${pad.left}" y="16" font-size="11" font-weight="700" fill="#111111">${esc(title)}</text>
        <text x="${W - pad.right}" y="16" text-anchor="end" font-size="9.5" fill="#333333">単位：${esc(unit)}</text>
        <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#111111" stroke-width="1.2"/>
        ${gridLines}
        ${bars}
        ${legend}
      </svg>
    `;
  }

  // 2. 横棒グラフ（単系列または比較用・数値ラベル標準付き）
  function renderHorizontalBarSvg({ title, unit, labels, values, width = 440 }) {
    const prefix = nextSvgPrefix();
    const W = width;
    const rowH = 30;
    const pad = { top: 30, right: 54, bottom: 24, left: 92 };
    const H = pad.top + labels.length * rowH + pad.bottom;
    const plotW = W - pad.left - pad.right;
    const plotH = labels.length * rowH;

    const maxRaw = Math.max(...values, 1);
    const maxVal = Math.ceil((maxRaw * 1.15) / 10) * 10 || Math.ceil(maxRaw * 1.2);

    const ticks = 4;
    let grid = "";
    for (let i = 0; i <= ticks; i++) {
      const val = (maxVal / ticks) * i;
      const x = pad.left + (plotW * i) / ticks;
      grid += `<line x1="${x.toFixed(1)}" y1="${pad.top}" x2="${x.toFixed(1)}" y2="${pad.top + plotH}" stroke="${i === 0 ? "#111111" : "#cccccc"}" stroke-dasharray="${i === 0 ? "" : "3,3"}" stroke-width="${i === 0 ? "1.2" : "0.9"}"/>`;
      grid += `<text x="${x.toFixed(1)}" y="${pad.top + plotH + 14}" text-anchor="middle" font-size="9" fill="#333333">${fmtNum(val)}</text>`;
    }

    let bars = "";
    const barH = 16;
    labels.forEach((lbl, idx) => {
      const y = pad.top + idx * rowH + (rowH - barH) / 2;
      const bw = (values[idx] / maxVal) * plotW;
      bars += `<text x="${pad.left - 6}" y="${(y + barH / 2 + 3.5).toFixed(1)}" text-anchor="end" font-size="10" font-weight="600" fill="#111111">${esc(lbl)}</text>`;
      bars += `<rect x="${pad.left}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${barH}" fill="${monoFill(prefix, 1)}" stroke="#111111" stroke-width="1"/>`;
      bars += `<text x="${(pad.left + bw + 5).toFixed(1)}" y="${(y + barH / 2 + 3.5).toFixed(1)}" font-size="9.5" font-weight="700" fill="#111111">${fmtNum(values[idx])}</text>`;
    });

    return `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="${esc(title)}">
        ${buildMonoDefs(prefix)}
        <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
        <text x="12" y="16" font-size="11" font-weight="700" fill="#111111">${esc(title)}</text>
        <text x="${W - 12}" y="16" text-anchor="end" font-size="9.5" fill="#333333">単位：${esc(unit)}</text>
        ${grid}
        ${bars}
      </svg>
    `;
  }

  // 3. 積み上げ縦棒グラフ（実数・100%兼用・白黒ハッチング＋数値ラベル）
  function renderStackedBarSvg({ title, unit, labels, series, isPercent = false, showTotalTop = false, width = 460 }) {
    const prefix = nextSvgPrefix();
    const W = width;
    const H = 236;
    const pad = { top: 32, right: 16, bottom: 50, left: 48 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const totals = labels.map((_, i) => sum(series.map((s) => s.values[i])));
    const maxVal = isPercent ? 100 : Math.ceil((Math.max(...totals, 1) * 1.16) / 10) * 10;

    const ticks = 4;
    let gridLines = "";
    for (let i = 0; i <= ticks; i++) {
      const val = (maxVal / ticks) * i;
      const y = pad.top + plotH - (plotH * i) / ticks;
      gridLines += `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="${i === 0 ? "#111111" : "#cccccc"}" stroke-dasharray="${i === 0 ? "" : "3,3"}" stroke-width="${i === 0 ? "1.2" : "0.9"}"/>`;
      gridLines += `<text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-size="9.5" fill="#222222">${isPercent ? `${Math.round(val)}%` : fmtNum(val)}</text>`;
    }

    const groupW = plotW / labels.length;
    const barW = Math.min(48, groupW * 0.54);
    let bars = "";
    let hasHiddenLabel = false;
    labels.forEach((lbl, gIdx) => {
      const x = pad.left + gIdx * groupW + (groupW - barW) / 2;
      let accY = pad.top + plotH;
      series.forEach((s, sIdx) => {
        const v = s.values[gIdx];
        const bh = (v / maxVal) * plotH;
        accY -= bh;
        bars += `<rect x="${x.toFixed(1)}" y="${accY.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" fill="${monoFill(prefix, sIdx)}" stroke="#111111" stroke-width="1"/>`;
        if (bh >= 12) {
          const ts = monoTextOnFill(sIdx);
          const halo = ts.stroke !== "none" ? `paint-order="stroke" stroke="${ts.stroke}" stroke-width="3"` : "";
          bars += `<text x="${(x + barW / 2).toFixed(1)}" y="${(accY + bh / 2 + 3.2).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${ts.fill}" ${halo}>${isPercent ? `${v}%` : fmtNum(v)}</text>`;
        } else if (v > 0) {
          hasHiddenLabel = true;
        }
      });
      if (showTotalTop && !isPercent) {
        bars += `<text x="${(x + barW / 2).toFixed(1)}" y="${(accY - 4).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#111111">計${fmtNum(totals[gIdx])}</text>`;
      }
      const cx = x + barW / 2;
      bars += `<text x="${cx.toFixed(1)}" y="${pad.top + plotH + 15}" text-anchor="middle" font-size="10" fill="#111111" font-weight="700">${esc(lbl)}</text>`;
    });

    let legend = "";
    const legItemW = Math.min(86, (W - 20) / Math.max(series.length, 1));
    const legStartX = Math.max(10, (W - legItemW * series.length) / 2);
    series.forEach((s, idx) => {
      const lx = legStartX + idx * legItemW;
      const ly = H - 10;
      legend += `<rect x="${lx.toFixed(1)}" y="${ly - 8}" width="10" height="9" fill="${monoFill(prefix, idx)}" stroke="#111111" stroke-width="0.9"/>`;
      legend += `<text x="${(lx + 13).toFixed(1)}" y="${ly}" font-size="9" fill="#111111">${esc(s.name)}</text>`;
    });

    const svgHtml = `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="${esc(title)}">
        ${buildMonoDefs(prefix)}
        <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
        <text x="${pad.left}" y="16" font-size="11" font-weight="700" fill="#111111">${esc(title)}</text>
        <text x="${W - pad.right}" y="16" text-anchor="end" font-size="9.5" fill="#333333">単位：${esc(unit)}</text>
        <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#111111" stroke-width="1.2"/>
        ${gridLines}
        ${bars}
        ${legend}
      </svg>
    `;

    if (!hasHiddenLabel) {
      return svgHtml;
    }

    const fallbackRows = series.map((s) => ({
      cells: [s.name, ...s.values.map((v) => (isPercent ? `${v}%` : fmtNum(v)))]
    }));
    if (showTotalTop && !isPercent) {
      fallbackRows.push({
        _total: true,
        cells: ["合計", ...totals.map((v) => fmtNum(v))]
      });
    }
    const supplementTable = renderTableHtml({
      caption: `各区分の数値（単位：${unit}）`,
      headers: ["区分", ...labels],
      rows: fallbackRows
    });

    return `${svgHtml}<div style="margin-top:8px;">${supplementTable}</div>`;
  }

  // 4. 100%横積み上げ棒グラフ（円グラフの代替バリエーション）
  function renderHorizontalShareBarSvg({ title, slices, width = 440 }) {
    const prefix = nextSvgPrefix();
    const W = width;
    const H = 175;
    const barX = 16;
    const barY = 44;
    const barW = W - 32;
    const barH = 38;
    const total = sum(slices.map((s) => s.value));

    let segs = "";
    let curX = barX;
    let legend = "";
    slices.forEach((s, idx) => {
      const sw = (s.value / total) * barW;
      segs += `<rect x="${curX.toFixed(1)}" y="${barY}" width="${sw.toFixed(1)}" height="${barH}" fill="${monoFill(prefix, idx)}" stroke="#111111" stroke-width="1.1"/>`;
      if (sw >= 26) {
        const ts = monoTextOnFill(idx);
        const halo = ts.stroke !== "none" ? `paint-order="stroke" stroke="${ts.stroke}" stroke-width="3"` : "";
        segs += `<text x="${(curX + sw / 2).toFixed(1)}" y="${barY + barH / 2 + 4}" text-anchor="middle" font-size="10" font-weight="700" fill="${ts.fill}" ${halo}>${s.value}%</text>`;
      }
      curX += sw;

      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const lx = 18 + col * 210;
      const ly = 112 + row * 20;
      legend += `<rect x="${lx}" y="${ly - 9}" width="11" height="10" fill="${monoFill(prefix, idx)}" stroke="#111111" stroke-width="0.9"/>`;
      legend += `<text x="${lx + 16}" y="${ly}" font-size="10.5" font-weight="600" fill="#111111">${esc(s.label)}：${s.value}%</text>`;
    });

    return `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="${esc(title)}">
        ${buildMonoDefs(prefix)}
        <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
        <text x="16" y="20" font-size="11" font-weight="700" fill="#111111">${esc(title)}</text>
        <text x="${W - 16}" y="20" text-anchor="end" font-size="9.5" fill="#333333">単位：%</text>
        ${segs}
        ${legend}
      </svg>
    `;
  }

  // 5. 折れ線グラフ（白黒線種＋マーカー形状＋数値ラベル対応）
  function renderLineChartSvg({ title, unit, labels, series, showValues = false, width = 500 }) {
    const W = width;
    const H = 232;
    const pad = { top: 30, right: 24, bottom: 48, left: 50 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const allVals = series.flatMap((s) => s.values);
    const maxRaw = Math.max(...allVals, 1);
    const minRaw = Math.min(...allVals, 0);
    const maxVal = Math.ceil((maxRaw * 1.16) / 10) * 10 || Math.ceil(maxRaw * 1.2);
    const minVal = minRaw > 0 ? 0 : Math.floor(minRaw / 10) * 10;
    const span = maxVal - minVal || 1;

    const ticks = 4;
    let gridLines = "";
    for (let i = 0; i <= ticks; i++) {
      const val = minVal + (span / ticks) * i;
      const y = pad.top + plotH - (plotH * i) / ticks;
      gridLines += `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="${i === 0 ? "#111111" : "#cccccc"}" stroke-dasharray="${i === 0 ? "" : "3,3"}" stroke-width="${i === 0 ? "1.2" : "0.9"}"/>`;
      gridLines += `<text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-size="9.5" fill="#222222">${fmtNum(val)}</text>`;
    }

    const stepX = labels.length > 1 ? plotW / (labels.length - 1) : plotW;
    let xLabels = "";
    labels.forEach((lbl, idx) => {
      const x = pad.left + idx * stepX;
      xLabels += `<text x="${x.toFixed(1)}" y="${pad.top + plotH + 15}" text-anchor="middle" font-size="10" fill="#111111" font-weight="700">${esc(lbl)}</text>`;
    });

    let paths = "";
    series.forEach((s, sIdx) => {
      const st = LINE_STYLES[sIdx % LINE_STYLES.length];
      const pts = s.values.map((v, idx) => {
        const x = pad.left + idx * stepX;
        const y = pad.top + plotH - ((v - minVal) / span) * plotH;
        return [x, y, v];
      });
      const d = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
      const dashAttr = st.dash ? `stroke-dasharray="${st.dash}"` : "";
      paths += `<path d="${d}" fill="none" stroke="${st.stroke}" stroke-width="2" ${dashAttr}/>`;
      pts.forEach(([x, y, v]) => {
        paths += renderMarker(x, y, st, 3.6);
        if (showValues) {
          const dy = sIdx % 2 === 0 ? -7 : 12;
          paths += `<text x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#111111" paint-order="stroke" stroke="#ffffff" stroke-width="2.5">${fmtNum(v)}</text>`;
        }
      });
    });

    let legend = "";
    if (series.length > 1) {
      const legItemW = Math.min(108, (W - 24) / series.length);
      const legStartX = (W - legItemW * series.length) / 2;
      series.forEach((s, idx) => {
        const st = LINE_STYLES[idx % LINE_STYLES.length];
        const lx = legStartX + idx * legItemW;
        const ly = H - 10;
        const dashAttr = st.dash ? `stroke-dasharray="${st.dash}"` : "";
        legend += `<line x1="${lx.toFixed(1)}" y1="${ly - 3.5}" x2="${(lx + 18).toFixed(1)}" y2="${ly - 3.5}" stroke="${st.stroke}" stroke-width="2" ${dashAttr}/>`;
        legend += renderMarker(lx + 9, ly - 3.5, st, 2.8);
        legend += `<text x="${(lx + 22).toFixed(1)}" y="${ly}" font-size="9.5" fill="#111111">${esc(s.name)}</text>`;
      });
    }

    return `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="${esc(title)}">
        <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
        <text x="${pad.left}" y="16" font-size="11" font-weight="700" fill="#111111">${esc(title)}</text>
        <text x="${W - pad.right}" y="16" text-anchor="end" font-size="9.5" fill="#333333">単位：${esc(unit)}</text>
        <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#111111" stroke-width="1.2"/>
        ${gridLines}
        ${xLabels}
        ${paths}
        ${legend}
      </svg>
    `;
  }

  // 6. 円グラフ（モノクロ・ハッチングパターン）
  function renderPieChartSvg({ title, slices, width = 440 }) {
    const prefix = nextSvgPrefix();
    const W = width;
    const H = 216;
    const cx = 132;
    const cy = 116;
    const r = 74;

    const total = sum(slices.map((s) => s.value));
    let startAngle = -Math.PI / 2;
    let wedges = "";
    let legend = "";

    slices.forEach((s, idx) => {
      const frac = s.value / total;
      const angle = frac * Math.PI * 2;
      const endAngle = startAngle + angle;
      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);
      const largeArc = angle > Math.PI ? 1 : 0;

      wedges += `<path d="M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 ${largeArc},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${monoFill(prefix, idx)}" stroke="#111111" stroke-width="1.1"/>`;

      if (frac >= 0.08) {
        const mid = startAngle + angle / 2;
        const lx = cx + r * 0.62 * Math.cos(mid);
        const ly = cy + r * 0.62 * Math.sin(mid) + 3.5;
        const ts = monoTextOnFill(idx);
        const halo = ts.stroke !== "none" ? `paint-order="stroke" stroke="${ts.stroke}" stroke-width="3"` : "";
        wedges += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="${ts.fill}" ${halo}>${s.value}%</text>`;
      }

      const legY = 58 + idx * 24;
      legend += `<rect x="236" y="${legY - 9}" width="11" height="11" fill="${monoFill(prefix, idx)}" stroke="#111111" stroke-width="0.9"/>`;
      legend += `<text x="253" y="${legY}" font-size="11" fill="#111111" font-weight="600">${esc(s.label)}</text>`;
      legend += `<text x="${W - 16}" y="${legY}" text-anchor="end" font-size="11" fill="#111111" font-weight="700">${s.value}%</text>`;

      startAngle = endAngle;
    });

    return `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="${esc(title)}">
        ${buildMonoDefs(prefix)}
        <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
        <text x="16" y="18" font-size="11" font-weight="700" fill="#111111">${esc(title)}</text>
        ${wedges}
        ${legend}
      </svg>
    `;
  }

  // 7. 2軸複合グラフ（モノクロ：斜線棒＋実線黒マーカー、数値ラベル付きで1図表完結可能）
  function renderComboChartSvg({ title, labels, barName, barValues, barUnit, lineName, lineValues, lineUnit, showValues = true, width = 540 }) {
    const prefix = nextSvgPrefix();
    const W = width;
    const H = 240;
    const pad = { top: 32, right: 50, bottom: 48, left: 50 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const maxBar = Math.ceil((Math.max(...barValues, 1) * 1.2) / 10) * 10;
    const maxLine = Math.ceil((Math.max(...lineValues, 1) * 1.2) / 10) * 10;

    const ticks = 4;
    let grid = "";
    for (let i = 0; i <= ticks; i++) {
      const y = pad.top + plotH - (plotH * i) / ticks;
      const bVal = (maxBar / ticks) * i;
      const lVal = (maxLine / ticks) * i;
      grid += `<line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="${i === 0 ? "#111111" : "#cccccc"}" stroke-dasharray="${i === 0 ? "" : "3,3"}" stroke-width="${i === 0 ? "1.2" : "0.9"}"/>`;
      grid += `<text x="${pad.left - 6}" y="${y + 3}" text-anchor="end" font-size="9" fill="#222222">${fmtNum(bVal)}</text>`;
      grid += `<text x="${W - pad.right + 6}" y="${y + 3}" text-anchor="start" font-size="9" fill="#222222">${fmtNum(lVal)}</text>`;
    }

    const groupW = plotW / labels.length;
    const barW = Math.min(36, groupW * 0.46);
    let bars = "";
    const linePts = [];

    labels.forEach((lbl, idx) => {
      const cx = pad.left + idx * groupW + groupW / 2;
      const bh = (barValues[idx] / maxBar) * plotH;
      const bx = cx - barW / 2;
      const by = pad.top + plotH - bh;
      bars += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" fill="${monoFill(prefix, 1)}" stroke="#111111" stroke-width="1"/>`;
      if (showValues) {
        bars += `<text x="${cx.toFixed(1)}" y="${(pad.top + plotH - 5).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#111111" paint-order="stroke" stroke="#ffffff" stroke-width="3">${fmtNum(barValues[idx])}</text>`;
      }
      bars += `<text x="${cx.toFixed(1)}" y="${pad.top + plotH + 15}" text-anchor="middle" font-size="10" fill="#111111" font-weight="700">${esc(lbl)}</text>`;

      const ly = pad.top + plotH - (lineValues[idx] / maxLine) * plotH;
      linePts.push([cx, ly, lineValues[idx]]);
    });

    const d = linePts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    let line = `<path d="${d}" fill="none" stroke="#111111" stroke-width="2.2"/>`;
    linePts.forEach(([x, y, v]) => {
      line += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.8" fill="#111111" stroke="#ffffff" stroke-width="1"/>`;
      if (showValues) {
        line += `<text x="${x.toFixed(1)}" y="${(y - 7).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#111111" paint-order="stroke" stroke="#ffffff" stroke-width="3">${fmtNum(v)}</text>`;
      }
    });

    const legend = `
      <rect x="96" y="${H - 18}" width="11" height="10" fill="${monoFill(prefix, 1)}" stroke="#111111" stroke-width="0.9"/>
      <text x="111" y="${H - 9}" font-size="9.5" fill="#111111">${esc(barName)}（左軸:${esc(barUnit)}）</text>
      <line x1="292" y1="${H - 13}" x2="310" y2="${H - 13}" stroke="#111111" stroke-width="2.2"/>
      <circle cx="301" cy="${H - 13}" r="3" fill="#111111"/>
      <text x="315" y="${H - 9}" font-size="9.5" fill="#111111">${esc(lineName)}（右軸:${esc(lineUnit)}）</text>
    `;

    return `
      <svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="${esc(title)}">
        ${buildMonoDefs(prefix)}
        <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
        <text x="${pad.left}" y="16" font-size="11" font-weight="700" fill="#111111">${esc(title)}</text>
        <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#111111" stroke-width="1.2"/>
        <line x1="${W - pad.right}" y1="${pad.top}" x2="${W - pad.right}" y2="${pad.top + plotH}" stroke="#111111" stroke-width="1.2"/>
        ${grid}
        ${bars}
        ${line}
        ${legend}
      </svg>
    `;
  }

  function renderTableHtml({ caption, headers, rows, note = "" }) {
    const thead = headers.map((h) => `<th>${esc(h)}</th>`).join("");
    const tbody = rows
      .map((r) => {
        const isTotal = r._total;
        const cells = r.cells
          .map((c, idx) => `<td class="${idx === 0 ? "cell-label" : "cell-num"}">${esc(c)}</td>`)
          .join("");
        return `<tr class="${isTotal ? "row-total" : ""}">${cells}</tr>`;
      })
      .join("");
    return `
      <div class="chart-table-wrap">
        ${caption ? `<div class="chart-table-caption">${esc(caption)}</div>` : ""}
        <table class="chart-data-table">
          <thead><tr>${thead}</tr></thead>
          <tbody>${tbody}</tbody>
        </table>
        ${note ? `<div class="chart-table-note">${esc(note)}</div>` : ""}
      </div>
    `;
  }

  // 単一図表パネル（重複なし：表1つ、またはグラフ1つ）
  function wrapSinglePanel(contentHtml, leadText = "", isSvg = false) {
    return `
      ${leadText ? `<p class="chart-lead">${esc(leadText)}</p>` : ""}
      <div class="chart-layout is-single">
        <div class="${isSvg ? "chart-svg-col" : "chart-table-col"}">${contentHtml}</div>
      </div>
    `;
  }

  // 2図表組み合わせパネル（異なる情報を持つ図表を2つ並べて解く）
  function wrapDualPanel(leftHtml, rightHtml, leadText = "", leftIsSvg = true, rightIsSvg = false) {
    return `
      ${leadText ? `<p class="chart-lead">${esc(leadText)}</p>` : ""}
      <div class="chart-layout is-dual">
        <div class="${leftIsSvg ? "chart-svg-col" : "chart-table-col"}">${leftHtml}</div>
        <div class="${rightIsSvg ? "chart-svg-col" : "chart-table-col"}">${rightHtml}</div>
      </div>
    `;
  }

  // ========= 10種類の動的テンプレート（白黒＆毎回図表形式も変化） =========

  // 1. 産業別就業者数（単一図表：表 / 集合棒 / 積み上げ棒 を毎回ランダム切替）
  function genEmployment(uid) {
    const baseYear = pick([2018, 2019, 2020]);
    const years = [baseYear, baseYear + 2, baseYear + 4];
    const sectors = ["製造業", "卸売・小売業", "医療・福祉", "情報通信業", "建設業"];
    const ranges = [
      [8800, 10800],
      [9200, 11000],
      [7400, 9200],
      [2100, 3200],
      [4200, 5200]
    ];
    const data = sectors.map((name, idx) => {
      const [lo, hi] = ranges[idx];
      const v0 = Math.round(randInt(lo, hi) / 10) * 10;
      const d1 = idx === 2 || idx === 3 ? randInt(3, 14) : randInt(-7, 6);
      const d2 = idx === 2 || idx === 3 ? randInt(3, 12) : randInt(-6, 7);
      const v1 = Math.max(1000, Math.round((v0 * (1 + d1 / 100)) / 10) * 10);
      const v2 = Math.max(1000, Math.round((v1 * (1 + d2 / 100)) / 10) * 10);
      return { name, values: [v0, v1, v2] };
    });

    const totals = years.map((_, yi) => sum(data.map((d) => d.values[yi])));
    const mode = pick(["table", "grouped", "stacked"]);
    let chartHtml = "";
    if (mode === "table") {
      const table = renderTableHtml({
        caption: "主要5産業の就業者数推移（単位：千人）",
        headers: ["産業", ...years.map((y) => `${y}年`)],
        rows: [
          ...data.map((d) => ({ cells: [d.name, ...d.values.map((v) => fmtNum(v))] })),
          { _total: true, cells: ["5産業合計", ...totals.map((v) => fmtNum(v))] }
        ]
      });
      chartHtml = wrapSinglePanel(table, "下の表は、ある地域の主要5産業における就業者数の推移を示したものである。", false);
    } else if (mode === "grouped") {
      const svg = renderGroupedBarSvg({
        title: "主要5産業の就業者数推移",
        unit: "千人",
        labels: years.map((y) => `${y}年`),
        series: data,
        showValues: true,
        width: 560
      });
      chartHtml = wrapSinglePanel(svg, "下のグラフは、ある地域の主要5産業における就業者数の推移を示したものである。", true);
    } else {
      const svg = renderStackedBarSvg({
        title: "主要5産業の就業者数推移（積み上げ）",
        unit: "千人",
        labels: years.map((y) => `${y}年`),
        series: data,
        showTotalTop: true,
        width: 520
      });
      chartHtml = wrapSinglePanel(svg, "下のグラフは、ある地域の主要5産業における就業者数の推移を示したものである。", true);
    }

    const questions = [];

    // Q1: 割合
    {
      const sIdx = randInt(0, sectors.length - 1);
      const yIdx = 2;
      const val = data[sIdx].values[yIdx];
      const tot = totals[yIdx];
      const pct = (val / tot) * 100;
      const built = buildNumericChoices(
        pct,
        [
          (data[sIdx].values[0] / totals[0]) * 100,
          (val / (tot - val)) * 100,
          pct + randInt(2, 4),
          pct - randInt(2, 4)
        ],
        (v) => `${v.toFixed(1)}%`,
        { minStep: 0.8, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q1`,
        type: "割合",
        statement: `${years[yIdx]}年における「${sectors[sIdx]}」の就業者数は、主要5産業合計の何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `${years[yIdx]}年の「${sectors[sIdx]}」は ${fmtNum(val)}千人、5産業合計は ${fmtNum(tot)}千人。割合は ${fmtNum(val)} ÷ ${fmtNum(tot)} × 100 ＝ ${pct.toFixed(2)}% ≒ ${roundTo(pct, 1).toFixed(1)}%。`,
        evidence: `${years[yIdx]}年：${sectors[sIdx]}＝${fmtNum(val)}千人、5産業合計＝${fmtNum(tot)}千人`
      });
    }

    // Q2: 増減率
    {
      const sIdx = pick([2, 3]);
      const v0 = data[sIdx].values[0];
      const v2 = data[sIdx].values[2];
      const rate = ((v2 - v0) / v0) * 100;
      const built = buildNumericChoices(
        rate,
        [
          ((v2 - v0) / v2) * 100,
          (v2 / v0) * 100,
          ((data[sIdx].values[1] - v0) / v0) * 100,
          rate + 3.5
        ],
        (v) => `${v.toFixed(1)}%`,
        { allowNegative: true, minStep: 1.5, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q2`,
        type: "増減率",
        statement: `${years[0]}年から${years[2]}年にかけての「${sectors[sIdx]}」の就業者数の増加率は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `増加率は（${fmtNum(v2)} − ${fmtNum(v0)}）÷ ${fmtNum(v0)} × 100 ＝ ${rate.toFixed(2)}% ≒ ${roundTo(rate, 1).toFixed(1)}%。`,
        evidence: `${sectors[sIdx]}：${years[0]}年＝${fmtNum(v0)}千人、${years[2]}年＝${fmtNum(v2)}千人`
      });
    }

    // Q3: 実数計算
    {
      const sA = 0;
      const sB = 3;
      const diffSen = data[sA].values[2] - data[sB].values[2];
      const diffMan = diffSen / 10;
      const built = buildNumericChoices(
        diffMan,
        [
          diffSen,
          (data[sA].values[0] - data[sB].values[0]) / 10,
          diffMan + randInt(30, 80),
          diffMan - randInt(30, 80)
        ],
        (v) => `${fmtNum(v, 0)}万人`,
        { minStep: 20, decimals: 0 }
      );
      questions.push({
        id: `${uid}-q3`,
        type: "実数計算",
        statement: `${years[2]}年における「${sectors[sA]}」と「${sectors[sB]}」の就業者数の差は約何万人か。`,
        ...built,
        explanation: `${years[2]}年の差は ${fmtNum(data[sA].values[2])} − ${fmtNum(data[sB].values[2])} ＝ ${fmtNum(diffSen)}千人。1万人＝10千人なので ${fmtNum(diffMan, 0)}万人。`,
        evidence: `${years[2]}年：${sectors[sA]}＝${fmtNum(data[sA].values[2])}千人、${sectors[sB]}＝${fmtNum(data[sB].values[2])}千人`
      });
    }

    // Q4: 文字式
    {
      const sIdx = pick([0, 1, 2]);
      const p = randInt(12, 28);
      const q = randInt(4, 15);
      const correctExpr = `x × ${((100 - p) / 100).toFixed(2)} × ${((100 + q) / 100).toFixed(2)}`;
      const wrongs = [
        `x × ${(1 + (q - p) / 100).toFixed(2)}`,
        `x ÷ ${((100 - p) / 100).toFixed(2)} × ${((100 + q) / 100).toFixed(2)}`,
        `x × ${(p / 100).toFixed(2)} × ${(q / 100).toFixed(2)}`,
        `x × ${((100 + p) / 100).toFixed(2)} × ${((100 - q) / 100).toFixed(2)}`
      ];
      const built = buildTextChoices(correctExpr, wrongs);
      questions.push({
        id: `${uid}-q4`,
        type: "文字式",
        statement: `${years[2]}年の「${sectors[sIdx]}」の就業者数を x 人とする。仮に翌年に ${p}% 減少し、さらにその翌年に ${q}% 増加した場合の就業者数を表す式はどれか。`,
        ...built,
        explanation: `${p}% 減少で ${((100 - p) / 100).toFixed(2)} 倍、さらに ${q}% 増加で ${((100 + q) / 100).toFixed(2)} 倍になる。よって ${correctExpr}。`,
        evidence: `増減率の連続適用：x × (1 − ${p}/100) × (1 ＋ ${q}/100)`
      });
    }

    // Q5: 正しいのはどれか
    {
      const rates = data.map((d) => ({
        name: d.name,
        rate: ((d.values[2] - d.values[0]) / d.values[0]) * 100,
        v2: d.values[2]
      }));
      const maxRateSec = [...rates].sort((a, b) => b.rate - a.rate)[0];
      const minV2Sec = [...rates].sort((a, b) => a.v2 - b.v2)[0];
      const maxV2Sec = [...rates].sort((a, b) => b.v2 - a.v2)[0];
      const totInc = totals[2] > totals[0];

      const correctStmt = `${years[0]}年から${years[2]}年にかけての増加率が最も高い産業は「${maxRateSec.name}」である。`;
      const wrongs = [
        `${years[2]}年の就業者数が最も多い産業は「${minV2Sec.name}」である。`,
        `${years[0]}年から${years[2]}年にかけて、5産業合計の就業者数は${totInc ? "減少" : "増加"}している。`,
        `${years[2]}年において、「${maxV2Sec.name}」の就業者数は5産業合計の50%を超えている。`,
        `${years[2]}年の「${minV2Sec.name}」の就業者数は、${years[0]}年の「${maxV2Sec.name}」を上回っている。`
      ];
      const built = buildTextChoices(correctStmt, wrongs);
      questions.push({
        id: `${uid}-q5`,
        type: "正しいのはどれか",
        statement: `図表から読み取れる内容として、正しいものはどれか。`,
        ...built,
        explanation: `各産業の${years[0]}年→${years[2]}年の増減率を比較すると、「${maxRateSec.name}」が ${fmtSignedPct(maxRateSec.rate)} で最も高い。`,
        evidence: `全産業の${years[0]}年と${years[2]}年の数値を比較`
      });
    }

    return {
      id: uid,
      templateId: "employment",
      category: "労働・雇用",
      title: "主要5産業の就業者数推移",
      body: "",
      chartHtml,
      questions
    };
  }

  // 2. ○○サービス業の○○別構成比（2図表組み合わせ：構成比グラフ［円 or 100%横棒］＋総売上高等の表）
  function genServiceShare(uid) {
    const theme = pick([
      {
        title: "情報サービス業の業務別売上構成比",
        category: "サービス業",
        items: ["受託開発", "ソフト製品", "システム運用", "データ処理", "その他"],
        unit: "億円",
        totalRange: [12000, 26000]
      },
      {
        title: "飲食サービス業の業態別売上構成比",
        category: "サービス業",
        items: ["ファストフード", "ファミレス", "居酒屋・バー", "カフェ・喫茶", "その他"],
        unit: "億円",
        totalRange: [8000, 19000]
      },
      {
        title: "生活関連サービス業の顧客層別売上構成比",
        category: "サービス業",
        items: ["20代以下", "30〜40代", "50〜60代", "70代以上", "法人・団体"],
        unit: "億円",
        totalRange: [5000, 14000]
      }
    ]);

    const shares = generateShares(5, 8, 38);
    const totalSales = Math.round(randInt(theme.totalRange[0], theme.totalRange[1]) / 100) * 100;
    const prevTotalSales = Math.round((totalSales / (1 + randInt(3, 14) / 100)) / 100) * 100;
    const offices = Math.round(randInt(1800, 4800) / 10) * 10;

    const slices = theme.items.map((label, i) => ({ label, value: shares[i] }));
    const chartType = pick(["pie", "hbar100"]);
    const leftSvg =
      chartType === "pie"
        ? renderPieChartSvg({ title: `図1：${theme.title}（今年度）`, slices })
        : renderHorizontalShareBarSvg({ title: `図1：${theme.title}（今年度）`, slices });

    const rightTable = renderTableHtml({
      caption: `表2：${theme.title.split("の")[0]}の主要指標`,
      headers: ["指標", "数値"],
      rows: [
        { cells: ["今年度 総売上高", `${fmtNum(totalSales)} ${theme.unit}`] },
        { cells: ["前年度 総売上高", `${fmtNum(prevTotalSales)} ${theme.unit}`] },
        { cells: ["事業所数（今年度）", `${fmtNum(offices)} 事業所`] }
      ],
      note: "※図1の構成比は今年度総売上高に対する割合（合計100%）。"
    });

    const chartHtml = wrapDualPanel(
      leftSvg,
      rightTable,
      `下の図1と表2は、${theme.title}および主要指標を示したものである。`,
      true,
      false
    );

    const questions = [];

    // Q1: 実数計算（図1×表2の組み合わせ）
    {
      const idx = randInt(0, 3);
      const val = (totalSales * shares[idx]) / 100;
      const built = buildNumericChoices(
        val,
        [
          (prevTotalSales * shares[idx]) / 100,
          (totalSales * (shares[idx] + 3)) / 100,
          (totalSales * (shares[idx] - 3)) / 100,
          totalSales / shares[idx]
        ],
        (v) => `${fmtNum(v, 0)}${theme.unit}`,
        { minStep: 100, decimals: 0 }
      );
      questions.push({
        id: `${uid}-q1`,
        type: "実数計算",
        statement: `今年度における「${theme.items[idx]}」の売上高は何${theme.unit}か。`,
        ...built,
        explanation: `表2の今年度総売上高 ${fmtNum(totalSales)}${theme.unit} × 図1の構成比 ${shares[idx]}% ＝ ${fmtNum(val, 0)}${theme.unit}。`,
        evidence: `表2：今年度総売上高＝${fmtNum(totalSales)}${theme.unit}、図1：「${theme.items[idx]}」＝${shares[idx]}%`
      });
    }

    // Q2: 割合
    {
      const sorted = slices.map((s, i) => ({ ...s, i })).sort((a, b) => b.value - a.value);
      const top = sorted[0];
      const mid = sorted[2];
      const ratio = (mid.value / top.value) * 100;
      const built = buildNumericChoices(
        ratio,
        [(top.value / mid.value) * 100, top.value - mid.value, ratio + 6.5, ratio - 6.5],
        (v) => `${v.toFixed(1)}%`,
        { minStep: 2, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q2`,
        type: "割合",
        statement: `今年度の売上高において、「${mid.label}」は「${top.label}」の何%にあたるか。最も近いものを選びなさい。`,
        ...built,
        explanation: `同じ総売上高に対する構成比なので ${mid.value}% ÷ ${top.value}% × 100 ＝ ${ratio.toFixed(2)}% ≒ ${roundTo(ratio, 1).toFixed(1)}%。`,
        evidence: `図1：「${mid.label}」＝${mid.value}%、「${top.label}」＝${top.value}%`
      });
    }

    // Q3: 増減率
    {
      const inc = ((totalSales - prevTotalSales) / prevTotalSales) * 100;
      const built = buildNumericChoices(
        inc,
        [((totalSales - prevTotalSales) / totalSales) * 100, inc + 2.4, inc - 2.4, (totalSales / prevTotalSales) * 100],
        (v) => `${v.toFixed(1)}%`,
        { minStep: 1.2, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q3`,
        type: "増減率",
        statement: `前年度から今年度にかけての総売上高の増加率は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `（${fmtNum(totalSales)} − ${fmtNum(prevTotalSales)}）÷ ${fmtNum(prevTotalSales)} × 100 ＝ ${inc.toFixed(2)}% ≒ ${roundTo(inc, 1).toFixed(1)}%。`,
        evidence: `表2：前年度＝${fmtNum(prevTotalSales)}${theme.unit}、今年度＝${fmtNum(totalSales)}${theme.unit}`
      });
    }

    // Q4: 文字式
    {
      const idx = randInt(0, 3);
      const s = shares[idx];
      const coef = (s / 100).toFixed(2);
      const correctExpr = `x ÷ ${coef}`;
      const wrongs = [
        `x × ${coef}`,
        `x × ${(1 - s / 100).toFixed(2)}`,
        `x ÷ ${(1 - s / 100).toFixed(2)}`,
        `x × ${s}`
      ];
      const built = buildTextChoices(correctExpr, wrongs);
      questions.push({
        id: `${uid}-q4`,
        type: "文字式",
        statement: `今年度の「${theme.items[idx]}」の売上高を x ${theme.unit}とするとき、今年度の総売上高を表す式はどれか。`,
        ...built,
        explanation: `総売上高 × ${coef} ＝ x より、総売上高 ＝ x ÷ ${coef}。`,
        evidence: `図1：「${theme.items[idx]}」の構成比＝${s}%（＝${coef}）`
      });
    }

    // Q5: 正しいのはどれか
    {
      const sorted = [...slices].sort((a, b) => b.value - a.value);
      const top2Sum = sorted[0].value + sorted[1].value;
      const isOver50 = top2Sum > 50;
      const avgPerOffice = totalSales / offices;
      const correctStmt = `上位2区分（「${sorted[0].label}」と「${sorted[1].label}」）の売上高合計は、全体の${isOver50 ? "50%を超えている" : "50%以下である"}。`;
      const wrongs = [
        `構成比が最も小さい区分は「${sorted[0].label}」である。`,
        `今年度の1事業所あたり平均売上高は ${fmtNum(avgPerOffice * 2.5, 1)}${theme.unit} を超えている。`,
        `「${sorted[0].label}」の売上高は、「${sorted[4].label}」の売上高より小さい。`,
        `前年度より今年度のほうが総売上高は減少している。`
      ];
      const built = buildTextChoices(correctStmt, wrongs);
      questions.push({
        id: `${uid}-q5`,
        type: "正しいのはどれか",
        statement: `図表から読み取れる記述として、正しいものはどれか。`,
        ...built,
        explanation: `上位2区分の合計は ${sorted[0].value}% ＋ ${sorted[1].value}% ＝ ${top2Sum}%。1事業所あたり平均は ${fmtNum(totalSales)} ÷ ${fmtNum(offices)} ≒ ${roundTo(avgPerOffice, 1).toFixed(1)}${theme.unit}。`,
        evidence: `図1の上位2区分合計＝${top2Sum}%`
      });
    }

    return {
      id: uid,
      templateId: "service_share",
      category: theme.category,
      title: theme.title,
      body: "",
      chartHtml,
      questions
    };
  }

  // 3. ○○の売上高推移（単一図表：表 / 折れ線 / 集合棒 を毎回ランダム切替）
  function genSalesTrend(uid) {
    const theme = pick([
      { title: "国内EC企業の部門別売上高推移", category: "売上高", seriesNames: ["日用品・食品", "家電・IT", "アパレル"], unit: "億円" },
      { title: "大手食品メーカーの事業別売上高推移", category: "売上高", seriesNames: ["加工食品", "飲料", "冷凍食品"], unit: "億円" },
      { title: "小売チェーンの地域別売上高推移", category: "売上高", seriesNames: ["関東エリア", "関西エリア", "中部・その他"], unit: "億円" }
    ]);

    const startY = pick([2019, 2020, 2021]);
    const years = [0, 1, 2, 3, 4].map((d) => startY + d);
    const series = theme.seriesNames.map((name, idx) => {
      let cur = Math.round(randInt(180 + idx * 40, 420 + idx * 50) / 5) * 5;
      const vals = [cur];
      for (let i = 1; i < 5; i++) {
        cur = Math.max(80, Math.round((cur * (1 + randInt(-6, 15) / 100)) / 5) * 5);
        vals.push(cur);
      }
      return { name, values: vals };
    });

    const totals = years.map((_, yi) => sum(series.map((s) => s.values[yi])));
    const mode = pick(["table", "line", "grouped"]);
    let chartHtml = "";
    if (mode === "table") {
      const table = renderTableHtml({
        caption: `${theme.title}（単位：${theme.unit}）`,
        headers: ["部門", ...years.map((y) => `${y}年`)],
        rows: [
          ...series.map((s) => ({ cells: [s.name, ...s.values.map((v) => fmtNum(v))] })),
          { _total: true, cells: ["合計", ...totals.map((v) => fmtNum(v))] }
        ]
      });
      chartHtml = wrapSinglePanel(table, `下の表は、${theme.title}を示したものである。`, false);
    } else if (mode === "line") {
      const svg = renderLineChartSvg({
        title: theme.title,
        unit: theme.unit,
        labels: years.map((y) => `${y}年`),
        series,
        showValues: true,
        width: 540
      });
      chartHtml = wrapSinglePanel(svg, `下の折れ線グラフは、${theme.title}を示したものである。`, true);
    } else {
      const svg = renderGroupedBarSvg({
        title: theme.title,
        unit: theme.unit,
        labels: years.map((y) => `${y}年`),
        series,
        showValues: true,
        width: 560
      });
      chartHtml = wrapSinglePanel(svg, `下の棒グラフは、${theme.title}を示したものである。`, true);
    }

    const questions = [];

    // Q1: 増減率
    {
      const rate = ((totals[4] - totals[0]) / totals[0]) * 100;
      const built = buildNumericChoices(
        rate,
        [((totals[4] - totals[0]) / totals[4]) * 100, ((totals[3] - totals[0]) / totals[0]) * 100, rate + 4.2, rate - 4.2],
        (v) => `${v.toFixed(1)}%`,
        { allowNegative: true, minStep: 1.5, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q1`,
        type: "増減率",
        statement: `${years[0]}年から${years[4]}年にかけての売上高合計の増減率は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `（${fmtNum(totals[4])} − ${fmtNum(totals[0])}）÷ ${fmtNum(totals[0])} × 100 ＝ ${rate.toFixed(2)}% ≒ ${roundTo(rate, 1).toFixed(1)}%。`,
        evidence: `合計：${years[0]}年＝${fmtNum(totals[0])}${theme.unit}、${years[4]}年＝${fmtNum(totals[4])}${theme.unit}`
      });
    }

    // Q2: 割合
    {
      const sIdx = randInt(0, 2);
      const yIdx = 4;
      const pct = (series[sIdx].values[yIdx] / totals[yIdx]) * 100;
      const built = buildNumericChoices(
        pct,
        [
          (series[sIdx].values[0] / totals[0]) * 100,
          pct + 3.5,
          pct - 3.5,
          (series[sIdx].values[yIdx] / (totals[yIdx] - series[sIdx].values[yIdx])) * 100
        ],
        (v) => `${v.toFixed(1)}%`,
        { minStep: 1.5, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q2`,
        type: "割合",
        statement: `${years[yIdx]}年において、「${series[sIdx].name}」の売上高が全体に占める割合は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `${fmtNum(series[sIdx].values[yIdx])} ÷ ${fmtNum(totals[yIdx])} × 100 ＝ ${pct.toFixed(2)}% ≒ ${roundTo(pct, 1).toFixed(1)}%。`,
        evidence: `${years[yIdx]}年：「${series[sIdx].name}」＝${fmtNum(series[sIdx].values[yIdx])}${theme.unit}、合計＝${fmtNum(totals[yIdx])}${theme.unit}`
      });
    }

    // Q3: 実数計算
    {
      const sIdx = randInt(0, 2);
      const total5 = sum(series[sIdx].values);
      const avg = total5 / 5;
      const built = buildNumericChoices(
        avg,
        [total5 / 4, series[sIdx].values[2], avg + 25, avg - 25],
        (v) => `${fmtNum(v, 1)}${theme.unit}`,
        { minStep: 10, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q3`,
        type: "実数計算",
        statement: `${years[0]}年〜${years[4]}年の5年間における「${series[sIdx].name}」の年平均売上高は何${theme.unit}か。`,
        ...built,
        explanation: `5年間の合計は ${series[sIdx].values.join("＋")} ＝ ${fmtNum(total5)}${theme.unit}。5で割ると ${avg.toFixed(1)}${theme.unit}。`,
        evidence: `「${series[sIdx].name}」の5年分合計＝${fmtNum(total5)}${theme.unit}`
      });
    }

    // Q4: 文字式
    {
      const sIdx = 0;
      const correctExpr = `(b − a) ÷ a × 100`;
      const wrongs = [
        `(b − a) ÷ b × 100`,
        `(a − b) ÷ a × 100`,
        `b ÷ a × 100`,
        `(b ＋ a) ÷ a × 100`
      ];
      const built = buildTextChoices(correctExpr, wrongs);
      questions.push({
        id: `${uid}-q4`,
        type: "文字式",
        statement: `${years[3]}年の「${series[sIdx].name}」の売上高を a、${years[4]}年の売上高を b とするとき、${years[3]}年から${years[4]}年への増加率（%）を表す式はどれか。`,
        ...built,
        explanation: `増加率（%）は（新しい値 − 基準の値）÷ 基準の値 × 100 ＝ (b − a) ÷ a × 100。`,
        evidence: `増加率の定義式：基準年を分母にとる`
      });
    }

    // Q5: 正しいのはどれか
    {
      let bestYearIdx = 1;
      let bestGrowth = -999;
      for (let i = 1; i < 5; i++) {
        const g = (totals[i] - totals[i - 1]) / totals[i - 1];
        if (g > bestGrowth) {
          bestGrowth = g;
          bestYearIdx = i;
        }
      }
      const maxS4 = [...series].sort((a, b) => b.values[4] - a.values[4])[0];
      const minS4 = [...series].sort((a, b) => a.values[4] - b.values[4])[0];
      const correctStmt = `合計売上高の前年比増加率が最も高いのは ${years[bestYearIdx]}年 である。`;
      const wrongs = [
        `${years[4]}年において、売上高が最も小さい部門は「${maxS4.name}」である。`,
        `${years[4]}年において、「${minS4.name}」の売上高は全体の50%以上を占めている。`,
        `合計売上高が最も高いのは ${years[0]}年 で、${fmtNum(totals[0] + 500)}${theme.unit} である。`,
        `${years[4]}年の「${maxS4.name}」と「${minS4.name}」の合計売上高は、${years[4]}年の全体合計を上回っている。`
      ];
      const built = buildTextChoices(correctStmt, wrongs);
      questions.push({
        id: `${uid}-q5`,
        type: "正しいのはどれか",
        statement: `図表から読み取れる記述として、正しいものはどれか。`,
        ...built,
        explanation: `各年の合計売上高の前年比伸び率を比較すると、${years[bestYearIdx]}年が ${fmtSignedPct(bestGrowth * 100)} で最大。`,
        evidence: `合計の隣接年比較（最大伸び率は${years[bestYearIdx - 1]}年→${years[bestYearIdx]}年）`
      });
    }

    return {
      id: uid,
      templateId: "sales_trend",
      category: theme.category,
      title: theme.title,
      body: "",
      chartHtml,
      questions
    };
  }

  // 4. 海外直接投資額の推移（単一図表：表 / 積み上げ棒 / 集合棒 を毎回ランダム切替）
  function genOverseasInvestment(uid) {
    const startY = pick([2019, 2020, 2021]);
    const years = [startY, startY + 1, startY + 2, startY + 3];
    const regions = ["北米", "アジア", "欧州", "中南米・他"];
    const baseRanges = [[320, 480], [280, 440], [180, 320], [70, 140]];
    const series = regions.map((name, idx) => {
      const [lo, hi] = baseRanges[idx];
      let cur = Math.round(randInt(lo, hi) / 5) * 5;
      const vals = [cur];
      for (let i = 1; i < 4; i++) {
        cur = Math.max(50, Math.round((cur * (1 + randInt(-10, 18) / 100)) / 5) * 5);
        vals.push(cur);
      }
      return { name, values: vals };
    });

    const totals = years.map((_, yi) => sum(series.map((s) => s.values[yi])));
    const fxRate = pick([130, 140, 145, 150]);
    const mode = pick(["stacked", "table", "grouped"]);

    let chartHtml = "";
    if (mode === "table") {
      const table = renderTableHtml({
        caption: `地域別 海外直接投資額の推移（単位：億ドル、参考レート：1ドル＝${fxRate}円）`,
        headers: ["地域", ...years.map((y) => `${y}年`)],
        rows: [
          ...series.map((s) => ({ cells: [s.name, ...s.values.map((v) => fmtNum(v))] })),
          { _total: true, cells: ["合計", ...totals.map((v) => fmtNum(v))] }
        ]
      });
      chartHtml = wrapSinglePanel(table, "下の表は、ある国の地域別海外直接投資額の推移を示したものである。", false);
    } else if (mode === "stacked") {
      const svg = renderStackedBarSvg({
        title: `地域別 海外直接投資額の推移（1ドル＝${fxRate}円）`,
        unit: "億ドル",
        labels: years.map((y) => `${y}年`),
        series,
        showTotalTop: true,
        width: 520
      });
      chartHtml = wrapSinglePanel(svg, "下のグラフは、ある国の地域別海外直接投資額の推移を示したものである。", true);
    } else {
      const svg = renderGroupedBarSvg({
        title: `地域別 海外直接投資額の推移（1ドル＝${fxRate}円）`,
        unit: "億ドル",
        labels: years.map((y) => `${y}年`),
        series,
        showValues: true,
        width: 560
      });
      chartHtml = wrapSinglePanel(svg, "下のグラフは、ある国の地域別海外直接投資額の推移を示したものである。", true);
    }

    const questions = [];

    // Q1: 実数計算（為替換算）
    {
      const rIdx = 1;
      const yIdx = 3;
      const usd = series[rIdx].values[yIdx];
      const jpyOku = usd * fxRate;
      const built = buildNumericChoices(
        jpyOku,
        [series[rIdx].values[2] * fxRate, usd * (fxRate - 10), usd * (fxRate + 10), jpyOku / 10],
        (v) => `${fmtNum(v, 0)}億円`,
        { minStep: 500, decimals: 0 }
      );
      questions.push({
        id: `${uid}-q1`,
        type: "実数計算",
        statement: `1ドル＝${fxRate}円として換算した場合、${years[yIdx]}年の「${regions[rIdx]}」向け投資額は何億円になるか。`,
        ...built,
        explanation: `${fmtNum(usd)}億ドル × ${fxRate}円/ドル ＝ ${fmtNum(jpyOku, 0)}億円。`,
        evidence: `${years[yIdx]}年・${regions[rIdx]}＝${fmtNum(usd)}億ドル、レート＝${fxRate}円/ドル`
      });
    }

    // Q2: 割合
    {
      const rIdx = 0;
      const p0 = (series[rIdx].values[0] / totals[0]) * 100;
      const p3 = (series[rIdx].values[3] / totals[3]) * 100;
      const built = buildNumericChoices(
        p3,
        [p0, p3 + 3.2, p3 - 3.2, (series[1].values[3] / totals[3]) * 100],
        (v) => `${v.toFixed(1)}%`,
        { minStep: 1.5, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q2`,
        type: "割合",
        statement: `${years[3]}年の海外直接投資額合計に占める「${regions[rIdx]}」の割合は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `${fmtNum(series[rIdx].values[3])} ÷ ${fmtNum(totals[3])} × 100 ＝ ${p3.toFixed(2)}% ≒ ${roundTo(p3, 1).toFixed(1)}%。`,
        evidence: `${years[3]}年：${regions[rIdx]}＝${fmtNum(series[rIdx].values[3])}億ドル、合計＝${fmtNum(totals[3])}億ドル`
      });
    }

    // Q3: 増減率
    {
      const rIdx = 2;
      const v0 = series[rIdx].values[0];
      const v3 = series[rIdx].values[3];
      const rate = ((v3 - v0) / v0) * 100;
      const built = buildNumericChoices(
        rate,
        [((v3 - v0) / v3) * 100, ((series[rIdx].values[2] - v0) / v0) * 100, rate + 4.5, rate - 4.5],
        (v) => `${v.toFixed(1)}%`,
        { allowNegative: true, minStep: 2, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q3`,
        type: "増減率",
        statement: `${years[0]}年から${years[3]}年にかけての「${regions[rIdx]}」向け投資額の増減率は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `（${fmtNum(v3)} − ${fmtNum(v0)}）÷ ${fmtNum(v0)} × 100 ＝ ${rate.toFixed(2)}% ≒ ${roundTo(rate, 1).toFixed(1)}%。`,
        evidence: `${regions[rIdx]}：${years[0]}年＝${fmtNum(v0)}億ドル、${years[3]}年＝${fmtNum(v3)}億ドル`
      });
    }

    // Q4: 文字式
    {
      const r = randInt(125, 160);
      const pct = randInt(15, 35);
      const correctExpr = `x × ${r} × ${(pct / 100).toFixed(2)}`;
      const wrongs = [
        `x ÷ ${r} × ${(pct / 100).toFixed(2)}`,
        `x × ${r} ÷ ${(pct / 100).toFixed(2)}`,
        `x × ${r} × ${(1 - pct / 100).toFixed(2)}`,
        `x × ${(r + pct)}`
      ];
      const built = buildTextChoices(correctExpr, wrongs);
      questions.push({
        id: `${uid}-q4`,
        type: "文字式",
        statement: `ある年の海外投資額合計を x 億ドル、為替レートを 1ドル＝${r}円 とする。このうち「アジア」が全体の ${pct}% を占めるとき、アジア向け投資額（億円）を表す式はどれか。`,
        ...built,
        explanation: `全体の円換算額は x × ${r} 億円。その ${pct}%（＝${(pct / 100).toFixed(2)}）なので ${correctExpr}。`,
        evidence: `円換算（×${r}）と構成比（×${(pct / 100).toFixed(2)}）の積`
      });
    }

    // Q5: 正しいのはどれか
    {
      const maxTotIdx = totals.indexOf(Math.max(...totals));
      const minRegion3 = [...series].sort((a, b) => a.values[3] - b.values[3])[0];
      const maxRegion3 = [...series].sort((a, b) => b.values[3] - a.values[3])[0];
      const correctStmt = `4年間で海外直接投資額の合計が最も多い年は ${years[maxTotIdx]}年 である。`;
      const wrongs = [
        `${years[3]}年に最も投資額が多い地域は「${minRegion3.name}」である。`,
        `${years[3]}年の「${minRegion3.name}」の投資額は、「${maxRegion3.name}」の投資額を上回っている。`,
        `${years[3]}年の4地域合計は ${fmtNum(totals[3] + 400)}億ドル を超えている。`,
        `${years[0]}年の「${maxRegion3.name}」の投資額は、同年の合計額より大きい。`
      ];
      const built = buildTextChoices(correctStmt, wrongs);
      questions.push({
        id: `${uid}-q5`,
        type: "正しいのはどれか",
        statement: `図表から読み取れる記述として、正しいものはどれか。`,
        ...built,
        explanation: `各年の合計を比較すると、${years[maxTotIdx]}年が ${fmtNum(totals[maxTotIdx])}億ドルで最大。`,
        evidence: `合計：${years.map((y, i) => `${y}年=${fmtNum(totals[i])}`).join(" / ")}`
      });
    }

    return {
      id: uid,
      templateId: "overseas_investment",
      category: "国際経済",
      title: "地域別 海外直接投資額の推移",
      body: "",
      chartHtml,
      questions
    };
  }

  // 5. 研究費支出額と研究者数（2図表組み合わせ：図1 研究費［棒グラフ or 表］＋ 図2 研究者数［横棒 or 表］、または単一表をランダム）
  function genRdExpenditure(uid) {
    const orgs = ["企業", "大学等", "公的機関", "非営利団体"];
    const rdPrev = [
      Math.round(randInt(115000, 145000) / 500) * 500,
      Math.round(randInt(34000, 44000) / 200) * 200,
      Math.round(randInt(13000, 19000) / 100) * 100,
      Math.round(randInt(2400, 4200) / 100) * 100
    ];
    const rdCurr = rdPrev.map((v) => Math.round((v * (1 + randInt(-4, 12) / 100)) / 100) * 100);
    const researchers = [randInt(480, 560), randInt(300, 350), randInt(30, 42), randInt(8, 15)];

    const totPrev = sum(rdPrev);
    const totCurr = sum(rdCurr);
    const totRes = sum(researchers);

    const layoutMode = pick(["dual_bar_table", "dual_table_hbar", "single_table"]);
    let chartHtml = "";
    if (layoutMode === "single_table") {
      const table = renderTableHtml({
        caption: "実施主体別の研究費支出額・研究者数",
        headers: ["実施主体", "前年度研究費(億円)", "今年度研究費(億円)", "今年度研究者数(千人)"],
        rows: [
          ...orgs.map((o, i) => ({ cells: [o, fmtNum(rdPrev[i]), fmtNum(rdCurr[i]), fmtNum(researchers[i])] })),
          { _total: true, cells: ["合計", fmtNum(totPrev), fmtNum(totCurr), fmtNum(totRes)] }
        ]
      });
      chartHtml = wrapSinglePanel(table, "下の表は、実施主体別の研究費支出額および研究者数を示したものである。", false);
    } else if (layoutMode === "dual_bar_table") {
      const leftSvg = renderGroupedBarSvg({
        title: "図1：実施主体別 研究費支出額",
        unit: "億円",
        labels: orgs,
        series: [
          { name: "前年度", values: rdPrev },
          { name: "今年度", values: rdCurr }
        ],
        showValues: true,
        width: 460
      });
      const rightTable = renderTableHtml({
        caption: "表2：今年度の実施主体別 研究者数（単位：千人）",
        headers: ["実施主体", "研究者数(千人)"],
        rows: [
          ...orgs.map((o, i) => ({ cells: [o, fmtNum(researchers[i])] })),
          { _total: true, cells: ["合計", fmtNum(totRes)] }
        ]
      });
      chartHtml = wrapDualPanel(leftSvg, rightTable, "下の図1（研究費支出額）と表2（研究者数）を読み取り、問いに答えなさい。", true, false);
    } else {
      const leftTable = renderTableHtml({
        caption: "表1：実施主体別 研究費支出額（単位：億円）",
        headers: ["実施主体", "前年度", "今年度"],
        rows: [
          ...orgs.map((o, i) => ({ cells: [o, fmtNum(rdPrev[i]), fmtNum(rdCurr[i])] })),
          { _total: true, cells: ["合計", fmtNum(totPrev), fmtNum(totCurr)] }
        ]
      });
      const rightSvg = renderHorizontalBarSvg({
        title: "図2：今年度の実施主体別 研究者数",
        unit: "千人",
        labels: orgs,
        values: researchers,
        width: 420
      });
      chartHtml = wrapDualPanel(leftTable, rightSvg, "下の表1（研究費支出額）と図2（研究者数）を読み取り、問いに答えなさい。", false, true);
    }

    const questions = [];

    // Q1: 実数計算（図1と図2を組み合わせる）
    {
      const idx = pick([0, 1, 2]);
      const perManYen = (rdCurr[idx] / researchers[idx]) * 10;
      const built = buildNumericChoices(
        perManYen,
        [rdCurr[idx] / researchers[idx], (rdPrev[idx] / researchers[idx]) * 10, perManYen * 1.18, perManYen * 0.82],
        (v) => `${fmtNum(v, 0)}万円`,
        { minStep: 50, decimals: 0 }
      );
      questions.push({
        id: `${uid}-q1`,
        type: "実数計算",
        statement: `今年度の「${orgs[idx]}」における研究者1人あたりの研究費支出額は約何万円か。最も近いものを選びなさい。`,
        ...built,
        explanation: `（億円 ÷ 千人）× 10 ＝ 万円/人。${fmtNum(rdCurr[idx])} ÷ ${fmtNum(researchers[idx])} × 10 ＝ ${perManYen.toFixed(1)} ≒ ${fmtNum(perManYen, 0)}万円。`,
        evidence: `今年度「${orgs[idx]}」：研究費＝${fmtNum(rdCurr[idx])}億円、研究者数＝${fmtNum(researchers[idx])}千人`
      });
    }

    // Q2: 割合
    {
      const pct = (rdCurr[0] / totCurr) * 100;
      const built = buildNumericChoices(
        pct,
        [(rdPrev[0] / totPrev) * 100, (researchers[0] / totRes) * 100, pct + 4.0, pct - 4.0],
        (v) => `${v.toFixed(1)}%`,
        { minStep: 1.5, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q2`,
        type: "割合",
        statement: `今年度の研究費支出額合計のうち、「企業」が占める割合は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `${fmtNum(rdCurr[0])} ÷ ${fmtNum(totCurr)} × 100 ＝ ${pct.toFixed(2)}% ≒ ${roundTo(pct, 1).toFixed(1)}%。`,
        evidence: `今年度研究費：企業＝${fmtNum(rdCurr[0])}億円、合計＝${fmtNum(totCurr)}億円`
      });
    }

    // Q3: 増減率
    {
      const idx = pick([1, 2]);
      const rate = ((rdCurr[idx] - rdPrev[idx]) / rdPrev[idx]) * 100;
      const built = buildNumericChoices(
        rate,
        [((rdCurr[idx] - rdPrev[idx]) / rdCurr[idx]) * 100, rate + 2.8, rate - 2.8, ((totCurr - totPrev) / totPrev) * 100],
        (v) => `${v.toFixed(1)}%`,
        { allowNegative: true, minStep: 1.2, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q3`,
        type: "増減率",
        statement: `前年度から今年度にかけての「${orgs[idx]}」の研究費支出額の増減率は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `（${fmtNum(rdCurr[idx])} − ${fmtNum(rdPrev[idx])}）÷ ${fmtNum(rdPrev[idx])} × 100 ＝ ${rate.toFixed(2)}% ≒ ${roundTo(rate, 1).toFixed(1)}%。`,
        evidence: `${orgs[idx]}：前年度＝${fmtNum(rdPrev[idx])}億円、今年度＝${fmtNum(rdCurr[idx])}億円`
      });
    }

    // Q4: 文字式
    {
      const correctExpr = `10 × A ÷ B`;
      const wrongs = [`A ÷ B`, `100 × A ÷ B`, `10 × B ÷ A`, `A × B ÷ 10`];
      const built = buildTextChoices(correctExpr, wrongs);
      questions.push({
        id: `${uid}-q4`,
        type: "文字式",
        statement: `ある実施主体の研究費支出額を A 億円、研究者数を B 千人とするとき、研究者1人あたりの研究費支出額（万円）を表す式はどれか。`,
        ...built,
        explanation: `A 億円 ＝ 10,000A 万円、B 千人 ＝ 1,000B 人より、10,000A ÷ 1,000B ＝ 10 × A ÷ B 万円。`,
        evidence: `単位換算：1億円＝10,000万円、1千人＝1,000人`
      });
    }

    // Q5: 正しいのはどれか
    {
      const perAll = orgs.map((o, i) => ({ name: o, per: (rdCurr[i] / researchers[i]) * 10 }));
      const maxPer = [...perAll].sort((a, b) => b.per - a.per)[0];
      const correctStmt = `今年度の研究者1人あたり研究費が最も高いのは「${maxPer.name}」である。`;
      const corpResShare = researchers[0] / totRes;
      const corpExpShare = rdCurr[0] / totCurr;
      const shareWrongStmt =
        corpResShare > corpExpShare
          ? `今年度の研究者数合計に占める「企業」の割合は、同年の研究費合計に占める「企業」の割合より小さい。`
          : `今年度の研究者数合計に占める「企業」の割合は、同年の研究費合計に占める「企業」の割合より大きい。`;
      const wrongs = [
        `今年度の研究者数が最も多いのは「公的機関」である。`,
        `今年度の「大学等」の研究費支出額は、「企業」の研究費支出額を上回っている。`,
        shareWrongStmt,
        `今年度の「非営利団体」の研究費は、全体の20%以上を占めている。`
      ];
      const built = buildTextChoices(correctStmt, wrongs);
      questions.push({
        id: `${uid}-q5`,
        type: "正しいのはどれか",
        statement: `図表から読み取れる記述として、正しいものはどれか。`,
        ...built,
        explanation: `1人あたり研究費は ${perAll.map((x) => `${x.name}≒${fmtNum(x.per, 0)}万円`).join("、")} となり、「${maxPer.name}」が最大。`,
        evidence: `各主体の今年度研究費÷研究者数`
      });
    }

    return {
      id: uid,
      templateId: "rd_expenditure",
      category: "科学技術・研究",
      title: "実施主体別 研究費支出額と研究者数",
      body: "",
      chartHtml,
      questions
    };
  }

  // 6. 製品別・四半期別 出荷台数（2図表組み合わせ：出荷台数［棒 or 表］＋ 製品別平均単価［表］）
  function genShipments(uid) {
    const theme = pick([
      { title: "電子機器の製品別・四半期別出荷台数", products: ["ノートPC", "タブレット", "スマホ"], unit: "千台", pricesMan: [12, 6, 9] },
      { title: "自動車メーカーの車種別・四半期別出荷台数", products: ["軽自動車", "コンパクト", "SUV"], unit: "千台", pricesMan: [160, 210, 320] }
    ]);

    const quarters = ["第1四半期", "第2四半期", "第3四半期", "第4四半期"];
    const series = theme.products.map((name, idx) => {
      let cur = Math.round(randInt(120 + idx * 30, 260 + idx * 40) / 5) * 5;
      const vals = [cur];
      for (let q = 1; q < 4; q++) {
        cur = Math.max(60, Math.round((cur * (1 + randInt(-12, 22) / 100)) / 5) * 5);
        vals.push(cur);
      }
      return { name, values: vals, priceMan: theme.pricesMan[idx] + randInt(-1, 2) * (theme.pricesMan[idx] > 50 ? 10 : 1) };
    });

    const qTotals = quarters.map((_, qi) => sum(series.map((s) => s.values[qi])));
    const pTotals = series.map((s) => sum(s.values));
    const grandTotal = sum(pTotals);

    const leftMode = pick(["grouped", "table"]);
    const leftHtml =
      leftMode === "grouped"
        ? renderGroupedBarSvg({
            title: `図1：${theme.title}`,
            unit: theme.unit,
            labels: ["Q1", "Q2", "Q3", "Q4"],
            series,
            showValues: true,
            width: 470
          })
        : renderTableHtml({
            caption: `表1：${theme.title}（単位：${theme.unit}）`,
            headers: ["製品", "Q1", "Q2", "Q3", "Q4", "年間計"],
            rows: [
              ...series.map((s, i) => ({ cells: [s.name, ...s.values.map((v) => fmtNum(v)), fmtNum(pTotals[i])] })),
              { _total: true, cells: ["合計", ...qTotals.map((v) => fmtNum(v)), fmtNum(grandTotal)] }
            ]
          });

    const rightTable = renderTableHtml({
      caption: "表2：製品別 1台あたり平均出荷単価",
      headers: ["製品", "平均単価(万円/台)"],
      rows: series.map((s) => ({ cells: [s.name, `${fmtNum(s.priceMan)} 万円`] }))
    });

    const chartHtml = wrapDualPanel(
      leftHtml,
      rightTable,
      `下の2つの図表は、${theme.title}と製品別の平均出荷単価を示したものである。`,
      leftMode === "grouped",
      false
    );

    const questions = [];

    // Q1: 増減率
    {
      const pIdx = randInt(0, 2);
      const q1 = series[pIdx].values[0];
      const q4 = series[pIdx].values[3];
      const rate = ((q4 - q1) / q1) * 100;
      const built = buildNumericChoices(
        rate,
        [((q4 - q1) / q4) * 100, ((series[pIdx].values[2] - q1) / q1) * 100, rate + 5.0, rate - 5.0],
        (v) => `${v.toFixed(1)}%`,
        { allowNegative: true, minStep: 2, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q1`,
        type: "増減率",
        statement: `「${series[pIdx].name}」の出荷台数について、Q1からQ4にかけての増減率は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `（${fmtNum(q4)} − ${fmtNum(q1)}）÷ ${fmtNum(q1)} × 100 ＝ ${rate.toFixed(2)}% ≒ ${roundTo(rate, 1).toFixed(1)}%。`,
        evidence: `${series[pIdx].name}：Q1＝${fmtNum(q1)}千台、Q4＝${fmtNum(q4)}千台`
      });
    }

    // Q2: 割合
    {
      const pIdx = randInt(0, 2);
      const pct = (pTotals[pIdx] / grandTotal) * 100;
      const built = buildNumericChoices(
        pct,
        [(series[pIdx].values[3] / qTotals[3]) * 100, pct + 3.4, pct - 3.4, (pTotals[pIdx] / (grandTotal - pTotals[pIdx])) * 100],
        (v) => `${v.toFixed(1)}%`,
        { minStep: 1.5, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q2`,
        type: "割合",
        statement: `年間出荷台数合計に占める「${series[pIdx].name}」の割合は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `${fmtNum(pTotals[pIdx])} ÷ ${fmtNum(grandTotal)} × 100 ＝ ${pct.toFixed(2)}% ≒ ${roundTo(pct, 1).toFixed(1)}%。`,
        evidence: `年間計：${series[pIdx].name}＝${fmtNum(pTotals[pIdx])}千台、全体＝${fmtNum(grandTotal)}千台`
      });
    }

    // Q3: 実数計算（図1×表2の組み合わせ！）
    {
      const pIdx = randInt(0, 2);
      const unitsSen = series[pIdx].values[3];
      const price = series[pIdx].priceMan;
      const salesOku = (unitsSen * price) / 10;
      const built = buildNumericChoices(
        salesOku,
        [unitsSen * price, (series[pIdx].values[0] * price) / 10, salesOku * 1.15, salesOku * 0.85],
        (v) => `${fmtNum(v, 0)}億円`,
        { minStep: 20, decimals: 0 }
      );
      const salesExpr = Number.isInteger(salesOku)
        ? `＝ ${fmtNum(salesOku, 0)}億円`
        : `＝ ${salesOku.toFixed(1)}億円 ≒ ${fmtNum(salesOku, 0)}億円`;
      questions.push({
        id: `${uid}-q3`,
        type: "実数計算",
        statement: `Q4における「${series[pIdx].name}」の出荷金額（出荷台数×平均単価）は約何億円か。最も近いものを選びなさい。`,
        ...built,
        explanation: `Q4出荷台数 ${fmtNum(unitsSen)}千台 × 表2単価 ${price}万円 ＝ ${fmtNum(unitsSen * price)}千万円 ${salesExpr}。`,
        evidence: `Q4「${series[pIdx].name}」＝${fmtNum(unitsSen)}千台、表2単価＝${price}万円`
      });
    }

    // Q4: 文字式
    {
      const correctExpr = `n × p ÷ 10`;
      const wrongs = [`n × p`, `n × p × 10`, `n × p ÷ 100`, `n ÷ p × 10`];
      const built = buildTextChoices(correctExpr, wrongs);
      questions.push({
        id: `${uid}-q4`,
        type: "文字式",
        statement: `出荷台数を n 千台、1台あたり単価を p 万円とするとき、出荷金額の合計（億円）を表す式はどれか。`,
        ...built,
        explanation: `n 千台 × p 万円 ＝ 10,000,000 × n × p 円 ＝ 0.1 × n × p 億円 ＝ n × p ÷ 10 億円。`,
        evidence: `単位換算：千台 × 万円 ＝ 0.1億円`
      });
    }

    // Q5: 正しいのはどれか
    {
      const maxQIdx = qTotals.indexOf(Math.max(...qTotals));
      const minPIdx = pTotals.indexOf(Math.min(...pTotals));
      const maxPIdx = pTotals.indexOf(Math.max(...pTotals));
      const correctStmt = `3製品合計の出荷台数が最も多い四半期は ${quarters[maxQIdx]}（Q${maxQIdx + 1}）である。`;
      const wrongs = [
        `年間出荷台数が最も多い製品は「${series[minPIdx].name}」である。`,
        `年間出荷台数が最も少ない製品「${series[minPIdx].name}」は、全体の50%以上を占めている。`,
        `Q1〜Q4の年間出荷台数合計は ${fmtNum(grandTotal + 1000)}千台 を超えている。`,
        `「${series[maxPIdx].name}」の年間出荷台数は、3製品合計の出荷台数より多い。`
      ];
      const built = buildTextChoices(correctStmt, wrongs);
      questions.push({
        id: `${uid}-q5`,
        type: "正しいのはどれか",
        statement: `図表から読み取れる記述として、正しいものはどれか。`,
        ...built,
        explanation: `各四半期の合計は ${qTotals.map((v, i) => `Q${i + 1}=${fmtNum(v)}`).join("、")}（千台）で、Q${maxQIdx + 1}が最大。`,
        evidence: `Q1〜Q4の3製品合計の比較`
      });
    }

    return {
      id: uid,
      templateId: "shipments",
      category: "製造・出荷",
      title: theme.title,
      body: "",
      chartHtml,
      questions
    };
  }

  // 7. ジャンル別放送時間の推移（2図表組み合わせ：図1 構成比100%積み上げ棒 ＋ 図2 総放送時間［折れ線 or 棒 or 表］）
  function genBroadcastTime(uid) {
    const startY = pick([2020, 2021, 2022]);
    const years = [startY, startY + 1, startY + 2];
    const genres = ["報道", "教養・教育", "娯楽", "スポーツ", "その他"];
    const shareByYear = years.map(() => generateShares(5, 8, 36));
    const totalHours = [
      Math.round(randInt(5200, 6200) / 50) * 50,
      Math.round(randInt(5400, 6500) / 50) * 50,
      Math.round(randInt(5600, 6800) / 50) * 50
    ];

    const series = genres.map((name, gIdx) => ({
      name,
      values: years.map((_, yIdx) => shareByYear[yIdx][gIdx])
    }));

    const leftSvg = renderStackedBarSvg({
      title: "図1：ジャンル別 放送時間構成比の推移",
      unit: "%",
      labels: years.map((y) => `${y}年`),
      series,
      isPercent: true,
      width: 450
    });

    const rightMode = pick(["table", "bar", "line"]);
    let rightHtml = "";
    let rightIsSvg = false;
    if (rightMode === "table") {
      rightHtml = renderTableHtml({
        caption: "表2：年間総放送時間の推移",
        headers: ["年", "年間総放送時間(時間)"],
        rows: years.map((y, i) => ({ cells: [`${y}年`, `${fmtNum(totalHours[i])} 時間`] }))
      });
    } else if (rightMode === "bar") {
      rightIsSvg = true;
      rightHtml = renderGroupedBarSvg({
        title: "図2：年間総放送時間の推移",
        unit: "時間",
        labels: years.map((y) => `${y}年`),
        series: [{ name: "総放送時間", values: totalHours }],
        showValues: true,
        width: 420
      });
    } else {
      rightIsSvg = true;
      rightHtml = renderLineChartSvg({
        title: "図2：年間総放送時間の推移",
        unit: "時間",
        labels: years.map((y) => `${y}年`),
        series: [{ name: "総放送時間", values: totalHours }],
        showValues: true,
        width: 420
      });
    }

    const chartHtml = wrapDualPanel(
      leftSvg,
      rightHtml,
      "下の2つの図表は、ある放送局のジャンル別構成比と年間総放送時間の推移を示したものである。",
      true,
      rightIsSvg
    );

    const questions = [];

    // Q1: 実数計算（図1×図2の組み合わせ）
    {
      const gIdx = randInt(0, 3);
      const yIdx = 2;
      const hrs = (totalHours[yIdx] * series[gIdx].values[yIdx]) / 100;
      const built = buildNumericChoices(
        hrs,
        [(totalHours[0] * series[gIdx].values[0]) / 100, (totalHours[yIdx] * series[gIdx].values[0]) / 100, hrs + 140, hrs - 140],
        (v) => `${fmtNum(v, 0)}時間`,
        { minStep: 40, decimals: 0 }
      );
      questions.push({
        id: `${uid}-q1`,
        type: "実数計算",
        statement: `${years[yIdx]}年における「${genres[gIdx]}」の年間放送時間は何時間か。最も近いものを選びなさい。`,
        ...built,
        explanation: `${years[yIdx]}年の総放送時間 ${fmtNum(totalHours[yIdx])}時間 × 構成比 ${series[gIdx].values[yIdx]}% ＝ ${fmtNum(hrs, 1)} ≒ ${fmtNum(hrs, 0)}時間。`,
        evidence: `${years[yIdx]}年：総放送時間＝${fmtNum(totalHours[yIdx])}時間、「${genres[gIdx]}」＝${series[gIdx].values[yIdx]}%`
      });
    }

    // Q2: 増減率（図1×図2の組み合わせ）
    {
      const gIdx = randInt(0, 3);
      const h0 = (totalHours[0] * series[gIdx].values[0]) / 100;
      const h2 = (totalHours[2] * series[gIdx].values[2]) / 100;
      const rate = ((h2 - h0) / h0) * 100;
      const built = buildNumericChoices(
        rate,
        [
          series[gIdx].values[2] - series[gIdx].values[0],
          ((series[gIdx].values[2] - series[gIdx].values[0]) / series[gIdx].values[0]) * 100,
          ((h2 - h0) / h2) * 100,
          rate + 6.0
        ],
        (v) => `${v.toFixed(1)}%`,
        { allowNegative: true, minStep: 2.5, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q2`,
        type: "増減率",
        statement: `${years[0]}年から${years[2]}年にかけての「${genres[gIdx]}」の実際の放送時間の増減率は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `${years[0]}年は ${h0.toFixed(1)}時間、${years[2]}年は ${h2.toFixed(1)}時間。増減率は (${h2.toFixed(1)} − ${h0.toFixed(1)}) ÷ ${h0.toFixed(1)} × 100 ＝ ${rate.toFixed(1)}%。`,
        evidence: `${genres[gIdx]}：${years[0]}年=${series[gIdx].values[0]}%（総${fmtNum(totalHours[0])}h）、${years[2]}年=${series[gIdx].values[2]}%（総${fmtNum(totalHours[2])}h）`
      });
    }

    // Q3: 割合
    {
      const gA = 0;
      const gB = 1;
      const sumShare = series[gA].values[2] + series[gB].values[2];
      const built = buildNumericChoices(
        sumShare,
        [series[gA].values[0] + series[gB].values[0], Math.abs(series[gA].values[2] - series[gB].values[2]), sumShare + 4, sumShare - 4],
        (v) => `${v.toFixed(0)}%`,
        { minStep: 2, decimals: 0 }
      );
      questions.push({
        id: `${uid}-q3`,
        type: "割合",
        statement: `${years[2]}年において、「${genres[gA]}」と「${genres[gB]}」を合わせた放送時間は、年間総放送時間の何%か。`,
        ...built,
        explanation: `${years[2]}年の「${genres[gA]}」${series[gA].values[2]}% ＋「${genres[gB]}」${series[gB].values[2]}% ＝ ${sumShare}%。`,
        evidence: `図1（${years[2]}年）：「${genres[gA]}」＝${series[gA].values[2]}%、「${genres[gB]}」＝${series[gB].values[2]}%`
      });
    }

    // Q4: 文字式
    {
      const correctExpr = `(T × p) ÷ (100 × 365)`;
      const wrongs = [`(T × p) ÷ 365`, `(T × 100) ÷ (p × 365)`, `(T × p × 365) ÷ 100`, `(T ÷ p) × 365`];
      const built = buildTextChoices(correctExpr, wrongs);
      questions.push({
        id: `${uid}-q4`,
        type: "文字式",
        statement: `ある年の年間総放送時間を T 時間、特定ジャンルの構成比を p% とするとき、そのジャンルの1日あたり平均放送時間（1年＝365日）を表す式はどれか。`,
        ...built,
        explanation: `年間放送時間は T × (p / 100) 時間。365日で割ると (T × p) ÷ (100 × 365) 時間/日。`,
        evidence: `年間時間＝T × p ÷ 100、1日平均＝÷365`
      });
    }

    // Q5: 正しいのはどれか
    {
      const actual2 = genres.map((g, i) => ({ name: g, hrs: (totalHours[2] * series[i].values[2]) / 100, share: series[i].values[2] }));
      const top2 = [...actual2].sort((a, b) => b.hrs - a.hrs)[0];
      const bot2 = [...actual2].sort((a, b) => a.hrs - b.hrs)[0];
      const correctStmt = `${years[2]}年において、放送時間が最も長いジャンルは「${top2.name}」である。`;
      const wrongs = [
        `${years[2]}年において、「${bot2.name}」の放送時間は「${top2.name}」より長い。`,
        `${years[2]}年の「${top2.name}」の放送時間は、年間総放送時間の半分を超えている。`,
        `3年間で年間総放送時間は常に 4,000時間 を下回っている。`,
        `${years[0]}年の5ジャンルの構成比を合計すると120%になる。`
      ];
      const built = buildTextChoices(correctStmt, wrongs);
      questions.push({
        id: `${uid}-q5`,
        type: "正しいのはどれか",
        statement: `図表から読み取れる記述として、正しいものはどれか。`,
        ...built,
        explanation: `${years[2]}年は総放送時間が共通のため、構成比が最大の「${top2.name}」（${top2.share}%）が最長。`,
        evidence: `図1の${years[2]}年の構成比`
      });
    }

    return {
      id: uid,
      templateId: "broadcast_time",
      category: "メディア・放送",
      title: "ジャンル別 放送時間の推移",
      body: "",
      chartHtml,
      questions
    };
  }

  // 8. 電源別 発電電力量の推移（単一図表：積み上げ棒 / 表 / 折れ線 を毎回ランダム切替）
  function genPowerGeneration(uid) {
    const startY = pick([2019, 2020, 2021]);
    const years = [startY, startY + 1, startY + 2, startY + 3];
    const sources = ["火力", "太陽光", "水力", "風力・その他"];
    const base = [randInt(6400, 7400), randInt(650, 900), randInt(720, 860), randInt(260, 420)].map((v) => Math.round(v / 10) * 10);

    const series = sources.map((name, idx) => {
      let cur = base[idx];
      const vals = [cur];
      for (let i = 1; i < 4; i++) {
        const delta = idx === 0 ? randInt(-6, 1) : idx === 1 ? randInt(7, 16) : randInt(-2, 8);
        cur = Math.max(100, Math.round((cur * (1 + delta / 100)) / 10) * 10);
        vals.push(cur);
      }
      return { name, values: vals };
    });

    const totals = years.map((_, yi) => sum(series.map((s) => s.values[yi])));
    const mode = pick(["stacked", "table", "line"]);
    let chartHtml = "";
    if (mode === "table") {
      const table = renderTableHtml({
        caption: "電源別 発電電力量の推移（単位：億kWh）",
        headers: ["電源", ...years.map((y) => `${y}年`)],
        rows: [
          ...series.map((s) => ({ cells: [s.name, ...s.values.map((v) => fmtNum(v))] })),
          { _total: true, cells: ["合計", ...totals.map((v) => fmtNum(v))] }
        ],
        note: "※「太陽光」「水力」「風力・その他」を合わせて再生可能エネルギーとする。"
      });
      chartHtml = wrapSinglePanel(table, "下の表は、ある国の電源別発電電力量の推移を示したものである。", false);
    } else if (mode === "stacked") {
      const svg = renderStackedBarSvg({
        title: "電源別 発電電力量の推移（火力以外は再生可能エネルギー）",
        unit: "億kWh",
        labels: years.map((y) => `${y}年`),
        series,
        showTotalTop: true,
        width: 520
      });
      chartHtml = wrapSinglePanel(svg, "下のグラフは、ある国の電源別発電電力量の推移を示したものである。", true);
    } else {
      const svg = renderLineChartSvg({
        title: "電源別 発電電力量の推移（火力以外は再生可能エネルギー）",
        unit: "億kWh",
        labels: years.map((y) => `${y}年`),
        series,
        showValues: true,
        width: 540
      });
      chartHtml = wrapSinglePanel(svg, "下の折れ線グラフは、ある国の電源別発電電力量の推移を示したものである。", true);
    }

    const questions = [];

    // Q1: 割合
    {
      const renew3 = totals[3] - series[0].values[3];
      const pct = (renew3 / totals[3]) * 100;
      const built = buildNumericChoices(
        pct,
        [((totals[0] - series[0].values[0]) / totals[0]) * 100, (series[0].values[3] / totals[3]) * 100, pct + 3.5, pct - 3.5],
        (v) => `${v.toFixed(1)}%`,
        { minStep: 1.5, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q1`,
        type: "割合",
        statement: `${years[3]}年において、再生可能エネルギー（火力以外の3区分合計）が発電電力量全体に占める割合は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `再エネ合計は ${fmtNum(renew3)}億kWh、全体は ${fmtNum(totals[3])}億kWh。割合は ${fmtNum(renew3)} ÷ ${fmtNum(totals[3])} × 100 ＝ ${pct.toFixed(1)}%。`,
        evidence: `${years[3]}年：合計＝${fmtNum(totals[3])}億kWh、火力＝${fmtNum(series[0].values[3])}億kWh`
      });
    }

    // Q2: 増減率
    {
      const s0 = series[1].values[0];
      const s3 = series[1].values[3];
      const rate = ((s3 - s0) / s0) * 100;
      const built = buildNumericChoices(
        rate,
        [((s3 - s0) / s3) * 100, ((series[1].values[2] - s0) / s0) * 100, rate + 5.5, rate - 5.5],
        (v) => `${v.toFixed(1)}%`,
        { minStep: 2, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q2`,
        type: "増減率",
        statement: `${years[0]}年から${years[3]}年にかけての「太陽光」の発電電力量の増加率は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `（${fmtNum(s3)} − ${fmtNum(s0)}）÷ ${fmtNum(s0)} × 100 ＝ ${rate.toFixed(2)}% ≒ ${roundTo(rate, 1).toFixed(1)}%。`,
        evidence: `太陽光：${years[0]}年＝${fmtNum(s0)}億kWh、${years[3]}年＝${fmtNum(s3)}億kWh`
      });
    }

    // Q3: 実数計算
    {
      const renew0 = totals[0] - series[0].values[0];
      const renew3 = totals[3] - series[0].values[3];
      const diff = renew3 - renew0;
      const built = buildNumericChoices(
        diff,
        [series[1].values[3] - series[1].values[0], totals[3] - totals[0], diff + 120, diff - 120],
        (v) => `${fmtNum(v, 0)}億kWh`,
        { allowNegative: false, minStep: 50, decimals: 0 }
      );
      questions.push({
        id: `${uid}-q3`,
        type: "実数計算",
        statement: `${years[0]}年から${years[3]}年にかけて、再生可能エネルギー（火力以外の3区分合計）の発電電力量は何億kWh増加したか。`,
        ...built,
        explanation: `${years[0]}年の再エネ合計は ${fmtNum(renew0)}億kWh、${years[3]}年は ${fmtNum(renew3)}億kWh。差は ${fmtNum(diff, 0)}億kWh。`,
        evidence: `再エネ合計：${years[0]}年＝${fmtNum(renew0)}億kWh、${years[3]}年＝${fmtNum(renew3)}億kWh`
      });
    }

    // Q4: 文字式
    {
      const r = randInt(8, 18);
      const factor = (1 + r / 100).toFixed(2);
      const correctExpr = `x × ${factor} × ${factor}`;
      const wrongs = [
        `x × ${(1 + (2 * r) / 100).toFixed(2)}`,
        `x × ${factor}`,
        `x ÷ (${factor} × ${factor})`,
        `x × ${(r / 100).toFixed(2)} × ${(r / 100).toFixed(2)}`
      ];
      const built = buildTextChoices(correctExpr, wrongs);
      questions.push({
        id: `${uid}-q4`,
        type: "文字式",
        statement: `${years[3]}年の「太陽光」の発電電力量を x 億kWhとする。毎年 ${r}% ずつ増加し続けた場合、2年後の発電電力量を表す式はどれか。`,
        ...built,
        explanation: `1年ごとに ${factor} 倍になるため、2年後は x × ${factor} × ${factor}。`,
        evidence: `複利的な増加：x × (1 ＋ ${r}/100)²`
      });
    }

    // Q5: 正しいのはどれか
    {
      const correctStmt = `「太陽光」の発電電力量は、${years[0]}年から${years[3]}年まで毎年増加している。`;
      const wrongs = [
        `${years[3]}年において、「火力」は全体の発電電力量の50%を下回っている。`,
        `${years[3]}年において、「水力」は「火力」より発電電力量が多い。`,
        `${years[0]}年から${years[3]}年にかけて、「太陽光」の発電電力量は減少した年がある。`,
        `${years[3]}年の「風力・その他」は、同年の「火力」の半分以上を占めている。`
      ];
      const built = buildTextChoices(correctStmt, wrongs);
      questions.push({
        id: `${uid}-q5`,
        type: "正しいのはどれか",
        statement: `図表から読み取れる記述として、正しいものはどれか。`,
        ...built,
        explanation: `太陽光は ${series[1].values.map((v, i) => `${years[i]}年=${fmtNum(v)}`).join(" → ")} と毎年増加している。`,
        evidence: `太陽光の推移`
      });
    }

    return {
      id: uid,
      templateId: "power_generation",
      category: "エネルギー・環境",
      title: "電源別 発電電力量の推移",
      body: "",
      chartHtml,
      questions
    };
  }

  // 9. 訪日外国人旅行客数と1人あたり消費額（毎回ランダム：複合グラフ1つ / 表1つ / 図1旅行客数＋図2消費額 の2図表）
  function genInboundTourism(uid) {
    const markets = ["韓国", "台湾", "中国", "米国", "豪州・欧州"];
    const visitorsMan = [randInt(420, 680), randInt(300, 480), randInt(260, 520), randInt(160, 260), randInt(180, 300)].map(
      (v) => Math.round(v / 10) * 10
    );
    const spendSen = [randInt(95, 130), randInt(155, 200), randInt(220, 300), randInt(260, 340), randInt(280, 370)].map(
      (v) => Math.round(v / 5) * 5
    );

    const totalSpendOku = markets.map((_, i) => (visitorsMan[i] * spendSen[i]) / 10);
    const sumVisitors = sum(visitorsMan);
    const sumSpend = sum(totalSpendOku);

    const mode = pick(["combo_single", "dual_bar_table", "dual_hbar_hbar"]);
    let chartHtml = "";
    if (mode === "combo_single") {
      const svg = renderComboChartSvg({
        title: "国・地域別 訪日旅行客数と1人あたり消費額",
        labels: markets,
        barName: "旅行客数",
        barValues: visitorsMan,
        barUnit: "万人",
        lineName: "1人あたり消費額",
        lineValues: spendSen,
        lineUnit: "千円",
        showValues: true,
        width: 540
      });
      chartHtml = wrapSinglePanel(svg, "下の複合グラフは、主要5地域からの訪日旅行客数（棒）と1人あたり消費額（折れ線）を示したものである。", true);
    } else if (mode === "dual_bar_table") {
      const leftSvg = renderGroupedBarSvg({
        title: "図1：国・地域別 訪日旅行客数",
        unit: "万人",
        labels: markets,
        series: [{ name: "旅行客数", values: visitorsMan }],
        showValues: true,
        width: 440
      });
      const rightTable = renderTableHtml({
        caption: "表2：国・地域別 1人あたり消費額",
        headers: ["国・地域", "1人あたり消費額(千円)"],
        rows: [
          ...markets.map((m, i) => ({ cells: [m, `${fmtNum(spendSen[i])} 千円`] })),
          { _total: true, cells: ["5地域加重平均", `${((sumSpend * 10) / sumVisitors).toFixed(1)} 千円`] }
        ]
      });
      chartHtml = wrapDualPanel(leftSvg, rightTable, "下の図1（旅行客数）と表2（1人あたり消費額）を読み取り、問いに答えなさい。", true, false);
    } else {
      const leftSvg = renderHorizontalBarSvg({
        title: "図1：国・地域別 訪日旅行客数",
        unit: "万人",
        labels: markets,
        values: visitorsMan,
        width: 420
      });
      const rightSvg = renderHorizontalBarSvg({
        title: "図2：国・地域別 1人あたり消費額",
        unit: "千円",
        labels: markets,
        values: spendSen,
        width: 420
      });
      chartHtml = wrapDualPanel(leftSvg, rightSvg, "下の図1（旅行客数）と図2（1人あたり消費額）を読み取り、問いに答えなさい。", true, true);
    }

    const questions = [];

    // Q1: 実数計算
    {
      const idx = randInt(0, 4);
      const oku = totalSpendOku[idx];
      const built = buildNumericChoices(
        oku,
        [visitorsMan[idx] * spendSen[idx], oku / 10, oku * 1.15, oku * 0.85],
        (v) => `${fmtNum(v, 0)}億円`,
        { minStep: 200, decimals: 0 }
      );
      questions.push({
        id: `${uid}-q1`,
        type: "実数計算",
        statement: `「${markets[idx]}」からの訪日旅行客による総消費額は何億円か。`,
        ...built,
        explanation: `${fmtNum(visitorsMan[idx])}万人 × ${fmtNum(spendSen[idx])}千円 ＝ ${fmtNum(visitorsMan[idx] * spendSen[idx])}千万円 ＝ ${fmtNum(oku, 0)}億円。`,
        evidence: `${markets[idx]}：旅行客数＝${fmtNum(visitorsMan[idx])}万人、1人あたり消費額＝${fmtNum(spendSen[idx])}千円`
      });
    }

    // Q2: 割合
    {
      const idx = randInt(0, 3);
      const pct = (visitorsMan[idx] / sumVisitors) * 100;
      const built = buildNumericChoices(
        pct,
        [(totalSpendOku[idx] / sumSpend) * 100, pct + 3.5, pct - 3.5, (visitorsMan[idx] / (sumVisitors - visitorsMan[idx])) * 100],
        (v) => `${v.toFixed(1)}%`,
        { minStep: 1.5, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q2`,
        type: "割合",
        statement: `5地域合計の旅行客数に占める「${markets[idx]}」の割合は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `${fmtNum(visitorsMan[idx])} ÷ ${fmtNum(sumVisitors)} × 100 ＝ ${pct.toFixed(2)}% ≒ ${roundTo(pct, 1).toFixed(1)}%。`,
        evidence: `${markets[idx]}＝${fmtNum(visitorsMan[idx])}万人、5地域計＝${fmtNum(sumVisitors)}万人`
      });
    }

    // Q3: 増減率
    {
      const idx = 3;
      const targetIncV = randInt(10, 25);
      const targetIncS = randInt(5, 15);
      const totalRate = ((1 + targetIncV / 100) * (1 + targetIncS / 100) - 1) * 100;
      const built = buildNumericChoices(
        totalRate,
        [targetIncV + targetIncS, targetIncV - targetIncS, totalRate + 4.5, totalRate - 4.5],
        (v) => `${v.toFixed(1)}%`,
        { minStep: 1.5, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q3`,
        type: "増減率",
        statement: `翌年、「${markets[idx]}」の旅行客数が ${targetIncV}% 増加し、1人あたり消費額も ${targetIncS}% 増加した場合、同国の総消費額は何%増加するか。最も近いものを選びなさい。`,
        ...built,
        explanation: `((1 ＋ ${targetIncV}/100) × (1 ＋ ${targetIncS}/100) − 1) × 100 ＝ ${totalRate.toFixed(2)}% ≒ ${roundTo(totalRate, 1).toFixed(1)}%。`,
        evidence: `総消費額＝人数×1人あたり消費額`
      });
    }

    // Q4: 文字式
    {
      const correctExpr = `v × s ÷ 10`;
      const wrongs = [`v × s`, `v × s ÷ 100`, `v × s × 10`, `s ÷ v × 10`];
      const built = buildTextChoices(correctExpr, wrongs);
      questions.push({
        id: `${uid}-q4`,
        type: "文字式",
        statement: `旅行客数を v 万人、1人あたり消費額を s 千円とするとき、総消費額（億円）を表す式はどれか。`,
        ...built,
        explanation: `v 万人 × s 千円 ＝ 10,000,000 × v × s 円 ＝ 0.1 × v × s 億円 ＝ v × s ÷ 10 億円。`,
        evidence: `単位換算：万人 × 千円 ＝ 0.1億円`
      });
    }

    // Q5: 正しいのはどれか
    {
      const maxSpendIdx = totalSpendOku.indexOf(Math.max(...totalSpendOku));
      const maxVisIdx = visitorsMan.indexOf(Math.max(...visitorsMan));
      const maxPerIdx = spendSen.indexOf(Math.max(...spendSen));
      const minPerIdx = spendSen.indexOf(Math.min(...spendSen));
      const correctStmt = `5地域の中で、総消費額（旅行客数×1人あたり消費額）が最も大きいのは「${markets[maxSpendIdx]}」である。`;
      const wrongs = [
        `1人あたり消費額が最も高いのは「${markets[minPerIdx]}」である。`,
        `旅行客数が最も多い「${markets[maxVisIdx]}」は、5地域合計の50%を超えている。`,
        `「${markets[maxPerIdx]}」の1人あたり消費額は、5地域の加重平均を下回っている。`,
        `5地域の旅行客数合計は 5,000万人 を超えている。`
      ];
      const built = buildTextChoices(correctStmt, wrongs);
      questions.push({
        id: `${uid}-q5`,
        type: "正しいのはどれか",
        statement: `図表から読み取れる記述として、正しいものはどれか。`,
        ...built,
        explanation: `各地域の総消費額は ${markets.map((m, i) => `${m}=${fmtNum(totalSpendOku[i], 0)}億円`).join("、")} となり、「${markets[maxSpendIdx]}」が最大。`,
        evidence: `各地域の旅行客数×1人あたり消費額÷10`
      });
    }

    return {
      id: uid,
      templateId: "inbound_tourism",
      category: "観光・消費",
      title: "国・地域別 訪日旅行客数と消費額",
      body: "",
      chartHtml,
      questions
    };
  }

  // 10. 店舗別・区分別 売上高と来店客数（毎回ランダム：単一クロス集計表 / 図1売上棒＋表2客数 の2図表）
  function genStoreSales(uid) {
    const stores = ["A店", "B店", "C店", "D店", "E店"];
    const weekday = stores.map(() => Math.round(randInt(420, 880) / 10) * 10);
    const weekend = stores.map(() => Math.round(randInt(320, 760) / 10) * 10);
    const totalSales = stores.map((_, i) => weekday[i] + weekend[i]);
    const unitPriceBands = shuffle([2450, 2850, 3250, 3650, 4100]);
    const customers = stores.map((_, i) => {
      const targetUp = unitPriceBands[i] + randInt(-80, 80);
      return Math.round((totalSales[i] * 10000) / targetUp / 10) * 10;
    });

    const sumWd = sum(weekday);
    const sumWe = sum(weekend);
    const sumAll = sum(totalSales);
    const sumCust = sum(customers);

    const mode = pick(["single_table", "dual_stack_table"]);
    let chartHtml = "";
    if (mode === "single_table") {
      const table = renderTableHtml({
        caption: "店舗別 月間売上高（万円）と来店客数（人）",
        headers: ["店舗", "平日(万円)", "休日(万円)", "合計(万円)", "来店客数(人)"],
        rows: [
          ...stores.map((s, i) => ({
            cells: [s, fmtNum(weekday[i]), fmtNum(weekend[i]), fmtNum(totalSales[i]), fmtNum(customers[i])]
          })),
          { _total: true, cells: ["5店舗計", fmtNum(sumWd), fmtNum(sumWe), fmtNum(sumAll), fmtNum(sumCust)] }
        ]
      });
      chartHtml = wrapSinglePanel(table, "下の表は、あるチェーンの5店舗における月間売上高と来店客数を示したものである。", false);
    } else {
      const leftSvg = renderStackedBarSvg({
        title: "図1：店舗別 平日・休日売上高（月間）",
        unit: "万円",
        labels: stores,
        series: [
          { name: "平日売上", values: weekday },
          { name: "休日売上", values: weekend }
        ],
        showTotalTop: true,
        width: 450
      });
      const rightTable = renderTableHtml({
        caption: "表2：店舗別 月間来店客数",
        headers: ["店舗", "来店客数(人)"],
        rows: [
          ...stores.map((s, i) => ({ cells: [s, `${fmtNum(customers[i])} 人`] })),
          { _total: true, cells: ["5店舗計", `${fmtNum(sumCust)} 人`] }
        ]
      });
      chartHtml = wrapDualPanel(leftSvg, rightTable, "下の図1（月間売上高）と表2（来店客数）を読み取り、問いに答えなさい。", true, false);
    }

    const questions = [];

    // Q1: 実数計算
    {
      const idx = randInt(0, 4);
      const unitPrice = (totalSales[idx] * 10000) / customers[idx];
      const built = buildNumericChoices(
        unitPrice,
        [(weekday[idx] * 10000) / customers[idx], unitPrice + 280, unitPrice - 280, (sumAll * 10000) / sumCust],
        (v) => `${fmtNum(v, 0)}円`,
        { minStep: 120, decimals: 0 }
      );
      questions.push({
        id: `${uid}-q1`,
        type: "実数計算",
        statement: `「${stores[idx]}」の客単価（来店客1人あたり売上高）は約何円か。最も近いものを選びなさい。`,
        ...built,
        explanation: `${fmtNum(totalSales[idx])}万円（${fmtNum(totalSales[idx] * 10000)}円）÷ ${fmtNum(customers[idx])}人 ＝ ${unitPrice.toFixed(0)}円。`,
        evidence: `${stores[idx]}：合計売上＝${fmtNum(totalSales[idx])}万円、来店客数＝${fmtNum(customers[idx])}人`
      });
    }

    // Q2: 割合
    {
      const idx = randInt(0, 4);
      const pct = (weekend[idx] / totalSales[idx]) * 100;
      const built = buildNumericChoices(
        pct,
        [(weekday[idx] / totalSales[idx]) * 100, (weekend[idx] / weekday[idx]) * 100, pct + 3.8, pct - 3.8],
        (v) => `${v.toFixed(1)}%`,
        { minStep: 1.5, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q2`,
        type: "割合",
        statement: `「${stores[idx]}」の月間売上高合計に占める休日売上の割合は何%か。最も近いものを選びなさい。`,
        ...built,
        explanation: `${fmtNum(weekend[idx])} ÷ ${fmtNum(totalSales[idx])} × 100 ＝ ${pct.toFixed(2)}% ≒ ${roundTo(pct, 1).toFixed(1)}%。`,
        evidence: `${stores[idx]}：休日＝${fmtNum(weekend[idx])}万円、合計＝${fmtNum(totalSales[idx])}万円`
      });
    }

    // Q3: 増減率
    {
      const idx = randInt(0, 4);
      const cur = totalSales[idx];
      const target = Math.ceil((cur * 1.18) / 50) * 50;
      const needRate = ((target - cur) / cur) * 100;
      const built = buildNumericChoices(
        needRate,
        [((target - cur) / target) * 100, needRate + 3.2, needRate - 3.2, (target / cur) * 100],
        (v) => `${v.toFixed(1)}%`,
        { minStep: 1.5, decimals: 1 }
      );
      questions.push({
        id: `${uid}-q3`,
        type: "増減率",
        statement: `翌月、「${stores[idx]}」の合計売上高を ${fmtNum(target)}万円 に引き上げるには、今月から何%増加させる必要があるか。最も近いものを選びなさい。`,
        ...built,
        explanation: `（${fmtNum(target)} − ${fmtNum(cur)}）÷ ${fmtNum(cur)} × 100 ＝ ${needRate.toFixed(2)}% ≒ ${roundTo(needRate, 1).toFixed(1)}%。`,
        evidence: `${stores[idx]}の今月合計売上高＝${fmtNum(cur)}万円、目標＝${fmtNum(target)}万円`
      });
    }

    // Q4: 文字式
    {
      const correctExpr = `10000 × (w ＋ h) ÷ c`;
      const wrongs = [`(w ＋ h) ÷ c`, `1000 × (w ＋ h) ÷ c`, `10000 × c ÷ (w ＋ h)`, `10000 × (w × h) ÷ c`];
      const built = buildTextChoices(correctExpr, wrongs);
      questions.push({
        id: `${uid}-q4`,
        type: "文字式",
        statement: `ある店舗の平日売上を w 万円、休日売上を h 万円、月間来店客数を c 人とするとき、客単価（円）を表す式はどれか。`,
        ...built,
        explanation: `月間売上高は (w ＋ h) 万円 ＝ 10,000 × (w ＋ h) 円。これを c 人で割る。`,
        evidence: `客単価＝売上高（円）÷来店客数（人）`
      });
    }

    // Q5: 正しいのはどれか
    {
      const unitPrices = stores.map((s, i) => ({ name: s, up: (totalSales[i] * 10000) / customers[i] }));
      const maxUp = [...unitPrices].sort((a, b) => b.up - a.up)[0];
      const minSalesIdx = totalSales.indexOf(Math.min(...totalSales));
      const maxSalesIdx = totalSales.indexOf(Math.max(...totalSales));
      const correctStmt = `5店舗の中で、客単価が最も高い店舗は「${maxUp.name}」である。`;
      const wrongs = [
        `月間売上高合計が最も大きい店舗は「${stores[minSalesIdx]}」である。`,
        `「${stores[maxSalesIdx]}」の月間売上高は、5店舗合計の50%を超えている。`,
        `5店舗合計の休日売上高は、5店舗合計の月間売上高合計を上回っている。`,
        `「${stores[minSalesIdx]}」の平日売上高は、同店の合計売上高より大きい。`
      ];
      const built = buildTextChoices(correctStmt, wrongs);
      questions.push({
        id: `${uid}-q5`,
        type: "正しいのはどれか",
        statement: `図表から読み取れる記述として、正しいものはどれか。`,
        ...built,
        explanation: `各店舗の客単価は ${unitPrices.map((u) => `${u.name}≒${fmtNum(u.up, 0)}円`).join("、")} となり、「${maxUp.name}」が最大。`,
        evidence: `各店舗の合計売上高×10,000÷来店客数`
      });
    }

    return {
      id: uid,
      templateId: "store_sales",
      category: "小売・店舗運営",
      title: "店舗別 売上高と来店客数",
      body: "",
      chartHtml,
      questions
    };
  }

  // ========= テンプレート一覧 =========
  const TEMPLATES = [
    { id: "employment", title: "産業別 就業者数の推移", category: "労働・雇用", gen: genEmployment },
    { id: "service_share", title: "サービス業の区分別構成比", category: "サービス業", gen: genServiceShare },
    { id: "sales_trend", title: "部門別 売上高の推移", category: "売上高", gen: genSalesTrend },
    { id: "overseas_investment", title: "地域別 海外直接投資額の推移", category: "国際経済", gen: genOverseasInvestment },
    { id: "rd_expenditure", title: "実施主体別 研究費支出額", category: "科学技術・研究", gen: genRdExpenditure },
    { id: "shipments", title: "製品別・四半期別 出荷台数", category: "製造・出荷", gen: genShipments },
    { id: "broadcast_time", title: "ジャンル別 放送時間の推移", category: "メディア・放送", gen: genBroadcastTime },
    { id: "power_generation", title: "電源別 発電電力量の推移", category: "エネルギー・環境", gen: genPowerGeneration },
    { id: "inbound_tourism", title: "訪日旅行客数と消費額", category: "観光・消費", gen: genInboundTourism },
    { id: "store_sales", title: "店舗別 売上高と来店客数", category: "小売・店舗運営", gen: genStoreSales }
  ];

  const QUESTION_TYPES = ["割合", "増減率", "実数計算", "文字式", "正しいのはどれか"];

  // 同じテンプレートが連続しないように29問分のテンプレート列を作成
  function buildTemplateSequence(totalCount) {
    const seq = [];
    let lastId = null;
    while (seq.length < totalCount) {
      let chunk = shuffle(TEMPLATES);
      if (lastId && chunk[0].id === lastId && chunk.length > 1) {
        [chunk[0], chunk[1]] = [chunk[1], chunk[0]];
      }
      for (const tpl of chunk) {
        if (seq.length >= totalCount) break;
        seq.push(tpl);
        lastId = tpl.id;
      }
    }
    return seq;
  }

  // 5つの設問タイプを均等に配分した配列を作成
  function buildTypeSequence(totalCount) {
    const seq = [];
    while (seq.length < totalCount) {
      seq.push(...shuffle(QUESTION_TYPES));
    }
    return seq.slice(0, totalCount);
  }

  // 本番29問セットを動的生成（1問1図表：29問すべて毎回新しい図表・乱数・形式で生成）
  function generateExamSet() {
    const TOTAL = 29;
    const tplSeq = buildTemplateSequence(TOTAL);
    const typeSeq = buildTypeSequence(TOTAL);
    const runSeed = Date.now().toString(36);

    return tplSeq.map((tpl, idx) => {
      const passage = tpl.gen(`num-${runSeed}-${idx}`);
      const targetType = typeSeq[idx];
      const question =
        passage.questions.find((q) => q.type === targetType) || pick(passage.questions);
      return {
        passage,
        question,
        passageIndexInRun: idx,
        totalPassagesInRun: TOTAL,
        subIndex: 0,
        totalInPassage: 1
      };
    });
  }

  // 練習モード用セットを動的生成（1問ごとに毎回新しい図表を生成）
  function generatePracticeSet(templateId, countMode) {
    const runSeed = Date.now().toString(36);
    if (templateId === "random") {
      if (countMode === "all") {
        return generateExamSet();
      }
      const total = 10;
      const tplSeq = buildTemplateSequence(total);
      const typeSeq = buildTypeSequence(total);
      return tplSeq.map((tpl, idx) => {
        const passage = tpl.gen(`num-pr-${runSeed}-${idx}`);
        const question =
          passage.questions.find((q) => q.type === typeSeq[idx]) || pick(passage.questions);
        return {
          passage,
          question,
          passageIndexInRun: idx,
          totalPassagesInRun: total,
          subIndex: 0,
          totalInPassage: 1
        };
      });
    }

    const tpl = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];
    const total = countMode === "all" ? 10 : 5;
    const typeSeq = buildTypeSequence(total);
    return typeSeq.map((targetType, idx) => {
      const passage = tpl.gen(`num-ps-${runSeed}-${idx}`);
      const question =
        passage.questions.find((q) => q.type === targetType) || pick(passage.questions);
      return {
        passage,
        question,
        passageIndexInRun: idx,
        totalPassagesInRun: total,
        subIndex: 0,
        totalInPassage: 1
      };
    });
  }

  window.ChartProblemGenerator = {
    templates: TEMPLATES.map(({ id, title, category }) => ({ id, title, category })),
    generateExamSet,
    generatePracticeSet
  };
})();
