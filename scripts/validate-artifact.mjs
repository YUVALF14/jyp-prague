import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workerPath = resolve(projectRoot, "dist/server/index.js");
const manifestPath = resolve(projectRoot, "dist/.openai/hosting.json");

const [source, manifest] = await Promise.all([
  readFile(workerPath, "utf8"),
  readFile(manifestPath, "utf8"),
]);
JSON.parse(manifest);

// A data URL forces ESM parsing even though the generated output has no package.json.
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const workerModule = await import(moduleUrl);
assert.equal(
  typeof workerModule.default?.fetch,
  "function",
  `${pathToFileURL(workerPath)} must export default.fetch`,
);

console.log("Artifact is valid ESM and exports default.fetch");

// Registration regression checks against a completely isolated in-memory DB.
// Never POST synthetic records to the production service.
const { DatabaseSync } = await import('node:sqlite');
const { readdirSync, readFileSync } = await import('node:fs');
const { runtimeFingerprint } = await import('./runtime-fingerprint.mjs');
const db = new DatabaseSync(':memory:');
const migrationRoot = resolve(projectRoot, 'drizzle');
for (const name of readdirSync(migrationRoot).filter(n => n.endsWith('.sql')).sort()) {
  db.exec(readFileSync(resolve(migrationRoot, name), 'utf8'));
}
assert.equal(JSON.parse(manifest).d1, 'DB', 'Existing production database binding must be preserved');
const env = { DB: { prepare: sql => ({ bind: (...args) => ({ run: () => db.prepare(sql).run(...args) }) }) } };
const origin = 'https://test.invalid';
const fetchWorker = (path, init) => workerModule.default.fetch(new Request(origin + path, init), env);
const nativeDate = globalThis.Date;
const simulatedNow = nativeDate.parse('2027-01-01T10:00:00Z');
globalThis.Date = class extends nativeDate {
  constructor(...args) { super(...(args.length ? args : [simulatedNow])); }
  static now() { return simulatedNow; }
};
try {
  for (const path of ['/', '/register', '/register/']) {
    const reply = await fetchWorker(path);
    assert.equal(reply.status, 200);
    const html = await reply.text();
    assert.ok(html.includes('name="jyp-release" content="' + runtimeFingerprint() + '"'));
    assert.ok(html.includes('30 January 2027 · 11:30'));
    assert.ok(html.includes('DTSTART:20270130T103000Z'));
    assert.ok(html.includes('Participation fee'));
    assert.ok(html.includes('350 CZK'));
    assert.ok(!html.includes('Beseder Gallery'));
    assert.ok(html.includes('Networking Brunch'));
    assert.ok(html.includes('type="hidden" name="attendance"'));
    assert.ok(!html.includes('Availability on 30 January')); 
    assert.ok(!html.includes('31 January 2027'));
    for (const field of ['name','email','profession','workplace','sector','attendance']) {
      assert.ok(html.includes('name="' + field + '"'), 'Missing registration field: ' + field);
    }
    for (const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
      if (match[1].trim() && !match[0].includes('application/ld+json')) new Function(match[1]);
    }
  }
  const sample = {name:'Synthetic test', email:'sync-check@example.invalid', age:30,
    profession:'Analyst', workplace:'Example', sector:'Finance', attendance:'Yes',
    interests:[], followup:[], future_updates:'no'};
  const submit = (body, headers = {'Content-Type':'application/json'}) =>
    fetchWorker('/register', {method:'POST', headers, body:JSON.stringify(body)});
  for (const field of ['name','email','profession','workplace','sector','attendance']) {
    assert.equal((await submit({...sample, [field]:''})).status,400);
  }
  assert.equal((await submit({...sample, age:0})).status,400);
  assert.equal((await submit({...sample, website:'bot'})).status,400);
  assert.equal((await submit(sample, {'Content-Type':'application/json','Sec-Fetch-Site':'cross-site'})).status,403);
  assert.equal(db.prepare('SELECT count(*) AS n FROM registrations').get().n,0);
  const pagesOrigin='https://jypprague.cz';
  const preflight = origin => fetchWorker('/register',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}});
  const allow = await preflight(pagesOrigin);
  assert.equal(allow.status,204);
  assert.equal(allow.headers.get('Access-Control-Allow-Origin'),pagesOrigin);
  assert.equal((await preflight('https://unrelated.invalid')).status,403);
  const headers={'Content-Type':'application/json','Sec-Fetch-Site':'cross-site',Origin:pagesOrigin};
  assert.equal((await submit(sample,{...headers,Origin:'https://unrelated.invalid'})).status,403);
  const accepted = await submit(sample,headers);
  assert.equal(accepted.headers.get('Access-Control-Allow-Origin'),pagesOrigin);
  assert.equal(accepted.status,200);
  assert.deepEqual(await accepted.json(),{received:true});
  assert.equal(db.prepare('SELECT review_status FROM registrations WHERE email=?').get(sample.email).review_status,'pending');
  assert.equal((await submit({...sample, name:'Duplicate overwrite', future_updates:'yes'})).status,200);
  const row = db.prepare('SELECT name, future_updates, review_status FROM registrations WHERE email=?').get(sample.email);
  assert.equal(row.name,sample.name);
  assert.equal(row.future_updates,0);
  assert.equal(row.review_status,'pending');
  assert.equal(db.prepare('SELECT count(*) AS n FROM registrations').get().n,1);
  assert.equal((await fetchWorker('/registrations')).status,404);
  assert.equal((await fetchWorker('/api/registrations')).status,404);
  console.log('Registration regression checks passed: required fields, pending status, duplicates, privacy, and same release fingerprint.');
} finally {
  globalThis.Date = nativeDate;
  db.close();
}
