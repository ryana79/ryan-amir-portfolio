const fs = require('fs');
const path = require('path');

/** Common crawlers and scripted clients — not a full block list; the visitor PDF renders contact digits as an image. */
const BOT_UA =
  /bot|crawler|spider|scrapy|curl\/|wget\/|python-requests|java\/|go-http|headless|phantom|slurp|ia_archiver|semrush|ahrefs|petalbot|bytespider|gptbot|chatgpt-user|claudebot|anthropic-ai|ccbot|dataforseo|mj12bot|dotbot|blexbot|serpstat|spbot/i;

const PDF_PATH = path.join(__dirname, '../../images/Ryan_Amir_Resume.pdf');

exports.handler = async (event) => {
  if (event.httpMethod !== 'GET' && event.httpMethod !== 'HEAD') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const ua = event.headers['user-agent'] || event.headers['User-Agent'] || '';
  if (BOT_UA.test(ua)) {
    return {
      statusCode: 403,
      headers: { 'Content-Type': 'text/plain', 'X-Robots-Tag': 'noindex' },
      body: 'Forbidden',
    };
  }

  let pdf;
  try {
    pdf = fs.readFileSync(PDF_PATH);
  } catch {
    return { statusCode: 404, body: 'Resume not found' };
  }

  const headers = {
    'Content-Type': 'application/pdf',
    'Content-Disposition': 'inline; filename="Ryan_Amir_Resume.pdf"',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'Cache-Control': 'private, max-age=3600',
  };

  if (event.httpMethod === 'HEAD') {
    return { statusCode: 200, headers: { ...headers, 'Content-Length': String(pdf.length) } };
  }

  return {
    statusCode: 200,
    headers,
    body: pdf.toString('base64'),
    isBase64Encoded: true,
  };
};