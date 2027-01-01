import {stampRelease, runtimeFingerprint} from './runtime-fingerprint.mjs';
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
const origin = 'https://jypprague.cz';
const registration = 'https://jyp-prague-jan31.lapid-2426.chatgpt.site/register';
const description = 'Jewish professional network in Prague for people aged 25–40: business, finance, technology and entrepreneurship. Networking Brunch, 30 January 2027 at 11:30. Participation fee: 350 CZK.';
const title = 'JYP Prague · Networking Brunch | 30 January 2027';
const output = 'pages-dist';
rmSync(output, { recursive: true, force: true });
mkdirSync(join(output, 'register'), { recursive: true });
let html = stampRelease(readFileSync('worker/page.html', 'utf8'));
html = html.replaceAll('__PAGE_TITLE__', title).replaceAll('__PAGE_DESCRIPTION__', description).replaceAll('__PAGE_URL__', origin + '/').replaceAll('__PUBLIC_ORIGIN__', origin);
// Keep the dialog local. Only the JSON submission goes to the registration service.
html = html.replace("fetch('/register',", "fetch('" + registration + "',");
const ctas = (html.match(/<button[^>]* data-join>/g) || []).length;
if (!ctas || !html.includes("fetch('" + registration + "',") || html.includes('__PUBLIC_ORIGIN__')) throw new Error('Static conversion incomplete');
for (const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
  if (match[1].trim() && !match[0].includes('application/ld+json')) new Function(match[1]);
}
writeFileSync(join(output, 'index.html'), html);
for (const name of readdirSync('worker')) if (/\.(png|jpe?g|webp|svg|ico)$/i.test(name)) copyFileSync(join('worker', name), join(output, name));
writeFileSync(join(output, '.nojekyll'), '');
const application = html.replace('<title>' + title + '</title>', '<title>Apply for JYP Prague · Networking Brunch</title>')
  .replace('rel="canonical" href="' + origin + '/"', 'rel="canonical" href="' + origin + '/register/"');
writeFileSync(join(output, 'register', 'index.html'), application);
writeFileSync(join(output, 'release.txt'), runtimeFingerprint() + '\n');
console.log('GitHub Pages build ready; ' + ctas + ' application links use the existing registration server.');
