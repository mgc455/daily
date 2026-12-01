/* Reading Modal for Daily Entries & Stage Reviews */
window.ModalReader = (() => {
  const esc = (s) => window.MarkdownEngine.escapeHtml(s);

  function renderEntryReader(entry, auth) {
    const mood = window.ViewsJournal.getMood(entry.mood);
    const words = window.MarkdownEngine.countWords(entry.content);
    const daysAhead = window.ViewsJournal.getPlanDaysAhead(entry.date);
    return `
      <div class="modal-backdrop" data-close-modal="backdrop">
        <article class="modal-panel" role="dialog" aria-modal="true" aria-label="${esc(entry.title)}">
          <div class="modal-head">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;color:var(--ink-muted)">
              <span style="font-family:var(--font-mono)">${esc(entry.date)}</span>
              ${daysAhead > 0 ? `<span class="badge-plan">🗓 未来计划 · 还有 ${daysAhead} 天</span>` : ''}
              <span>·</span>
              <span style="color:${mood.color};font-weight:500">${mood.symbol} ${mood.label}</span>
              <span>·</span>
              ${window.ViewsJournal.renderEnergyDots(entry.energy)}
              ${entry.weather ? `<span>· ${esc(entry.weather)}</span>` : ''}
              <span>· ${words} 字</span>
              ${entry.isPrivate ? `<span class="badge-private">🔒 私密加密</span>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              ${auth ? `<button class="btn btn-sm" data-action="edit-entry" data-id="${esc(entry.id)}">✎ 编辑</button>` : ''}
              ${auth ? `<button class="btn btn-sm btn-danger" data-action="delete-entry" data-id="${esc(entry.id)}">删除</button>` : ''}
              <button class="btn btn-ghost btn-icon" data-close-modal="button" aria-label="关闭">✕</button>
            </div>
          </div>

          <h1 class="font-serif" style="font-size:26px;line-height:1.35;margin-bottom:16px">${esc(entry.title)}</h1>
          <div class="prose">${window.MarkdownEngine.render(entry.content)}</div>

          ${
            (entry.tags || []).length
              ? `<div class="tag-row" style="margin-top:22px;padding-top:14px;border-top:1px solid var(--border)">
                  ${entry.tags.map((t) => `<span class="tag-chip"># ${esc(t)}</span>`).join('')}
                </div>`
              : ''
          }
        </article>
      </div>
    `;
  }

  function renderReviewReader(review, auth) {
    const meta = window.JOURNAL_META.reviewTypes[review.type] || window.JOURNAL_META.reviewTypes.monthly;
    const s = review.scores || { growth: 4, health: 4, mindset: 4, output: 4 };
    return `
      <div class="modal-backdrop" data-close-modal="backdrop">
        <article class="modal-panel" role="dialog" aria-modal="true" aria-label="${esc(review.title)}">
          <div class="modal-head">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="badge-pinned">${esc(meta.label)}</span>
              <span style="font-family:var(--font-mono);font-size:13px;color:var(--ink-secondary)">${esc(review.period)}</span>
              <span style="font-family:var(--font-mono);font-size:12px;color:var(--ink-muted)">· ${esc(review.date)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              ${auth ? `<button class="btn btn-sm" data-action="edit-review" data-id="${esc(review.id)}">✎ 编辑</button>` : ''}
              ${auth ? `<button class="btn btn-sm btn-danger" data-action="delete-review" data-id="${esc(review.id)}">删除</button>` : ''}
              <button class="btn btn-ghost btn-icon" data-close-modal="button" aria-label="关闭">✕</button>
            </div>
          </div>

          <h1 class="font-serif" style="font-size:26px;line-height:1.35;margin-bottom:12px">${esc(review.title)}</h1>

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

          <div class="prose" style="margin-top:16px">${window.MarkdownEngine.render(review.content)}</div>

          ${
            (review.keywords || []).length
              ? `<div class="tag-row" style="margin-top:22px;padding-top:14px;border-top:1px solid var(--border)">
                  ${review.keywords.map((kw) => `<span class="tag-chip">✦ ${esc(kw)}</span>`).join('')}
                </div>`
              : ''
          }
        </article>
      </div>
    `;
  }

  return { renderEntryReader, renderReviewReader };
})();
