/* Daily Journal & Stage Reviews Views */
window.ViewsJournal = (() => {
  const esc = (s) => window.MarkdownEngine.escapeHtml(s);
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  function getMood(id) {
    return window.JOURNAL_META.moods.find((m) => m.id === id) || window.JOURNAL_META.moods[1];
  }

  function formatDateParts(dateStr) {
    const parts = String(dateStr || '').split('-');
    const d = new Date(`${dateStr}T00:00:00`);
    const weekday = Number.isNaN(d.getTime()) ? '' : WEEKDAYS[d.getDay()];
    return {
      day: parts[2] || '--',
      ym: parts.length >= 2 ? `${parts[0]}.${parts[1]}` : dateStr,
      weekday
    };
  }

  function renderEnergyDots(level) {
    const n = Math.min(5, Math.max(1, Number(level) || 3));
    return `<span class="energy-dots" title="精力 ${n}/5">${Array.from({ length: 5 }, (_, i) => `<span class="energy-dot ${i < n ? 'is-on' : ''}"></span>`).join('')}</span>`;
  }

  function getPlanDaysAhead(dateStr) {
    if (!dateStr) return 0;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(target.getTime())) return 0;
    return Math.round((target - today) / 86400000);
  }

  function renderJournal(state) {
    const { allEntries, filters, auth, vaultLockedCount, heatmapYear } = state;
    const stats = window.JournalCharts.computeStats(allEntries);
    const curYear = new Date().getFullYear();
    const yearSet = new Set([curYear + 1, curYear, curYear - 1, curYear - 2]);
    for (const e of allEntries) {
      const y = Number(String(e.date || '').slice(0, 4));
      if (y >= 2000 && y <= curYear + 10) yearSet.add(y);
    }
    const years = [...yearSet].sort((a, b) => b - a);

    const allTags = [...new Set(allEntries.flatMap((e) => e.tags || []))];
    const filtered = allEntries.filter((e) => {
      const daysAhead = getPlanDaysAhead(e.date);
      if (filters.timeScope === 'past' && daysAhead > 0) return false;
      if (filters.timeScope === 'plan' && daysAhead <= 0) return false;
      if (filters.mood !== 'all' && e.mood !== filters.mood) return false;
      if (filters.tag !== 'all' && !(e.tags || []).includes(filters.tag)) return false;
      if (filters.visibility === 'public' && e.isPrivate) return false;
      if (filters.visibility === 'private' && !e.isPrivate) return false;
      if (filters.date && e.date !== filters.date) return false;
      if (filters.query) {
        const q = filters.query.toLowerCase();
        const hay = `${e.title} ${e.content} ${(e.tags || []).join(' ')} ${e.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
    const dailyPrompt = window.JOURNAL_META.prompts[dayOfYear % window.JOURNAL_META.prompts.length];

    return `
      <section class="view-section">
        <div class="section-head">
          <div>
            <span class="section-kicker">Daily Journal & Plans</span>
            <h1 class="section-title">每日记录 · 往日补记 · 未来计划</h1>
          </div>
          ${
            auth
              ? `
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button class="btn" data-action="new-entry-past">📅 写往日 / 未来计划</button>
                <button class="btn btn-primary" data-action="new-entry">＋ 写今日记录</button>
              </div>
            `
              : ''
          }
        </div>

        ${
          auth
            ? `
            <div class="paper-card" style="padding:16px 20px;margin-bottom:18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:var(--bg-subtle)">
              <div style="font-size:13.5px;color:var(--ink-secondary)">
                <strong style="color:var(--accent)">今日写作灵感：</strong>${esc(dailyPrompt)}
              </div>
              <button class="btn btn-sm" data-action="new-entry-prompt" data-prompt="${esc(dailyPrompt)}">以此落笔 →</button>
            </div>
          `
            : ''
        }

        <div class="grid-home" style="margin-bottom:20px">
          <div class="paper-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                <strong class="font-serif" style="font-size:16px">${heatmapYear === 'recent' ? '近一年活跃热力图' : `${heatmapYear} 年活跃热力图`}</strong>
                <select class="select" id="heatmap-year-select" style="padding:3px 8px;font-size:12px" aria-label="切换热力图年份">
                  <option value="recent" ${heatmapYear === 'recent' ? 'selected' : ''}>近一年</option>
                  ${years.map((y) => `<option value="${y}" ${String(heatmapYear) === String(y) ? 'selected' : ''}>${y} 年</option>`).join('')}
                </select>
              </div>
              <span style="font-size:12.5px;color:var(--ink-muted)">已记录 ${stats.activeDays} 天 · 连续 ${stats.streak} 天${stats.plannedCount ? ` · 未来计划 ${stats.plannedCount} 项` : ''}</span>
            </div>
            ${window.JournalCharts.renderHeatmap(allEntries, 52, heatmapYear, Boolean(auth))}
          </div>
          <div class="paper-card">
            <div style="margin-bottom:12px">
              <strong class="font-serif" style="font-size:16px">心情分布统计</strong>
            </div>
            ${window.JournalCharts.renderMoodDistribution(allEntries)}
          </div>
        </div>

        ${
          auth && vaultLockedCount > 0
            ? `
            <div class="paper-card" style="padding:14px 18px;margin-bottom:16px;border-color:var(--gold);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <span style="font-size:13.5px">🔒 有 <strong>${vaultLockedCount}</strong> 篇加密私密记录待解锁查看。</span>
              <button class="btn btn-sm" data-action="open-auth">输入口令解锁</button>
            </div>
          `
            : ''
        }

        <div class="filter-bar">
          <input class="input search-input" type="search" id="journal-search" placeholder="搜索标题、正文、标签或日期…" value="${esc(filters.query)}" />
          <select class="select" id="journal-time-filter" aria-label="按时间维度筛选">
            <option value="all" ${filters.timeScope === 'all' ? 'selected' : ''}>全部（含计划）</option>
            <option value="past" ${filters.timeScope === 'past' ? 'selected' : ''}>今日与往日记录</option>
            <option value="plan" ${filters.timeScope === 'plan' ? 'selected' : ''}>未来计划 (${stats.plannedCount})</option>
          </select>
          <select class="select" id="journal-mood-filter" aria-label="按心情筛选">
            <option value="all">全部心情</option>
            ${window.JOURNAL_META.moods
              .map((m) => `<option value="${m.id}" ${filters.mood === m.id ? 'selected' : ''}>${m.symbol} ${m.label}</option>`)
              .join('')}
          </select>
          ${
            auth
              ? `
              <select class="select" id="journal-vis-filter" aria-label="按可见性筛选">
                <option value="all" ${filters.visibility === 'all' ? 'selected' : ''}>公开 + 私密</option>
                <option value="public" ${filters.visibility === 'public' ? 'selected' : ''}>仅看公开</option>
                <option value="private" ${filters.visibility === 'private' ? 'selected' : ''}>仅看私密</option>
              </select>
            `
              : ''
          }
          ${
            filters.date
              ? `<button class="btn btn-sm" data-action="clear-date-filter">日期: ${esc(filters.date)} ✕</button>
                 ${auth ? `<button class="btn btn-primary btn-sm" data-action="new-entry-date" data-date="${esc(filters.date)}">＋ 写 ${esc(filters.date)}</button>` : ''}`
              : ''
          }
        </div>

        ${
          allTags.length
            ? `
            <div class="tag-row" style="margin-bottom:16px">
              <button class="tag-chip is-clickable ${filters.tag === 'all' ? 'is-active' : ''}" data-filter-tag="all">全部标签</button>
              ${allTags
                .map(
                  (t) => `<button class="tag-chip is-clickable ${filters.tag === t ? 'is-active' : ''}" data-filter-tag="${esc(t)}"># ${esc(t)}</button>`
                )
                .join('')}
            </div>
          `
            : ''
        }

        <div class="entry-list">
          ${
            filtered.length
              ? filtered
                  .map((e) => {
                    const dp = formatDateParts(e.date);
                    const mood = getMood(e.mood);
                    const words = window.MarkdownEngine.countWords(e.content);
                    const daysAhead = getPlanDaysAhead(e.date);
                    const isPlan = daysAhead > 0;
                    return `
                      <article class="paper-card is-interactive entry-card${isPlan ? ' is-planned' : ''}" data-open-entry="${esc(e.id)}">
                        <div class="entry-date-col">
                          <span class="entry-day">${esc(dp.day)}</span>
                          <span class="entry-ym">${esc(dp.ym)}</span>
                          <span class="entry-weekday">${esc(dp.weekday)}</span>
                        </div>
                        <div>
                          <div class="entry-title-row">
                            <h2 class="entry-title">${esc(e.title)}</h2>
                            ${isPlan ? `<span class="badge-plan">🗓 未来计划 · 还有 ${daysAhead} 天</span>` : ''}
                            ${e.pinned ? `<span class="badge-pinned">置顶</span>` : ''}
                            ${e.isPrivate ? `<span class="badge-private">🔒 私密加密</span>` : ''}
                          </div>
                          <p class="entry-excerpt">${esc(window.MarkdownEngine.excerpt(e.content, 130))}</p>
                          <div class="entry-footer">
                            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
                              <span style="color:${mood.color};font-weight:500">${mood.symbol} ${mood.label}</span>
                              ${renderEnergyDots(e.energy)}
                              ${e.weather ? `<span>${esc(e.weather)}</span>` : ''}
                              <span>${words} 字</span>
                            </div>
                            <div class="tag-row">
                              ${(e.tags || []).map((t) => `<span class="tag-chip"># ${esc(t)}</span>`).join('')}
                            </div>
                          </div>
                        </div>
                      </article>
                    `;
                  })
                  .join('')
              : `<div class="paper-card empty-state">没有找到符合条件的记录。</div>`
          }
        </div>
      </section>
    `;
  }

  function renderReviews(state) {
    const { reviews, reviewFilter, auth } = state;
    const list = reviews.filter((r) => reviewFilter === 'all' || r.type === reviewFilter);

    return `
      <section class="view-section">
        <div class="section-head">
          <div>
            <span class="section-kicker">Periodic Reflections</span>
            <h1 class="section-title">阶段总结 · 周 / 月 / 年复盘</h1>
          </div>
          ${
            auth
              ? `
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button class="btn btn-sm" data-action="new-review" data-review-type="weekly">＋ 周总结</button>
                <button class="btn btn-sm" data-action="new-review" data-review-type="monthly">＋ 月复盘</button>
                <button class="btn btn-primary btn-sm" data-action="new-review" data-review-type="yearly">＋ 年度回顾</button>
              </div>
            `
              : ''
          }
        </div>

        <div class="tag-row" style="margin-bottom:18px">
          ${[
            ['all', '全部复盘'],
            ['weekly', '周总结'],
            ['monthly', '月复盘'],
            ['yearly', '年度回顾']
          ]
            .map(
              ([id, label]) =>
                `<button class="tag-chip is-clickable ${reviewFilter === id ? 'is-active' : ''}" data-filter-review="${id}">${label}</button>`
            )
            .join('')}
        </div>

        <div class="entry-list">
          ${
            list.length
              ? list
                  .map((r) => {
                    const meta = window.JOURNAL_META.reviewTypes[r.type] || window.JOURNAL_META.reviewTypes.monthly;
                    const s = r.scores || { growth: 4, health: 4, mindset: 4, output: 4 };
                    return `
                      <article class="paper-card is-interactive" style="cursor:pointer" data-open-review="${esc(r.id)}">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
                          <div style="display:flex;align-items:center;gap:8px">
                            <span class="badge-pinned">${esc(meta.badge)}</span>
                            <span style="font-family:var(--font-mono);font-size:13px;color:var(--ink-secondary)">${esc(r.period)}</span>
                          </div>
                          <span style="font-family:var(--font-mono);font-size:12px;color:var(--ink-muted)">${esc(r.date)}</span>
                        </div>
                        <h2 class="font-serif" style="font-size:21px;margin-bottom:10px">${esc(r.title)}</h2>
                        <div class="score-grid">
                          ${[
                            ['成长', s.growth],
                            ['健康', s.health],
                            ['心态', s.mindset],
                            ['产出', s.output]
                          ]
                            .map(
                              ([k, v]) => `
                              <div class="score-box">
                                <div style="display:flex;justify-content:space-between;margin-bottom:5px">
                                  <span>${k}</span><strong>${v || 0}/5</strong>
                                </div>
                                <div class="bar-track"><div class="bar-fill" style="width:${(Number(v) || 0) * 20}%;background:var(--accent)"></div></div>
                              </div>
                            `
                            )
                            .join('')}
                        </div>
                        <p class="entry-excerpt">${esc(window.MarkdownEngine.excerpt(r.content, 150))}</p>
                        <div class="tag-row">
                          ${(r.keywords || []).map((kw) => `<span class="tag-chip">✦ ${esc(kw)}</span>`).join('')}
                        </div>
                      </article>
                    `;
                  })
                  .join('')
              : `<div class="paper-card empty-state">暂无该类型的阶段总结。</div>`
          }
        </div>
      </section>
    `;
  }

  return { renderJournal, renderReviews, getMood, renderEnergyDots, getPlanDaysAhead };
})();
