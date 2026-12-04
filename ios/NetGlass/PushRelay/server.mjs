import http2 from 'node:http2';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';

/**
 * NetGlass APNs Push Relay
 * Поддерживает регистрацию deviceToken из Swift-приложения и отправку
 * HTTP/2 Push-уведомлений в Apple Push Notification service (APNs) с .p8 ключом.
 */

const APNS_HOST = process.env.APNS_SANDBOX === 'true'
  ? 'https://api.sandbox.push.apple.com'
  : 'https://api.push.apple.com';

const TEAM_ID = process.env.APPLE_TEAM_ID || '';
const KEY_ID = process.env.APNS_KEY_ID || '';
const BUNDLE_ID = process.env.APP_BUNDLE_ID || 'com.oevrik.school.app';
const KEY_PATH = process.env.APNS_AUTH_KEY_PATH || './AuthKey.p8';

const registeredDevices = new Map();

function createApnsJwt() {
  const privateKey = fs.readFileSync(KEY_PATH, 'utf8');
  const header = Buffer.from(JSON.stringify({ alg: 'ES256', kid: KEY_ID })).toString('base64url');
  const claims = Buffer.from(JSON.stringify({ iss: TEAM_ID, iat: Math.floor(Date.now() / 1000) })).toString('base64url');
  const signingInput = `${header}.${claims}`;
  const sign = crypto.createSign('SHA256');
  sign.update(signingInput);
  const signature = sign.sign({ key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return `${signingInput}.${signature}`;
}

export async function sendApnsPush(deviceToken, payload) {
  const client = http2.connect(APNS_HOST);
  const jwt = createApnsJwt();

  return new Promise((resolve, reject) => {
    const req = client.request({
      ':method': 'POST',
      ':path': `/3/device/${deviceToken}`,
      'authorization': `bearer ${jwt}`,
      'apns-topic': BUNDLE_ID,
      'apns-push-type': payload.aps['content-available'] ? 'background' : 'alert',
      'apns-priority': payload.aps['content-available'] ? '5' : '10'
    });

    req.setEncoding('utf8');
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      client.close();
      resolve({ status: 'sent', body });
    });
    req.on('error', (err) => {
      client.close();
      reject(err);
    });

    req.write(JSON.stringify(payload));
    req.end();
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/devices/register') {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      const data = JSON.parse(raw || '{}');
      if (data.deviceToken) {
        registeredDevices.set(data.deviceToken, data.preferences || {});
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, count: registeredDevices.size }));
    });
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(process.env.PORT || 8787, () => {
  console.log('NetGlass APNs Push Relay listening on port', process.env.PORT || 8787);
});
