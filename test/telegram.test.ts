import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

test('sendTelegram envia HTML para a API configurada', async () => {
  const recebidos: { url: string; body: any }[] = [];
  const srv = createServer((req, res) => {
    let b = '';
    req.on('data', (d) => (b += d));
    req.on('end', () => {
      recebidos.push({ url: req.url!, body: JSON.parse(b) });
      res.setHeader('content-type', 'application/json');
      res.end('{"ok":true}');
    });
  }).listen(0);
  const port = (srv.address() as AddressInfo).port;
  process.env.TELEGRAM_API_BASE = `http://127.0.0.1:${port}`;
  process.env.TELEGRAM_BOT_TOKEN = '123:TESTE';
  process.env.TELEGRAM_CHAT_ID = '123456789';
  const { sendTelegram } = await import('../src/telegram.ts');
  assert.equal(await sendTelegram('<b>oi</b>'), true);
  srv.close();
  assert.equal(recebidos[0].url, '/bot123:TESTE/sendMessage');
  assert.equal(recebidos[0].body.parse_mode, 'HTML');
  assert.equal(recebidos[0].body.chat_id, '123456789');
});
