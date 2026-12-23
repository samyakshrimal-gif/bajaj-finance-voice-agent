// Fails if any value from .env appears in a file git would publish.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const cwd = new URL('..', import.meta.url);
const names = readFileSync(new URL('.env', cwd), 'utf8').match(/^[A-Z_]+(?==)/gm) ?? [];
// These two are public by design: the base URL is in the tool JSON, the widget key and agent ID are in the page.
const PUBLIC = ['MESA_API_BASE_URL', 'WEBHOOK_BASE_URL', 'BOLNA_AGENT_ID', 'BOLNA_PUBLIC_WIDGET_KEY'];
const secrets = names.filter((n) => !PUBLIC.includes(n) && (process.env[n] ?? '').length >= 6 && !process.env[n].startsWith('YOUR_'));
const PATTERNS = [/mesa-s1-[\w]{8,}/, /\bbn-[a-f0-9]{16,}/, /\b\d{8,10}:[\w-]{30,}/];

const files = execSync('git ls-files -co --exclude-standard -z', { cwd }).toString().split('\0').filter(Boolean);
let found = 0;
for (const file of files) {
  const text = readFileSync(new URL(encodeURI(file), cwd)).toString('latin1');
  for (const n of secrets) if (text.includes(process.env[n])) found += console.error(`LEAK: ${n} in ${file}`) ?? 1;
  for (const p of PATTERNS) if (p.test(text)) found += console.error(`LEAK: looks like a key in ${file}`) ?? 1;
}
console.log(found ? `${found} problem(s)` : `Clean: ${files.length} files checked against ${secrets.length} secrets`);
process.exitCode = found ? 1 : 0;
