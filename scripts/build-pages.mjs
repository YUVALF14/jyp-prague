import {stampRelease, runtimeFingerprint} from './runtime-fingerprint.mjs';
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
const origin = 'https://yuvalf14.github.io/jyp-prague';
const registration = 'https://jyp-prague-jan31.lapid-2426.chatgpt.site/register';
const description = 'Jewish professional network in Prague: business, finance, technology and entrepreneurship. Networking Brunch, 31 January 2027.';
const title = 'JYP Prague · Networking Brunch | 31 January 2027';
const output = 'pages-dist';
rmSync(output, { recursive: true, force: true });
mkdirSync(join(output, 'register'), { recursive: true });
let html = stampRelease(readFileSync('worker/page.html', 'utf8'));
html = html.replaceAll('__PAGE_TITLE__', title).replaceAll('__PAGE_DESCRIPTION__', description).replaceAll('__PAGE_URL__', origin + '/').replaceAll('__PUBLIC_ORIGIN__', origin);
html = html.replace(/(\b(?:src|href)=")\/(?!\/)([^"]+)"/g, '$1./$2"');
let ctas = 0;
html = html.replace(/<button([^>]*\bdata-join\b[^>]*)>([\s\S]*?)<\/button>/g, (_, attrs, label) => {
  ctas++;
  return '<a' + attrs + ' href="' + registration + '">' + label + '</a>';
});
if (!ctas) throw new Error('No application buttons found');
html = html.replace("const inviteUrl=new URL('/register',location.origin).href;", "const inviteUrl=" + JSON.stringify(origin + '/register/') + ";");
html = html.replace("document.querySelectorAll('[data-join]').forEach(button=>button.onclick=openRegistration);", '');
html = html.replace('</style>', 'a[data-join]{text-decoration:none}nav a[data-join]{display:inline-flex}nav a.outline:hover{color:var(--ink)}\n</style>');
if (html.includes('__PUBLIC_ORIGIN__') || html.includes('button.onclick=openRegistration') || html.includes("const inviteUrl=new URL('/register'")) throw new Error('Static conversion incomplete');
for (const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
  if (match[1].trim() && !match[0].includes('application/ld+json')) new Function(match[1]);
}
writeFileSync(join(output, 'index.html'), html);
for (const name of readdirSync('worker')) if (/\.(png|jpe?g|webp|svg|ico)$/i.test(name)) copyFileSync(join('worker', name), join(output, name));
writeFileSync(join(output, '.nojekyll'), '');
writeFileSync(join(output, 'register', 'index.html'), '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>JYP Prague · Application</title><meta http-equiv="refresh" content="0;url=' + registration + '"><link rel="canonical" href="' + registration + '"><body><p><a href="' + registration + '">Open the JYP Prague application</a></p></body></html>');
writeFileSync(join(output, 'release.txt'), runtimeFingerprint() + '\n');
console.log('GitHub Pages build ready; ' + ctas + ' application links use the existing registration server.');
