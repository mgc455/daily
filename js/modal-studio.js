/* Split-Pane Markdown Writing Studio for Daily Entries & Stage Reviews */
window.ModalStudio = (() => {
  const esc = (s) => window.MarkdownEngine.escapeHtml(s);

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function renderToolbar(extraRight = '') {
    return `
      <div class="studio-toolbar">
        <div class="toolbar-group">
          <button type="button" class="tool-btn" data-md-insert="**粗体**"><strong>B</strong></button>
          <button type="button" class="tool-btn" data-md-insert="*斜体*"><em>I</em></button>
          <button type="button" class="tool-btn" data-md-insert="### 小标题\n">H3</button>
          <button type="button" class="tool-btn" data-md-insert="> 引用内容\n">引用</button>
          <button type="button" class="tool-btn" data-md-insert="- [ ] 待办事项\n">清单</button>
          <button type="button" class="tool-btn" data-md-insert="\`\`\`\n代码\n\`\`\`\n">代码</button>
          <label class="tool-btn" style="cursor:pointer" title="暂存图片；保存公开内容时上传">
            🖼 插图
            <input type="file" id="studio-image-upload" accept="image/*" class="hidden" />
          </label>
        </div>
        <div class="toolbar-group" style="font-size:12px;color:var(--ink-muted)">
          ${extraRight}
          <span id="studio-word-count">0 字</span>
        </div>
      </div>
    `;
  }

  function renderEntryStudio(draft, auth) {
    const isEdit = Boolean(draft.id);
    const hasPassphrase = Boolean(auth?.passphrase);
    return `
      <div class="modal-backdrop">
        <form class="modal-panel is-studio" role="dialog" aria-modal="true" id="entry-studio-form" data-edit-id="${esc(draft.id || '')}" data-was-private="${draft.isPrivate ? '1' : '0'}">
          <div class="modal-head" style="margin-bottom:12px">
            <div>
              <strong class="font-serif" style="font-size:20px">${isEdit ? '编辑日常记录' : '写一篇每日记录'}</strong>
              <span style="font-size:12px;color:var(--ink-muted);margin-left:8px">支持 Markdown · Ctrl+S 保存</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <button type="button" class="btn btn-ghost btn-sm" data-close-modal="button">取消</button>
              <button type="submit" class="btn btn-primary btn-sm" id="studio-save-btn">保存并同步</button>
            </div>
          </div>

          <div class="form-grid" style="grid-template-columns:1.8fr 1.5fr 1fr;margin-bottom:10px">
            <label class="field">
              <span class="field-label">标题</span>
              <input class="input" name="title" required placeholder="给这一天起一个温柔的标题…" value="${esc(draft.title || '')}" />
            </label>
            <div class="field">
              <span class="field-label">日期（过去 / 今天 / 未来计划均可）</span>
              <div style="display:flex;gap:5px;align-items:center">
                <input class="input" style="flex:1;min-width:130px" id="studio-date-input" type="date" name="date" required value="${esc(draft.date || todayIso())}" />
                <button type="button" class="btn btn-sm" data-quick-date="-1" title="设为昨天">昨</button>
                <button type="button" class="btn btn-sm" data-quick-date="0" title="设为今天">今</button>
                <button type="button" class="btn btn-sm" data-quick-date="1" title="设为明天（计划）">明</button>
              </div>
              <span id="studio-date-hint" style="font-size:11.5px;color:var(--sage);min-height:16px"></span>
            </div>
            <label class="field">
              <span class="field-label">天气 / 地点（可选）</span>
              <input class="input" name="weather" placeholder="如：晴 · 微风" value="${esc(draft.weather || '')}" />
            </label>
          </div>

          <div class="form-grid" style="grid-template-columns:1fr 1fr 1.6fr 1.2fr;margin-bottom:10px">
            <label class="field">
              <span class="field-label">今日心情</span>
              <select class="select" name="mood">
                ${window.JOURNAL_META.moods
                  .map((m) => `<option value="${m.id}" ${(draft.mood || 'calm') === m.id ? 'selected' : ''}>${m.symbol} ${m.label}</option>`)
                  .join('')}
              </select>
            </label>
            <label class="field">
              <span class="field-label">精力值 (1-5)</span>
              <select class="select" name="energy">
                ${[5, 4, 3, 2, 1]
                  .map((n) => `<option value="${n}" ${Number(draft.energy || 4) === n ? 'selected' : ''}>${'●'.repeat(n)}${'○'.repeat(5 - n)} (${n})</option>`)
                  .join('')}
              </select>
            </label>
            <label class="field">
              <span class="field-label">标签（逗号分隔）</span>
              <input class="input" name="tags" placeholder="生活, 思考, 阅读" value="${esc((draft.tags || []).join(', '))}" />
            </label>
            <div class="field" style="justify-content:flex-end;gap:8px;flex-direction:row;align-items:center;padding-top:18px">
              <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;font-size:13px">
                <input type="checkbox" name="pinned" ${draft.pinned ? 'checked' : ''} /> 置顶
              </label>
              <label style="display:inline-flex;align-items:center;gap:5px;cursor:pointer;font-size:13px;color:var(--gold)" title="${hasPassphrase ? '使用 AES-256 加密存入 data/vault.json' : '勾选后需先在登录设置中配置私密口令'}">
                <input type="checkbox" name="isPrivate" ${draft.isPrivate ? 'checked' : ''} /> 🔒 私密加密
              </label>
            </div>
          </div>

          ${renderToolbar()}
          <div class="studio-split">
            <textarea class="studio-editor" id="studio-textarea" name="content" placeholder="在这里安静写下今天的所思所感…" required>${esc(draft.content || '')}</textarea>
            <div class="studio-preview prose" id="studio-preview"></div>
          </div>
        </form>
      </div>
    `;
  }

  function renderReviewStudio(draft) {
    const isEdit = Boolean(draft.id);
    const type = draft.type || 'weekly';
    const scores = draft.scores || { growth: 4, health: 4, mindset: 4, output: 4 };
    const defaultPeriod = draft.period || (type === 'yearly' ? `${new Date().getFullYear()} 年度` : type === 'monthly' ? `${new Date().getFullYear()}年${new Date().getMonth() + 1}月` : `${new Date().getFullYear()} · 本周`);

    return `
      <div class="modal-backdrop">
        <form class="modal-panel is-studio" role="dialog" aria-modal="true" id="review-studio-form" data-edit-id="${esc(draft.id || '')}">
          <div class="modal-head" style="margin-bottom:12px">
            <div>
              <strong class="font-serif" style="font-size:20px">${isEdit ? '编辑阶段总结' : '撰写阶段复盘'}</strong>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <button type="button" class="btn btn-ghost btn-sm" data-close-modal="button">取消</button>
              <button type="submit" class="btn btn-primary btn-sm" id="studio-save-btn">保存并同步</button>
            </div>
          </div>

          <div class="form-grid" style="grid-template-columns:1fr 1fr 1fr 2fr;margin-bottom:10px">
            <label class="field">
              <span class="field-label">复盘周期</span>
              <select class="select" name="type">
                <option value="weekly" ${type === 'weekly' ? 'selected' : ''}>周总结</option>
                <option value="monthly" ${type === 'monthly' ? 'selected' : ''}>月复盘</option>
                <option value="yearly" ${type === 'yearly' ? 'selected' : ''}>年度回顾</option>
              </select>
            </label>
            <label class="field">
              <span class="field-label">期号 / 时间段</span>
              <input class="input" name="period" required value="${esc(defaultPeriod)}" />
            </label>
            <label class="field">
              <span class="field-label">归档日期</span>
              <input class="input" type="date" name="date" required value="${esc(draft.date || todayIso())}" />
            </label>
            <label class="field">
              <span class="field-label">总结标题</span>
              <input class="input" name="title" required placeholder="用一句话概括这一阶段的自己…" value="${esc(draft.title || '')}" />
            </label>
          </div>

          <div class="form-grid" style="grid-template-columns:1fr 1fr 1fr 1fr 2fr;margin-bottom:10px">
            ${[
              ['growth', '成长'],
              ['health', '健康'],
              ['mindset', '心态'],
              ['output', '产出']
            ]
              .map(
                ([k, label]) => `
                <label class="field">
                  <span class="field-label">${label} (1-5)</span>
                  <input class="input" type="number" min="1" max="5" name="score_${k}" value="${Number(scores[k]) || 4}" />
                </label>
              `
              )
              .join('')}
            <label class="field">
              <span class="field-label">关键词（逗号分隔）</span>
              <input class="input" name="keywords" placeholder="稳住节奏, 专注, 早睡" value="${esc((draft.keywords || []).join(', '))}" />
            </label>
          </div>

          ${renderToolbar(`<button type="button" class="btn btn-sm" id="btn-pull-recent-entries">📋 插入近期公开日记提要</button>`)}
          <div class="studio-split">
            <textarea class="studio-editor" id="studio-textarea" name="content" required>${esc(draft.content || window.JOURNAL_META.reviewTypes[type].template)}</textarea>
            <div class="studio-preview prose" id="studio-preview"></div>
          </div>
        </form>
      </div>
    `;
  }

  return { renderEntryStudio, renderReviewStudio };
})();
