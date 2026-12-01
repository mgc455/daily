/* GitHub Contents API + Local Demo Storage Layer
   Security model:
   - Public visitors read static JSON from ./data/*.json (read-only).
   - Owner authenticates with a GitHub Fine-grained Personal Access Token (PAT)
     scoped ONLY to this repository (Contents: Read & Write).
   - GitHub API strictly enforces write authorization server-side.
   - Token & vault passphrase stay solely in the owner's browser localStorage. */
window.GitHubStore = (() => {
  const AUTH_KEY = 'shiguang_owner_auth_v1';
  const LOCAL_DATA_KEY = 'shiguang_local_demo_data_v1';
  const SHA_CACHE = {};

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function base64ToUtf8(b64) {
    const cleaned = String(b64 || '').replace(/\s/g, '');
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  function detectGitHubFromLocation(siteConfig) {
    const detected = {
      owner: siteConfig?.github?.owner || '',
      repo: siteConfig?.github?.repo || '',
      branch: siteConfig?.github?.branch || 'main'
    };
    const host = window.location.hostname || '';
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    if (host.endsWith('.github.io')) {
      const hostOwner = host.replace(/\.github\.io$/i, '');
      if (!detected.owner) detected.owner = hostOwner;
      if (!detected.repo) {
        detected.repo = pathParts.length > 0 ? pathParts[0] : `${hostOwner}.github.io`;
      }
    }
    return detected;
  }

  function getAuth() {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function saveAuth(auth) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  }

  function clearAuth() {
    localStorage.removeItem(AUTH_KEY);
  }

  function getLocalDemoData() {
    try {
      const raw = localStorage.getItem(LOCAL_DATA_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveLocalDemoData(bundle) {
    localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(bundle));
  }

  function clearLocalDemoData() {
    localStorage.removeItem(LOCAL_DATA_KEY);
  }

  async function apiRequest(path, token, options = {}) {
    const res = await fetch(`https://api.github.com${path}`, {
      ...options,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {})
      }
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      const msg = json?.message || `GitHub API 错误 (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return json;
  }

  async function verifyGitHubLogin({ owner, repo, branch, token, passphrase }) {
    const cleanOwner = String(owner || '').trim();
    const cleanRepo = String(repo || '').trim();
    const cleanBranch = String(branch || 'main').trim() || 'main';
    const cleanToken = String(token || '').trim();

    if (!cleanOwner || !cleanRepo) {
      throw new Error('请填写 GitHub 用户名与仓库名（例如 owner / repo）');
    }
    if (!cleanToken) {
      throw new Error('请填写 GitHub Personal Access Token');
    }

    const [user, repoInfo] = await Promise.all([
      apiRequest('/user', cleanToken),
      apiRequest(`/repos/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}`, cleanToken)
    ]);

    const canPush = Boolean(repoInfo?.permissions?.push || repoInfo?.permissions?.admin);
    if (!canPush) {
      throw new Error(`账号 @${user.login} 对仓库 ${cleanOwner}/${cleanRepo} 没有写入权限，无法登录编辑`);
    }

    const auth = {
      mode: 'github',
      owner: cleanOwner,
      repo: cleanRepo,
      branch: cleanBranch || repoInfo.default_branch || 'main',
      token: cleanToken,
      passphrase: passphrase || '',
      user: {
        login: user.login,
        name: user.name || user.login,
        avatarUrl: user.avatar_url || ''
      },
      loggedInAt: new Date().toISOString()
    };
    saveAuth(auth);
    return auth;
  }

  function loginLocalDemo({ passphrase }) {
    const auth = {
      mode: 'local',
      owner: 'local-preview',
      repo: 'daily_git',
      branch: 'main',
      token: '',
      passphrase: passphrase || '',
      user: { login: '本地主人', name: '本地试写模式', avatarUrl: '' },
      loggedInAt: new Date().toISOString()
    };
    saveAuth(auth);
    return auth;
  }

  async function fetchStaticJson(relativePath, fallback) {
    try {
      const sep = relativePath.includes('?') ? '&' : '?';
      const res = await fetch(`${relativePath}${sep}_t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch {
      return JSON.parse(JSON.stringify(fallback));
    }
  }

  async function readGitHubJson(auth, filePath, fallback) {
    try {
      const data = await apiRequest(
        `/repos/${encodeURIComponent(auth.owner)}/${encodeURIComponent(auth.repo)}/contents/${filePath}?ref=${encodeURIComponent(auth.branch)}`,
        auth.token
      );
      SHA_CACHE[filePath] = data.sha;
      const content = base64ToUtf8(data.content);
      return JSON.parse(content);
    } catch (err) {
      if (err.status === 404) {
        delete SHA_CACHE[filePath];
        return JSON.parse(JSON.stringify(fallback));
      }
      throw err;
    }
  }

  async function writeGitHubJson(auth, filePath, payload, commitMessage) {
    const jsonString = JSON.stringify(payload, null, 2) + '\n';
    const contentB64 = utf8ToBase64(jsonString);

    const doPut = async (sha) => {
      const body = {
        message: commitMessage,
        content: contentB64,
        branch: auth.branch
      };
      if (sha) body.sha = sha;
      const res = await apiRequest(
        `/repos/${encodeURIComponent(auth.owner)}/${encodeURIComponent(auth.repo)}/contents/${filePath}`,
        auth.token,
        { method: 'PUT', body: JSON.stringify(body) }
      );
      SHA_CACHE[filePath] = res?.content?.sha;
      return {
        sha: res?.commit?.sha?.slice(0, 7) || '',
        commitUrl: res?.commit?.html_url || ''
      };
    };

    try {
      if (!SHA_CACHE[filePath]) {
        try {
          const existing = await apiRequest(
            `/repos/${encodeURIComponent(auth.owner)}/${encodeURIComponent(auth.repo)}/contents/${filePath}?ref=${encodeURIComponent(auth.branch)}`,
            auth.token
          );
          SHA_CACHE[filePath] = existing.sha;
        } catch (err) {
          if (err.status !== 404) throw err;
        }
      }
      return await doPut(SHA_CACHE[filePath]);
    } catch (err) {
      // Handle 409/422 SHA mismatch by refetching latest SHA once
      if (err.status === 409 || err.status === 422) {
        const latest = await apiRequest(
          `/repos/${encodeURIComponent(auth.owner)}/${encodeURIComponent(auth.repo)}/contents/${filePath}?ref=${encodeURIComponent(auth.branch)}`,
          auth.token
        );
        SHA_CACHE[filePath] = latest.sha;
        return await doPut(latest.sha);
      }
      throw err;
    }
  }

  async function checkLocalDiskServer() {
    if (!['127.0.0.1', 'localhost'].includes(window.location.hostname)) return false;
    try {
      const res = await fetch('/api/local-status', { cache: 'no-store' });
      const data = await res.json();
      return Boolean(res.ok && data?.diskSave);
    } catch {
      return false;
    }
  }

  async function uploadImage(auth, file) {
    if (!auth || auth.mode !== 'github') {
      const hasDisk = await checkLocalDiskServer();
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('读取图片失败'));
        reader.readAsDataURL(file);
      });
      if (hasDisk) {
        const res = await fetch('/api/local-upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, base64: dataUrl.split(',')[1] || '' })
        });
        const out = await res.json();
        if (!res.ok || !out.ok) throw new Error(out.error || '本地图片保存失败');
        return { url: out.url, isLocal: false };
      }
      return { url: dataUrl, isLocal: true };
    }
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        resolve(result.split(',')[1] || '');
      };
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.readAsDataURL(file);
    });
    const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const rand = Math.random().toString(36).slice(2, 6);
    const filePath = `assets/uploads/${stamp}-${rand}.${ext}`;
    await apiRequest(
      `/repos/${encodeURIComponent(auth.owner)}/${encodeURIComponent(auth.repo)}/contents/${filePath}`,
      auth.token,
      {
        method: 'PUT',
        body: JSON.stringify({
          message: `upload: add image ${filePath}`,
          content: base64,
          branch: auth.branch
        })
      }
    );
    return { url: `./${filePath}`, isLocal: false };
  }

  async function loadAll(auth) {
    const seed = window.SEED_DATA;
    if (auth?.mode === 'github') {
      try {
        const [site, entries, reviews, vault] = await Promise.all([
          readGitHubJson(auth, 'data/site.json', seed.site),
          readGitHubJson(auth, 'data/entries.json', seed.entries),
          readGitHubJson(auth, 'data/reviews.json', seed.reviews),
          readGitHubJson(auth, 'data/vault.json', seed.vault)
        ]);
        return { site, entries, reviews, vault, source: 'github' };
      } catch (err) {
        console.warn('GitHub API read failed, falling back to static files:', err);
      }
    }

    const [site, entries, reviews, vault] = await Promise.all([
      fetchStaticJson('./data/site.json', seed.site),
      fetchStaticJson('./data/entries.json', seed.entries),
      fetchStaticJson('./data/reviews.json', seed.reviews),
      fetchStaticJson('./data/vault.json', seed.vault)
    ]);

    if (auth?.mode === 'local') {
      const hasDisk = await checkLocalDiskServer();
      if (hasDisk) {
        return { site, entries, reviews, vault, source: 'local-disk' };
      }
      const cached = getLocalDemoData();
      if (cached) {
        return {
          site: cached.site || site,
          entries: cached.entries || entries,
          reviews: cached.reviews || reviews,
          vault: cached.vault || vault,
          source: 'local'
        };
      }
    }

    return { site, entries, reviews, vault, source: 'static' };
  }

  async function saveResource(auth, resourceName, data, fullBundle, commitMessage) {
    if (!auth) throw new Error('请先以主人身份登录');
    if (auth.mode === 'local') {
      const hasDisk = await checkLocalDiskServer();
      if (hasDisk) {
        const res = await fetch('/api/local-save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource: resourceName, data })
        });
        const out = await res.json();
        if (!res.ok || !out.ok) throw new Error(out.error || '写入本地文件失败');
        return { localDisk: true, path: out.path };
      }
      saveLocalDemoData(fullBundle);
      return { local: true, sha: 'local' };
    }
    const pathMap = {
      site: 'data/site.json',
      entries: 'data/entries.json',
      reviews: 'data/reviews.json',
      vault: 'data/vault.json'
    };
    const filePath = pathMap[resourceName];
    if (!filePath) throw new Error(`未知数据文件: ${resourceName}`);
    return await writeGitHubJson(auth, filePath, data, commitMessage);
  }

  return {
    detectGitHubFromLocation,
    getAuth,
    saveAuth,
    clearAuth,
    clearLocalDemoData,
    verifyGitHubLogin,
    loginLocalDemo,
    loadAll,
    saveResource,
    uploadImage
  };
})();
