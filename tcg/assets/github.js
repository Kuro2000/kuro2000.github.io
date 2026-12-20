// Saving through the GitHub Contents API with a fine-grained token kept only in this browser (localStorage).
// The token needs Contents: read and write on two repos: the private data repo and the Pages repo.
const API = 'https://api.github.com';
const CFG_KEY = 'tcg.settings';

export const DEFAULTS = { token: '', owner: 'Kuro2000', dataRepo: 'tcg-collection', dataPath: 'collection.json',
  pagesRepo: 'kuro2000.github.io', salePath: 'tcg/for-sale.json', branch: 'main' };
export const loadSettings = () => ({ ...DEFAULTS, ...JSON.parse(localStorage.getItem(CFG_KEY) || '{}') });
export const saveSettings = s => localStorage.setItem(CFG_KEY, JSON.stringify(s));
export const connected = s => !!(s.token && s.owner && s.dataRepo && s.pagesRepo);

export class GitHubError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function call(s, path, opts = {}) {
  const r = await fetch(API + path, { ...opts, headers: {
    Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28',
    Authorization: `Bearer ${s.token}`, ...(opts.body ? { 'Content-Type': 'application/json' } : {}), ...opts.headers } });
  if (r.status === 404) return null;
  if (!r.ok) {
    let msg = ''; try { msg = (await r.json()).message || ''; } catch { /* no body */ }
    const why = { 401: 'Token sai hoặc đã hết hạn.', 403: 'Token không có quyền ghi vào repo này.', 409: 'File trên GitHub vừa đổi ở nơi khác.', 422: 'File trên GitHub vừa đổi ở nơi khác.' }[r.status] || '';
    throw new GitHubError(r.status, [why, msg].filter(Boolean).join(' '));
  }
  return r.status === 204 ? {} : r.json();
}

// UTF-8 safe base64, in chunks so large files do not overflow the call stack.
function toBase64(text) {
  const bytes = new TextEncoder().encode(text); let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const fromBase64 = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
const enc = p => p.split('/').map(encodeURIComponent).join('/');

// Read a JSON file: { data, sha }, or null when the file does not exist yet.
export async function readJSON(s, repo, path) {
  const f = await call(s, `/repos/${s.owner}/${repo}/contents/${enc(path)}?ref=${encodeURIComponent(s.branch)}`);
  if (!f) return null;
  let text = f.content ? fromBase64(f.content) : '';
  if (!text && f.sha) {   // files over 1 MB come without content; read the blob instead
    const b = await call(s, `/repos/${s.owner}/${repo}/git/blobs/${f.sha}`);
    text = fromBase64(b.content);
  }
  return { data: JSON.parse(text), sha: f.sha };
}

// Write a JSON file. Pass the sha you read; GitHub refuses the write if the file changed since (409/422).
export async function writeJSON(s, repo, path, data, sha, message) {
  const body = { message, content: toBase64(JSON.stringify(data, null, 1) + '\n'), branch: s.branch, ...(sha ? { sha } : {}) };
  const r = await call(s, `/repos/${s.owner}/${repo}/contents/${enc(path)}`, { method: 'PUT', body: JSON.stringify(body) });
  return r.content.sha;
}

// Check the token can see both repos and write to them.
export async function check(s) {
  const out = [];
  for (const repo of [s.dataRepo, s.pagesRepo]) {
    const r = await call(s, `/repos/${s.owner}/${repo}`).catch(e => ({ error: e.message }));
    if (!r) out.push(`Không thấy repo ${s.owner}/${repo} (chưa tạo, hoặc token chưa được cấp quyền repo này).`);
    else if (r.error) out.push(`${repo}: ${r.error}`);
    else if (r.permissions && !r.permissions.push) out.push(`Token chỉ đọc được ${repo}, chưa ghi được.`);
    else if (repo === s.dataRepo && !r.private) out.push(`Cảnh báo: ${repo} đang công khai; repo chứa bộ sưu tập nên để riêng tư.`);
  }
  return out;
}
