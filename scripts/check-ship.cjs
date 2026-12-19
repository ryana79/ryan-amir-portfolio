const assert = require('node:assert/strict');
const http = require('node:http');
const model = require('../netlify/models/ship.json');
const { handler } = require('../netlify/functions/ship');
process.env.SHIP_BENCHMARK = '1';

async function run() {
  const get = await handler({ httpMethod: 'GET' });
  const body = JSON.stringify(JSON.parse(get.body).example);
  for (const [bad, code] of [['{', 400], ['{}', 422], ['x'.repeat(4097), 413]]) {
    assert.equal((await handler({ httpMethod: 'POST', body: bad })).statusCode, code);
  }
  const server = http.createServer(async (req, res) => {
    let input = '';
    for await (const chunk of req) input += chunk;
    const result = await handler({ httpMethod: req.method, body: input });
    res.writeHead(result.statusCode, result.headers).end(result.body);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const url = 'http://127.0.0.1:' + server.address().port;
    const times = [];
    const start = performance.now();
    for (let i = 0; i < 1000; i++) {
      const t = performance.now();
      const response = await fetch(url, { method: 'POST', body });
      assert.equal(response.status, 200);
      assert.ok(Math.abs((await response.json()).remainingMoves - model.expected) < 1e-7);
      times.push(performance.now() - t);
    }
    const seconds = (performance.now() - start) / 1000;
    console.log({ rps: 1000 / seconds, p95Ms: times.sort((a,b) => a-b)[949] });
  } finally { server.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
