/* Activity Heatmap (365-day SVG) + Mood & Streak Analytics */
window.JournalCharts = (() => {
  function toDateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function computeStats(entries) {
    const uniqueDates = new Set(entries.map((e) => e.date).filter(Boolean));
    const totalWords = entries.reduce((sum, e) => sum + window.MarkdownEngine.countWords(e.content), 0);
    const avgEnergy = entries.length
      ? (entries.reduce((sum, e) => sum + (Number(e.energy) || 3), 0) / entries.length).toFixed(1)
      : '—';

    // Streak: consecutive days counting back from today or yesterday
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const cursor = new Date(today);
    if (!uniqueDates.has(toDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (uniqueDates.has(toDateKey(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    return {
      totalEntries: entries.length,
      activeDays: uniqueDates.size,
      totalWords,
      avgEnergy,
      streak
    };
  }

  function renderHeatmap(entries, weeks = 52) {
    const byDate = {};
    for (const e of entries) {
      if (!e.date) continue;
      if (!byDate[e.date]) byDate[e.date] = { count: 0, words: 0 };
      byDate[e.date].count += 1;
      byDate[e.date].words += window.MarkdownEngine.countWords(e.content);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    // Align end to Saturday of current week
    const end = new Date(today);
    end.setDate(end.getDate() + (6 - end.getDay()));

    const start = new Date(end);
    start.setDate(start.getDate() - (weeks * 7 - 1));

    const cell = 11;
    const gap = 3;
    const step = cell + gap;
    const leftPad = 24;
    const topPad = 18;
    const width = leftPad + weeks * step + 4;
    const height = topPad + 7 * step + 4;

    const cells = [];
    const monthLabels = [];
    let lastMonth = -1;

    const cursor = new Date(start);
    for (let w = 0; w < weeks; w++) {
      for (let d = 0; d < 7; d++) {
        const key = toDateKey(cursor);
        const x = leftPad + w * step;
        const y = topPad + d * step;

        if (d === 0 && cursor.getMonth() !== lastMonth && cursor <= today) {
          lastMonth = cursor.getMonth();
          monthLabels.push(
            `<text x="${x}" y="11" fill="var(--ink-muted)" font-size="9.5" font-family="var(--font-mono)">${lastMonth + 1}月</text>`
          );
        }

        if (cursor <= today) {
          const info = byDate[key];
          let level = 0;
          if (info) {
            if (info.words >= 400 || info.count >= 2) level = 4;
            else if (info.words >= 200) level = 3;
            else if (info.words >= 80) level = 2;
            else level = 1;
          }
          const tip = info ? `${key} · ${info.count} 篇 · ${info.words} 字` : `${key} · 暂无记录`;
          cells.push(
            `<rect class="heatmap-cell" data-date="${key}" x="${x}" y="${y}" width="${cell}" height="${cell}" fill="var(--heat-${level})"><title>${tip}</title></rect>`
          );
        }
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    const dayLabels = [
      { row: 1, text: '一' },
      { row: 3, text: '三' },
      { row: 5, text: '五' }
    ]
      .map(
        (l) =>
          `<text x="2" y="${topPad + l.row * step + 9}" fill="var(--ink-muted)" font-size="9.5">${l.text}</text>`
      )
      .join('');

    return `
      <div class="heatmap-wrap">
        <svg class="heatmap-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="每日记录活跃热力图">
          ${monthLabels.join('')}
          ${dayLabels}
          ${cells.join('')}
        </svg>
      </div>
      <div class="heatmap-legend">
        <span>点击有记录的日期格子可快速筛选当天日记</span>
        <div class="legend-swatches">
          <span>少</span>
          <span class="legend-box" style="background:var(--heat-0)"></span>
          <span class="legend-box" style="background:var(--heat-1)"></span>
          <span class="legend-box" style="background:var(--heat-2)"></span>
          <span class="legend-box" style="background:var(--heat-3)"></span>
          <span class="legend-box" style="background:var(--heat-4)"></span>
          <span>多</span>
        </div>
      </div>
    `;
  }

  function renderMoodDistribution(entries) {
    const counts = {};
    for (const m of window.JOURNAL_META.moods) counts[m.id] = 0;
    for (const e of entries) {
      if (counts[e.mood] !== undefined) counts[e.mood]++;
    }
    const max = Math.max(1, ...Object.values(counts));
    return `
      <div class="mood-bars">
        ${window.JOURNAL_META.moods
          .map((m) => {
            const count = counts[m.id];
            const pct = Math.round((count / max) * 100);
            return `
              <div class="mood-bar-row">
                <span><span style="color:${m.color}">${m.symbol}</span> ${m.label}</span>
                <div class="bar-track">
                  <div class="bar-fill" style="width:${pct}%;background:${m.color}"></div>
                </div>
                <span style="text-align:right;color:var(--ink-muted);font-family:var(--font-mono)">${count}</span>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  return { computeStats, renderHeatmap, renderMoodDistribution };
})();
