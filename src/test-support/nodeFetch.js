const http = require('node:http');
const { Buffer } = require('node:buffer');

// jest-expo replaces the global fetch with a mock that answers nothing. Importing this restores a working one over
// node:http (enough for firebase/auth against the emulator), only when an emulator host is set.
const nodeFetch = (url, init) =>
  new Promise((resolve, reject) => {
    const req = http.request(String(url), { method: init?.method, headers: init?.headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        const status = res.statusCode ?? 0;
        resolve({ ok: status >= 200 && status < 300, status, json: async () => JSON.parse(text), text: async () => text });
      });
    });
    req.on('error', reject);
    req.end(init?.body);
  });

if (process.env.FIREBASE_AUTH_EMULATOR_HOST) globalThis.fetch = nodeFetch;
