/* Home (About Me) & Now (Goals / Favorites) Views */
window.ViewsHome = (() => {
  const esc = (s) => window.MarkdownEngine.escapeHtml(s);

  function renderHome(state) {
    const { site, allEntries, reviews, auth } = state;
    const p = site.profile || {};
    const stats = window.JournalCharts.computeStats(allEntries);
    const pinned = allEntries.filter((e) => e.pinned).slice(0, 2);
    const recent = (pinned.length ? pinned : allEntries.slice(0, 2));
    const latestReview = reviews[0];

    const avatarHtml = p.avatarUrl
      ? `<img src="${esc(p.avatarUrl)}" alt="${esc(p.name)}" />`
      : esc(p.monogram || (p.name || '我').slice(0, 1));

    const bioHtml = window.MarkdownEngine.render(p.bio || '');
    const tagsHtml = (p.tags || []).map((t) => `<span class="tag-chip"># ${esc(t)}</span>`).join('');
    const linksHtml = (p.links || [])
      .map((l) => `<a class="btn btn-sm" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`)
      .join('');

    return `
      <section class="view-section">
        <article class="paper-card hero-card">
          <div class="section-head" style="margin-bottom:14px">
            <div class="hero-top" style="margin-bottom:0">
              <div class="avatar-circle">${avatarHtml}</div>
              <div>
                <h1 class="hero-name">${esc(p.name || '未命名')}</h1>
                <div class="hero-role">${esc(p.role || '')}</div>
                <div class="hero-meta-row">
                  ${p.location ? `<span>📍 ${esc(p.location)}</span>` : ''}
                  ${p.status ? `<span class="status-pill">● ${esc(p.status)}</span>` : ''}
                </div>
              </div>
            </div>
            ${auth ? `<button class="btn btn-sm" data-action="edit-profile">✎ 编辑自我介绍</button>` : ''}
          </div>

          <div class="prose" style="max-width:68ch">${bioHtml}</div>
          ${p.motto ? `<div class="hero-motto">${esc(p.motto)}</div>` : ''}

          <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-top:16px">
            <div class="tag-row">${tagsHtml}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">${linksHtml}</div>
          </div>
        </article>

        <div class="stats-strip">
          <div class="stat-tile">
            <div class="stat-value">${stats.totalEntries}</div>
            <div class="stat-label">累计日常记录</div>
          </div>
          <div class="stat-tile">
            <div class="stat-value">${stats.streak}<span style="font-size:14px;font-weight:400"> 天</span></div>
            <div class="stat-label">当前连续记录</div>
          </div>
          <div class="stat-tile">
            <div class="stat-value">${reviews.length}</div>
            <div class="stat-label">阶段复盘总结</div>
          </div>
          <div class="stat-tile">
            <div class="stat-value">${stats.totalWords.toLocaleString()}</div>
            <div class="stat-label">累计书写字数</div>
          </div>
        </div>

        <div class="grid-home">
          <div style="display:flex;flex-direction:column;gap:20px">
            <div class="paper-card">
              <div class="section-head" style="margin-bottom:14px">
                <div>
                  <span class="section-kicker">Featured & Recent</span>
                  <h2 class="section-title" style="font-size:20px">${pinned.length ? '精选日常记录' : '最近写下'}</h2>
                </div>
                <button class="btn btn-ghost btn-sm" data-nav="journal">查看全部 →</button>
              </div>
              <div style="display:flex;flex-direction:column;gap:12px">
                ${
                  recent.length
                    ? recent
                        .map(
                          (e) => `
                          <div class="goal-item" style="cursor:pointer" data-open-entry="${esc(e.id)}">
                            <div class="goal-head" style="margin-bottom:4px">
                              <strong class="font-serif" style="font-size:16px">${esc(e.title)}</strong>
                              <span style="font-family:var(--font-mono);font-size:12px;color:var(--ink-muted)">${esc(e.date)}</span>
                            </div>
                            <p style="margin:0;font-size:13.5px;color:var(--ink-secondary)">${esc(window.MarkdownEngine.excerpt(e.content, 92))}</p>
                          </div>
                        `
                        )
                        .join('')
                    : `<p style="color:var(--ink-muted);margin:0">还没有记录，登录后即可写下第一篇。</p>`
                }
              </div>
            </div>

            <div class="paper-card">
              <div class="section-head" style="margin-bottom:12px">
                <div>
                  <span class="section-kicker">Milestones</span>
                  <h2 class="section-title" style="font-size:20px">成长时间轴</h2>
                </div>
              </div>
              <div class="timeline">
                ${(p.milestones || [])
                  .map(
                    (m) => `
                    <div class="timeline-item">
                      <div class="timeline-year">${esc(m.year)}</div>
                      <div class="font-serif" style="font-size:16px;font-weight:600;margin:2px 0">${esc(m.title)}</div>
                      <div style="font-size:13.5px;color:var(--ink-secondary)">${esc(m.desc)}</div>
                    </div>
                  `
                  )
                  .join('')}
              </div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:20px">
            <div class="paper-card">
              <div class="section-head" style="margin-bottom:12px">
                <div>
                  <span class="section-kicker">Focus Areas</span>
                  <h2 class="section-title" style="font-size:20px">我在深耕的事</h2>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px">
                ${(p.skills || [])
                  .map(
                    (s) => `
                    <div class="goal-item">
                      <div style="font-weight:600;font-size:14px;margin-bottom:2px">${esc(s.name)}</div>
                      <div style="font-size:13px;color:var(--ink-secondary)">${esc(s.desc)}</div>
                    </div>
                  `
                  )
                  .join('')}
              </div>
            </div>

            ${
              latestReview
                ? `
                <div class="paper-card is-interactive" style="cursor:pointer" data-open-review="${esc(latestReview.id)}">
                  <span class="section-kicker">Latest Reflection</span>
                  <h3 class="font-serif" style="font-size:18px;margin:4px 0 8px">${esc(latestReview.title)}</h3>
                  <div style="font-size:12px;color:var(--ink-muted);margin-bottom:8px">${esc(latestReview.period)} · ${esc(latestReview.date)}</div>
                  <p style="font-size:13.5px;color:var(--ink-secondary);margin:0">${esc(window.MarkdownEngine.excerpt(latestReview.content, 88))}</p>
                </div>
              `
                : ''
            }
          </div>
        </div>
      </section>
    `;
  }

  function renderNow(state) {
    const { site, auth } = state;
    const now = site.now || { focus: '', goals: [], favorites: [] };
    return `
      <section class="view-section">
        <div class="section-head">
          <div>
            <span class="section-kicker">Now & Mind Garden</span>
            <h1 class="section-title">此刻 · 目标与心头好</h1>
          </div>
          ${auth ? `<button class="btn btn-primary btn-sm" data-action="edit-now">✎ 编辑此刻清单</button>` : ''}
        </div>

        <div class="paper-card" style="margin-bottom:20px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap">
            <span class="section-kicker" style="margin:0">Current Focus</span>
            ${now.updatedAt ? `<span style="font-family:var(--font-mono);font-size:12px;color:var(--ink-muted)">更新于 ${esc(now.updatedAt)}</span>` : ''}
          </div>
          <p class="font-serif" style="font-size:18px;margin:0;color:var(--ink-primary)">${esc(now.focus || '尚未填写近期聚焦方向。')}</p>
        </div>

        <div class="grid-2">
          <div class="paper-card">
            <span class="section-kicker">Goals & Habits</span>
            <h2 class="section-title" style="font-size:20px;margin-bottom:14px">阶段目标与习惯进度</h2>
            <div style="display:flex;flex-direction:column;gap:12px">
              ${(now.goals || [])
                .map(
                  (g) => `
                  <div class="goal-item">
                    <div class="goal-head">
                      <strong>${esc(g.title)}</strong>
                      <span style="font-size:12px;color:var(--sage);font-family:var(--font-mono)">${Number(g.progress) || 0}% · ${esc(g.status || '')}</span>
                    </div>
                    <div class="bar-track">
                      <div class="bar-fill" style="width:${Math.min(100, Math.max(0, Number(g.progress) || 0))}%;background:var(--sage)"></div>
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>

          <div class="paper-card">
            <span class="section-kicker">Curated</span>
            <h2 class="section-title" style="font-size:20px;margin-bottom:14px">最近在读 · 音乐 · 好习惯</h2>
            <div style="display:flex;flex-direction:column;gap:12px">
              ${(now.favorites || [])
                .map(
                  (f) => `
                  <div class="goal-item">
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
                      <span class="badge-pinned">${esc(f.type || '收藏')}</span>
                      <strong style="font-size:14.5px">${esc(f.title)}</strong>
                    </div>
                    <div style="font-size:13px;color:var(--ink-secondary)">${esc(f.note || '')}</div>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  return { renderHome, renderNow };
})();
