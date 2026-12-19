const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const http = require('node:http');
const { pathToFileURL } = require('node:url');

const browser = [
  process.env.CHROME_BIN,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].find((candidate) => candidate && fs.existsSync(candidate));

test('crops, persists and restores Vault photos', { skip: !browser || typeof WebSocket === 'undefined', timeout: 60000 }, async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-browser-test-'));
  let child;
  let exited;
  let socket;
  try {
    const url = pathToFileURL(path.join(__dirname, 'collection-store-browser.html')).href;
    child = spawn(browser, [
      '--headless=new', '--disable-gpu', '--no-first-run',
      '--disable-extensions', '--allow-file-access-from-files',
      `--user-data-dir=${profile}`, '--remote-debugging-port=0', url
    ], { env: { ...process.env, TMP: profile, TEMP: profile, TMPDIR: profile }, windowsHide: true, stdio: 'ignore' });
    let launchError;
    child.on('error', (error) => { launchError = error; });
    exited = new Promise((resolve) => child.once('close', resolve));
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 200 && !fs.existsSync(portFile) && child.exitCode === null && !launchError; i++) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    if (launchError) throw launchError;
    assert.ok(fs.existsSync(portFile), 'browser did not start');
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
    const pages = await new Promise((resolve, reject) => {
      const request = http.get(`http://127.0.0.1:${port}/json`, (response) => {
        let body = '';
        response.on('data', (chunk) => { body += chunk; });
        response.on('end', () => resolve(JSON.parse(body)));
      }).on('error', reject);
      request.setTimeout(5000, () => request.destroy(new Error('Browser debugger timed out.')));
    });
    socket = new WebSocket(pages.find((page) => page.type === 'page').webSocketDebuggerUrl);
    const result = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Browser test timed out.')), 30000);
      socket.addEventListener('error', (error) => { clearTimeout(timeout); reject(error); });
      socket.addEventListener('open', () => socket.send(JSON.stringify({
        id: 1, method: 'Runtime.evaluate', params: {
          expression: `(async () => {
            for (let i = 0; i < 400; i++) {
              const text = document.body && document.body.textContent;
              if (text === 'PASS' || (text && text.startsWith('FAIL:'))) return text;
              await new Promise(resolve => setTimeout(resolve, 50));
            }
            return 'Timed out waiting for browser tests';
          })()`,
          awaitPromise: true, returnByValue: true
        }
      })));
      socket.addEventListener('message', (event) => {
        const message = JSON.parse(event.data);
        if (message.id === 1) {
          clearTimeout(timeout);
          resolve(message.result.result.value);
        }
      });
    });
    assert.equal(result, 'PASS');
  } finally {
    if (socket) socket.close();
    if (child && child.exitCode === null) {
      child.kill();
    }
    if (exited) await exited;
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});
