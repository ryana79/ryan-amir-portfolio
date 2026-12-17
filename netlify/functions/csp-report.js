// Log only the directive. Never log raw reports, samples or visitor URLs.
exports.handler = async ({ httpMethod, body }) => {
  if (httpMethod !== 'POST') return { statusCode: 405, body: '' };
  if (!body || body.length > 16384) return { statusCode: 413, body: '' };
  try {
    const directive = JSON.parse(body)['csp-report']?.['effective-directive'];
    if (/^[a-z-]{1,48}$/.test(directive || '')) console.info('CSP report', directive);
  } catch {
    return { statusCode: 400, body: '' };
  }
  return { statusCode: 204, body: '' };
};
