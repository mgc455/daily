/* Client-side AES-256-GCM + PBKDF2 encryption for private journal entries.
   Ciphertext is stored in data/vault.json so even in a public GitHub repo,
   private entries cannot be read without the owner's passphrase. */
window.VaultCrypto = (() => {
  const ITERATIONS = 150000;

  function isSupported() {
    return typeof window.crypto !== 'undefined' && typeof window.crypto.subtle !== 'undefined';
  }

  function bytesToBase64(bytes) {
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  async function deriveKey(passphrase, saltBytes) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations: ITERATIONS,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptEntry(entryObj, passphrase) {
    if (!isSupported()) {
      throw new Error('当前浏览器环境不支持 Web Crypto 加密（请使用 HTTPS 或 localhost 访问）');
    }
    if (!passphrase || passphrase.length < 4) {
      throw new Error('请先设置至少 4 位的私密解锁口令');
    }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(passphrase, salt);
    const plaintext = new TextEncoder().encode(JSON.stringify(entryObj));
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);

    return {
      id: entryObj.id,
      date: entryObj.date,
      encrypted: true,
      version: 1,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(cipherBuf))
    };
  }

  async function decryptEntry(vaultItem, passphrase) {
    if (!isSupported() || !passphrase) {
      throw new Error('缺少加密支持或私密口令');
    }
    const salt = base64ToBytes(vaultItem.salt);
    const iv = base64ToBytes(vaultItem.iv);
    const cipherBytes = base64ToBytes(vaultItem.ciphertext);
    const key = await deriveKey(passphrase, salt);
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipherBytes);
    const parsed = JSON.parse(new TextDecoder().decode(plainBuf));
    return { ...parsed, isPrivate: true };
  }

  return { isSupported, encryptEntry, decryptEntry };
})();
