const model = require('../models/ship.json');

exports.handler = async (event) => {
  const start = performance.now();
  function reply(statusCode, data) {
    const ms = (performance.now() - start).toFixed(4);
    if (!process.env.SHIP_BENCHMARK) {
      console.info(JSON.stringify({ model: model.version, statusCode, durationMs: Number(ms) }));
    }
    return {
      statusCode, body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
                 'Server-Timing': 'inference;dur=' + ms },
    };
  }
  if (event.httpMethod === 'GET') {
    return reply(200, {
      version: model.version, featureOrder: model.features, example: { features: model.example },
      heldOutFrames: model.frames, meanAbsoluteError: model.mae, baselineMAE: model.baseline_mae,
    });
  }
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Use GET or POST' });
  if (event.body?.length > 4096) return reply(413, { error: 'Payload too large' });
  let values;
  try { values = JSON.parse(event.body)?.features; }
  catch { return reply(400, { error: 'Expected JSON' }); }
  if (!Array.isArray(values) || values.length !== model.weights.length ||
      !values.every(x => Number.isFinite(x) && Math.abs(x) <= 10000)) {
    return reply(422, { error: 'Supply 12 bounded numbers in GET feature order' });
  }
  const estimate = values.reduce((sum, x, i) => sum + x * model.weights[i], model.bias);
  return reply(200, { version: model.version, remainingMoves: Math.max(0, estimate) });
};
