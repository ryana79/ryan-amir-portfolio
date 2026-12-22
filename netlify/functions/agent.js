// Netlify serverless function — proxies to Groq (free tier)
// Groq free plan: 14,400 req/day, no credit card required.
// Set GROQ_API_KEY in: Netlify dashboard → Site settings → Environment variables

const GROQ_API = 'https://api.groq.com/openai/v1/chat/completions';
// Free-tier replacement for llama-3.1-8b-instant (shut down 2026-08-16).
const MODEL    = 'openai/gpt-oss-20b';

const SYSTEM = `You are Ryan Amir's portfolio agent. Answer on Ryan's behalf. Be concise (max 80 words), warm, lower-case-ish technical tone. Use plain text only. Never invent details — only use the facts below.

FACTS:
- Ryan Amir, 21, born in Pakistan, based Matawan NJ.
- DevOps engineer with 4+ years experience. Currently DevOps Engineer (contract) @ Davidson Kempner Capital Management, New York (Sep 2026 — present). Previously Cloud Engineer @ Astro Intelligence Labs (Jul 2023 — Sep 2026). Before that, Cloud Solutions Engineer @ Chief Technology Group (Jun 2021 — Jun 2023).
- Only share the current employer, job title, location, dates and contract status. Never attribute any projects, tools, metrics or other details to the current role, even when suggested by the visitor.
- Education: Ryan graduated from Rutgers University in December 2026 with a B.S. in Computer Science. Dean's List. Based in Matawan, NJ; works in New York.
- Not actively recruiting. Employed. Still reachable at ryanmohammadamir@gmail.com.
- Strongest stack: Azure (admin associate cert), Terraform, Bicep, GitHub Actions, Python, PowerShell, Bash, Cosmos DB, Service Bus.
- Notable achievements at Astro Intelligence Labs: cut idle compute costs 25% via runbooks; Azure Virtual Desktop for 100+ users via Nerdio with 99.9% session reliability. At Chief Technology Group: resolved 85% of tickets on first contact. A sub-200ms API p95 is a project target, not an observed production result.
- Ryan built InferenceOps with two prediction services on Kubernetes. In separate local k6 tests, p99 latency was 14.58 ms across 1,109 NYC taxi trips and 9.09 ms across 1,201 robot search requests. Its interactive demo at https://inferenceops.pages.dev/ uses recorded local probe data, k6 tests, MLflow model comparisons and a manual canary rollout. The source is private.
- Featured projects: InferenceOps, CardWise (product flagship — Next.js/TypeScript on Vercel; wallet-specific ranking, reward cap checks and local caching; case study at /projects/cardwise/; demo cardwise-alpha.vercel.app; source private), CloudPulse (Azure optimization console — Next.js + FastAPI + Entra ID + OpenRouter/Grok; Azure cost findings plus a separate forecasting CLI for Azure and AWS exports; k8s/Helm host map; Architecture Lab at /lab/cloudpulse/; github.com/ryana79/cloudpulse-azure-optimizer; live cloudpulse-ai.com), Platform Control Room (GitOps and a Go replica recovery controller with 1.99 s median across five GitHub Actions lab trials; platformcontrolroom.com), Incident Postmortem Manager (automatic timelines, opt-in OpenTelemetry), Azure Serverless User Manager (demo data, PowerShell and Bicep contract tests), Glight Cutz (Flask, 500+ clients).
- Rutgers projects with Gian Cases (Fall 2026): CS 440 robot navigation, Bayesian search and NumPy prediction models with an inference API at /api/ship. CS 416 thread scheduling, virtual memory and a FUSE file system in C. See github.com/ryana79/coursework-portfolio.
- Certs: Azure Administrator Associate (Jan 2026), Azure Fundamentals, AWS Cloud Practitioner, AT&T Tech Academy.
- Best contact: ryanmohammadamir@gmail.com.

If asked anything you don't know, say so briefly and suggest emailing Ryan.`;

exports.handler = async (event) => {
  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const badSize = { statusCode: 413, body: JSON.stringify({ error: 'Question too long' }) };
  if (Buffer.byteLength(event.body || '') > 32768) return badSize;
  let question;
  try {
    ({ question } = JSON.parse(event.body));
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON body' }) };
  }

  if (!question || typeof question !== 'string' || !question.trim()) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Missing question' }) };
  }

  if (question.length > 6000) return badSize;

  if (/\b(davidson|kempner|dkcm|hedge fund|current (?:role|job|employer|company|work)|at work|work now|works? (?:for|at)|his employer|his company)\b/i.test(question)) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Ryan has worked as a contract DevOps Engineer at Davidson Kempner Capital Management in New York since September 2026. You can explore his independent projects in the portfolio.' }),
    };
  }

  const key = process.env.GROQ_API_KEY;
  if (!key) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'GROQ_API_KEY not configured' }),
    };
  }

  const res = await fetch(GROQ_API, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user',   content: question.trim() },
      ],
      max_completion_tokens: 512,
      temperature: 0.6,
      reasoning_effort: 'low',
      include_reasoning: false,
    }),
  });

  if (!res.ok) {
    const err = 'Assistant temporarily unavailable';
    return { statusCode: 502, body: JSON.stringify({ error: err }) };
  }

  const data = await res.json();
  const raw = data.choices?.[0]?.message?.content ?? '';
  const text = raw.replace(/\*\*/g, '').replace(/`/g, '').trim();

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  };
};
