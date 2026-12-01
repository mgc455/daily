/* Owner Auth Modal, Profile Editor Modal & Now/Goals Editor Modal */
window.ModalOwner = (() => {
  const esc = (s) => window.MarkdownEngine.escapeHtml(s);

  function renderAuthModal(state) {
    const { auth, site } = state;
    const detected = window.GitHubStore.detectGitHubFromLocation(site);
    const owner = auth?.mode === 'github' ? auth.owner : detected.owner;
    const repo = auth?.mode === 'github' ? auth.repo : detected.repo;
    const branch = auth?.mode === 'github' ? auth.branch : detected.branch || 'main';

    return `
      <div class="modal-backdrop" data-close-modal="backdrop">
        <div class="modal-panel" role="dialog" aria-modal="true" aria-label="主人登录与同步设置">
          <div class="modal-head">
            <div>
              <strong class="font-serif" style="font-size:21px">🔑 主人登录 · 编辑权限验证</strong>
            </div>
            <button class="btn btn-ghost btn-icon" data-close-modal="button" aria-label="关闭">✕</button>
          </div>

          <p style="font-size:13.5px;color:var(--ink-secondary);margin-bottom:14px">
            只有拥有本仓库写入权限的 GitHub Fine-grained Token 才能在网页端保存并提交修改；其他人访问网站时仅能阅读公开内容，无法修改任何数据。凭证仅保存在你的当前浏览器本地，不会上传到仓库。
          </p>

          <form id="github-auth-form">
            <div class="form-grid">
              <label class="field">
                <span class="field-label">GitHub 用户名 (Owner)</span>
                <input class="input" name="owner" placeholder="如：your-username" value="${esc(owner)}" required />
              </label>
              <label class="field">
                <span class="field-label">仓库名 (Repo)</span>
                <input class="input" name="repo" placeholder="如：daily_git" value="${esc(repo)}" required />
              </label>
            </div>
            <div class="form-grid">
              <label class="field">
                <span class="field-label">分支 (Branch)</span>
                <input class="input" name="branch" value="${esc(branch)}" required />
              </label>
              <label class="field">
                <span class="field-label">私密日记解锁口令（可选，AES-256 加密）</span>
                <input class="input" type="password" name="passphrase" placeholder="留空则仅管理公开内容" value="${esc(auth?.passphrase || '')}" />
              </label>
            </div>
            <label class="field" style="margin-bottom:14px">
              <span class="field-label">GitHub Fine-grained Personal Access Token</span>
              <input class="input" type="password" name="token" placeholder="github_pat_..." value="${esc(auth?.mode === 'github' ? auth.token : '')}" required />
            </label>

            <details style="margin-bottom:16px;font-size:12.5px;color:var(--ink-secondary);background:var(--bg-subtle);padding:10px 14px;border-radius:var(--radius-sm)">
              <summary style="cursor:pointer;font-weight:500;color:var(--ink-primary)">如何 1 分钟生成专属 Token？（点击展开）</summary>
              <ol style="margin:8px 0 0;padding-left:18px;line-height:1.8">
                <li>打开 GitHub → Settings → Developer settings → Personal access tokens → <strong>Fine-grained tokens</strong> → Generate new token。</li>
                <li>Repository access 选择 <strong>Only select repositories</strong>，仅勾选你存放本网站的仓库。</li>
                <li>在 <strong>Permissions</strong> 下点击 <strong>+ Add permissions</strong>，搜索并勾选 <strong>Contents</strong>，将其权限改为 <strong>Read and write</strong>（自动附带的 Metadata 保持默认即可），点击底部 Generate token 生成并粘贴到上方。</li>
              </ol>
            </details>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
              <button type="submit" class="btn btn-primary" id="auth-submit-btn">验证并连接 GitHub 仓库</button>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn btn-sm" id="btn-local-demo-login">本地试写模式（先体验）</button>
                ${auth ? `<button type="button" class="btn btn-sm btn-danger" data-action="logout">退出登录</button>` : ''}
              </div>
            </div>
          </form>

          ${
            auth
              ? `
              <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                <span style="font-size:12.5px;color:var(--ink-muted)">备份与导出：把全部记录下载到本地</span>
                <div style="display:flex;gap:8px">
                  <button type="button" class="btn btn-sm" data-action="export-markdown">导出 Markdown</button>
                  <button type="button" class="btn btn-sm" data-action="export-json">导出 JSON</button>
                </div>
              </div>
            `
              : ''
          }
        </div>
      </div>
    `;
  }

  function renderProfileModal(site) {
    const p = site.profile || {};
    const skillsText = (p.skills || []).map((s) => `${s.name} | ${s.desc}`).join('\n');
    const linksText = (p.links || []).map((l) => `${l.label} | ${l.url}`).join('\n');
    const milestonesText = (p.milestones || []).map((m) => `${m.year} | ${m.title} | ${m.desc}`).join('\n');

    return `
      <div class="modal-backdrop" data-close-modal="backdrop">
        <form class="modal-panel" id="profile-editor-form">
          <div class="modal-head">
            <strong class="font-serif" style="font-size:20px">编辑个人主页与自我介绍</strong>
            <button type="button" class="btn btn-ghost btn-icon" data-close-modal="button">✕</button>
          </div>

          <div class="form-grid">
            <label class="field">
              <span class="field-label">网站名称</span>
              <input class="input" name="siteTitle" value="${esc(site.siteTitle || '')}" required />
            </label>
            <label class="field">
              <span class="field-label">副标题</span>
              <input class="input" name="siteSubtitle" value="${esc(site.siteSubtitle || '')}" />
            </label>
            <label class="field">
              <span class="field-label">我的昵称 / 名字</span>
              <input class="input" name="name" value="${esc(p.name || '')}" required />
            </label>
            <label class="field">
              <span class="field-label">印章单字 / 头像 URL（优先显示头像）</span>
              <div style="display:flex;gap:6px">
                <input class="input" style="width:68px" name="monogram" maxlength="2" value="${esc(p.monogram || '')}" placeholder="屿" />
                <input class="input" style="flex:1" name="avatarUrl" value="${esc(p.avatarUrl || '')}" placeholder="可选图片链接" />
              </div>
            </label>
            <label class="field">
              <span class="field-label">一句话身份定位</span>
              <input class="input" name="role" value="${esc(p.role || '')}" />
            </label>
            <label class="field">
              <span class="field-label">所在地</span>
              <input class="input" name="location" value="${esc(p.location || '')}" />
            </label>
          </div>

          <label class="field" style="margin-bottom:12px">
            <span class="field-label">当前状态</span>
            <input class="input" name="status" value="${esc(p.status || '')}" />
          </label>
          <label class="field" style="margin-bottom:12px">
            <span class="field-label">座右铭 / 签名</span>
            <input class="input" name="motto" value="${esc(p.motto || '')}" />
          </label>
          <label class="field" style="margin-bottom:12px">
            <span class="field-label">自我介绍（支持 Markdown）</span>
            <textarea class="textarea" rows="5" name="bio">${esc(p.bio || '')}</textarea>
          </label>
          <label class="field" style="margin-bottom:12px">
            <span class="field-label">个人标签（逗号分隔）</span>
            <input class="input" name="tags" value="${esc((p.tags || []).join(', '))}" />
          </label>
          <label class="field" style="margin-bottom:12px">
            <span class="field-label">我在深耕的事（每行一条：名称 | 描述）</span>
            <textarea class="textarea" rows="3" name="skills">${esc(skillsText)}</textarea>
          </label>
          <label class="field" style="margin-bottom:12px">
            <span class="field-label">成长时间轴（每行一条：年份 | 标题 | 描述）</span>
            <textarea class="textarea" rows="4" name="milestones">${esc(milestonesText)}</textarea>
          </label>
          <label class="field" style="margin-bottom:16px">
            <span class="field-label">外部链接（每行一条：标签 | 链接）</span>
            <textarea class="textarea" rows="2" name="links">${esc(linksText)}</textarea>
          </label>

          <div style="display:flex;justify-content:flex-end;gap:8px">
            <button type="button" class="btn btn-ghost" data-close-modal="button">取消</button>
            <button type="submit" class="btn btn-primary">保存并同步主页</button>
          </div>
        </form>
      </div>
    `;
  }

  function renderNowModal(site) {
    const now = site.now || { focus: '', goals: [], favorites: [] };
    const goalsText = (now.goals || []).map((g) => `${g.title} | ${g.progress} | ${g.status}`).join('\n');
    const favText = (now.favorites || []).map((f) => `${f.type} | ${f.title} | ${f.note}`).join('\n');
    return `
      <div class="modal-backdrop" data-close-modal="backdrop">
        <form class="modal-panel" id="now-editor-form">
          <div class="modal-head">
            <strong class="font-serif" style="font-size:20px">编辑「此刻」目标与心头好</strong>
            <button type="button" class="btn btn-ghost btn-icon" data-close-modal="button">✕</button>
          </div>
          <label class="field" style="margin-bottom:12px">
            <span class="field-label">此刻核心聚焦</span>
            <textarea class="textarea" rows="2" name="focus">${esc(now.focus || '')}</textarea>
          </label>
          <label class="field" style="margin-bottom:12px">
            <span class="field-label">目标与习惯进度（每行一条：目标名称 | 进度0-100 | 状态）</span>
            <textarea class="textarea" rows="5" name="goals">${esc(goalsText)}</textarea>
          </label>
          <label class="field" style="margin-bottom:16px">
            <span class="field-label">在读 / 音乐 / 好习惯（每行一条：分类 | 名称 | 简评）</span>
            <textarea class="textarea" rows="5" name="favorites">${esc(favText)}</textarea>
          </label>
          <div style="display:flex;justify-content:flex-end;gap:8px">
            <button type="button" class="btn btn-ghost" data-close-modal="button">取消</button>
            <button type="submit" class="btn btn-primary">保存并同步</button>
          </div>
        </form>
      </div>
    `;
  }

  return { renderAuthModal, renderProfileModal, renderNowModal };
})();
