/* ============================================
   RYAN AMIR · PORTFOLIO 2026 · runtime
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  initSkyline();
  initScrollProgress();
  initNavigation();
  initTimelineDraw();
  initTabs();
  initFilter();
  initSubjectChips();
  initContactForm();
  initResumeLink();
  initAgent();
  initKeyboardShortcuts();
});

function initSkyline() {
  const hero = document.querySelector('.hero');
  const button = hero?.querySelector('.motion-toggle');
  const scene = hero?.querySelector('.skyline');
  if (!scene || !button) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  let paused = false;
  try { paused = localStorage.getItem('landscape-paused') === 'true'; }
  catch { /* Storage may be unavailable in private browsing. */ }
  let inView = true;

  function move(x, y) {
    scene.style.setProperty('--sky-x', x * -8 + 'px');
    scene.style.setProperty('--sky-y', y * -5 + 'px');
    scene.style.setProperty('--ridge-x', x * 14 + 'px');
    scene.style.setProperty('--ridge-y', y * 9 + 'px');
  }
  function onPointer(event) {
    if (event.pointerType !== 'mouse') return;
    const rect = hero.getBoundingClientRect();
    move(2 * (event.clientX - rect.left) / rect.width - 1,
         2 * (event.clientY - rect.top) / rect.height - 1);
  }
  function center() { move(0, 0); }
  function update() {
    const suspended = document.hidden || !inView;
    hero.classList.toggle('animated', !reduced.matches);
    hero.classList.toggle('paused', paused);
    hero.classList.toggle('offscreen', suspended);
    button.hidden = reduced.matches;
    button.setAttribute('aria-label', (paused ? 'Play' : 'Pause') + ' landscape animation');
    if (!paused && !suspended && !reduced.matches && mouse.matches) {
      hero.addEventListener('pointermove', onPointer);
      hero.addEventListener('pointerleave', center);
    } else {
      hero.removeEventListener('pointermove', onPointer);
      hero.removeEventListener('pointerleave', center);
      center();
    }
  }

  button.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem('landscape-paused', String(paused)); }
    catch { /* The control still works for this visit. */ }
    update();
  });
  reduced.addEventListener('change', update);
  mouse.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    }).observe(hero);
  }
  update();
}

function initNavigation() {
  const links = [...document.querySelectorAll('.site-nav a')];
  const sections = links.map(link => document.querySelector(link.hash));
  const update = () => {
    let active = -1;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top < 150) active = i;
    });
    links.forEach((link, i) => {
      if (i === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

function initKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    // ignore when typing
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;

    if (e.key === '/') {
      e.preventDefault();
      const panelKs = document.getElementById('agent-panel');
      const closerKs = panelKs ? panelKs.querySelector('.agent-close') : null;
      const launcherKs = document.getElementById('agent-launcher');
      if (panelKs && closerKs && panelKs.hidden === false) {
        closerKs.click();
        return;
      }
      if (launcherKs) launcherKs.click();
    }
    if (e.key === 'g') {
      // 'g then h' — cheap chord
      window._gPending = true;
      setTimeout(() => { window._gPending = false; }, 900);
    }
    if (window._gPending && e.key === 'h') {
      window._gPending = false;
      document.getElementById('home')?.scrollIntoView();
    }
  });
}

/* ============================================
   SCROLL PROGRESS
   ============================================ */
function initScrollProgress() {
  const bar = document.querySelector('.scroll-progress span');
  if (!bar) return;
  const tick = () => {
    const h = document.documentElement;
    const total = h.scrollHeight - h.clientHeight;
    const pct = total > 0 ? (h.scrollTop / total) * 100 : 0;
    bar.style.width = pct + '%';
  };
  window.addEventListener('scroll', tick, { passive: true });
  tick();
}

/* Draw the experience connector once the panel is actually on screen. */
function initTimelineDraw() {
  const panel = document.getElementById('tab-experience');
  if (!panel) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const arm = () => {
    if (panel.hasAttribute('hidden') || panel.classList.contains('tl-drawn')) return;
    const rect = panel.getBoundingClientRect();
    const inView = rect.top < window.innerHeight * 0.9 && rect.bottom > 64;
    if (!inView) return;
    panel.classList.add('tl-draw');
    requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('tl-drawn')));
  };

  window.__armTimeline = arm;
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) arm(); });
  }, { threshold: 0.2 });
  obs.observe(panel);
}

/* ============================================
   TABS (WAI-ARIA)
   ============================================ */
function initTabs() {
  const tablist = document.querySelector('.tabs[role="tablist"]');
  if (!tablist) return;
  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
  const panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls'))).filter(Boolean);

  function activate(tab, { focusTab = true } = {}) {
    tabs.forEach(t => {
      const on = t === tab;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(p => {
      const on = p.id === tab.getAttribute('aria-controls');
      p.classList.toggle('active', on);
      if (on) p.removeAttribute('hidden');
      else p.setAttribute('hidden', '');
    });
    if (focusTab) tab.focus();
    if (tab.id === 'tabbtn-experience' && typeof window.__armTimeline === 'function') {
      window.__armTimeline();
    }
  }

  // ensure initial state
  const initial = tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0];
  if (initial) activate(initial, { focusTab: false });

  tabs.forEach(t => {
    t.addEventListener('click', () => activate(t));
    t.addEventListener('keydown', (e) => {
      const i = tabs.indexOf(t);
      let next = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next < 0) return;
      e.preventDefault();
      activate(tabs[next]);
    });
  });
}

/* ============================================
   FILTER
   ============================================ */
function initFilter() {
  const buttons = document.querySelectorAll('.filter-btn');
  const items = document.querySelectorAll('.portfolio-item');
  const count = document.getElementById('filter-count');

  function updateCount(visible, total) {
    if (count) count.textContent = visible + ' of ' + total + ' projects';
  }
  updateCount(items.length, items.length);
  buttons.forEach(b => {
    const key = b.dataset.filter;
    const n = [...items].filter(item => key === 'all' || item.dataset.category === key).length;
    b.textContent += ' ' + n;
  });

  buttons.forEach(b => {
    b.addEventListener('click', () => {
      buttons.forEach(x => {
        x.classList.remove('active');
        x.setAttribute('aria-pressed', 'false');
      });
      b.classList.add('active');
      b.setAttribute('aria-pressed', 'true');
      const f = b.dataset.filter;
      history.replaceState({...history.state, projectFilter:f}, '');
      let visible = 0;
      items.forEach(item => {
        const show = f === 'all' || item.dataset.category === f;
        item.hidden = !show;
        if (show) visible++;
      });
      updateCount(visible, items.length);
    });
  });
  [...buttons].find(b => b.dataset.filter === history.state?.projectFilter)?.click();
}

/* ============================================
   RÉSUMÉ (gated path; no searchable phone text)
   ============================================ */
function initResumeLink() {
  const link = document.querySelector('[data-resume-link]');
  if (!link) return;
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const url = link.getAttribute('href') || '/api/resume';
    window.open(url, '_blank', 'noopener,noreferrer');
  });
}

/* ============================================
   CONTACT FORM
   ============================================ */
function initContactForm() {
  const form = document.getElementById('contact-form');
  const msg = document.getElementById('msg');
  if (!form || !msg) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.className = 'form-message';
    const submit = form.querySelector('[type=submit]');
    if (submit.disabled) return;
    submit.disabled = true;
    msg.textContent = 'Sending your message…';

    const data = new FormData(form);
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: data,
      });
      if (res.ok) {
        msg.className = 'form-message is-success';
        msg.innerHTML = '<span class="form-ok">✓ DELIVERED</span> message queued · reply within 24h on weekdays';
        form.reset();
      } else {
        msg.className = 'form-message is-error';
        msg.textContent = '✕ delivery failed · email ryanmohammadamir@gmail.com';
      }
    } catch (err) {
      msg.className = 'form-message is-error';
      msg.textContent = 'Network issue. Try again or email ryanmohammadamir@gmail.com';
    } finally {
      submit.disabled = false;
    }
  });
}

function initSubjectChips() {
  const input = document.getElementById('contact-subject');
  const chips = document.querySelectorAll('.subject-chip');
  if (!input || !chips.length) return;
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      input.value = chip.dataset.subject || chip.textContent.trim();
      input.focus();
      chips.forEach(c => c.classList.toggle('active', c === chip));
    });
  });
}

function initAgent() {
  const launcher = document.getElementById('agent-launcher');
  const panel    = document.getElementById('agent-panel');
  const closeBtn = panel.querySelector('.agent-close');
  const form     = document.getElementById('agent-form');
  const input    = document.getElementById('agent-input');
  const body     = document.getElementById('agent-body');
  const chips    = panel.querySelectorAll('.agent-chip');

  let launcherClickGuardUntil = 0;



  function open() {
    if (performance.now() < launcherClickGuardUntil) return;
    panel.hidden = false;
    document.documentElement.classList.add('agent-open');
    setTimeout(() => input.focus(), 80);
  }
  function close() {
    panel.hidden = true;
    document.documentElement.classList.remove('agent-open');
    launcherClickGuardUntil = performance.now() + 450;
    try { launcher.focus(); } catch (_) { /* noop */ }
  }

  launcher.addEventListener('click', (e) => {
    if (!panel.hidden) return;
    if (performance.now() < launcherClickGuardUntil) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    open();
  });
  launcher.addEventListener('keydown', (e) => {
    if (!panel.hidden) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
  });

  /** Mobile: synthetic "click" after touchend can hit the FAB under the panel — swallow it. */
  function onCloseInteract(ev) {
    if (ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    close();
  }
  closeBtn.addEventListener('touchend', onCloseInteract, { passive: false });
  closeBtn.addEventListener('click', onCloseInteract);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) close();
  });

  function addMsg(role, text, htmlExtra) {
    const wrap = document.createElement('div');
    wrap.className = 'agent-msg agent-msg-' + (role === 'user' ? 'user' : 'bot');
    const r = document.createElement('span');
    r.className = 'agent-msg-role';
    r.textContent = role === 'user' ? 'you' : 'agent';
    const t = document.createElement('span');
    t.className = 'agent-msg-text';
    t.textContent = text;
    if (htmlExtra) t.appendChild(htmlExtra);
    wrap.append(r, t);
    body.appendChild(wrap);
    body.scrollTop = body.scrollHeight;
    return t;
  }

  function showTyping() {
    const w = document.createElement('div');
    w.className = 'agent-msg agent-msg-bot agent-typing-wrap';
    w.innerHTML = `<span class="agent-msg-role">agent</span><span class="agent-typing"><span class="dot"></span><span class="dot"></span><span class="dot"></span></span>`;
    body.appendChild(w);
    body.scrollTop = body.scrollHeight;
    return w;
  }

  function localAnswer(q) {
    const s = q.toLowerCase();
    const has = (...words) => words.some(w => s.includes(w));

    if (/\b(davidson|kempner|dkcm|hedge fund|current (?:role|job|employer|company|work)|at work|work now|works? (?:for|at)|his employer|his company)\b/i.test(q)) return 'Ryan has worked as a contract DevOps Engineer at Davidson Kempner Capital Management in New York since September 2026. You can explore his independent projects in the portfolio.';
    if (has('cardwise', 'card wise', 'rewards')) {
      return 'CardWise is a credit-card rewards optimizer. Next.js and TypeScript on Vercel, ranking cards with reward caps, fees and a wallet-specific cache. Case study at /projects/cardwise/. The demo is cardwise-alpha.vercel.app. Source is private.';
    }
    if (has('inferenceops', 'inference ops')) {
      return 'Ryan built InferenceOps with two prediction services on Kubernetes. In separate local k6 tests, p99 latency was 14.58 ms across 1,109 NYC taxi trips and 9.09 ms across 1,201 robot search requests. Replay both tests at https://inferenceops.pages.dev/.';
    }
    if (has('cloudpulse', 'cloud pulse')) {
      return 'CloudPulse is an Azure optimization console: Next.js, FastAPI, Entra ID, and OpenRouter/Grok. It traces Azure cost spikes and has a forecasting CLI for Azure and AWS cost exports. The architecture lab is at /lab/cloudpulse/, the app is cloudpulse-ai.com, and the source is github.com/ryana79/cloudpulse-azure-optimizer.';
    }
    if (has('platform control room')) return 'The portal validates Kubernetes deployments. In a separate recovery lab, a Go controller restored a scaled-down workload in a median of 1.99 seconds across five GitHub Actions trials. See platformcontrolroom.com.';
    if (has('postmortem')) return 'Incident Postmortem Manager records status changes on a timeline and supports OpenTelemetry traces for API writes. Try incident-postmortem-manager.netlify.app.';
    if (has('serverless user')) return 'The demo lets you list and create sample users. PowerShell supports the same workflow and checks the compiled Azure infrastructure template. Try azure-user-manager.netlify.app.';
    if (has('coursework', 'rutgers', 'cs 416', 'cs 440', 'operating systems', 'artificial intelligence')) {
      return 'Ryan graduated from Rutgers in December 2026 with a B.S. in Computer Science. He and Gian Cases built robot search policies and prediction models in Python, plus a scheduler, virtual memory manager and file system in C. Explore the projects at github.com/ryana79/coursework-portfolio.';
    }
    if (has('stack', 'azure', 'terraform', 'skills', 'tools')) {
      return 'Strongest stack: Azure (Administrator Associate), Terraform, Bicep, GitHub Actions, Python, PowerShell, Bash, Cosmos DB, and Service Bus.';
    }
    if (has('work', 'job', 'role', 'davidson', 'kempner', 'astro', 'employ', 'open')) {
      return 'Ryan is a DevOps Engineer in New York. He previously worked at Astro Intelligence Labs and Chief Technology Group.';
    }
    if (has('school', 'rutgers', 'education', 'college', 'study', 'graduat', 'degree')) {
      return 'Ryan graduated from Rutgers University in December 2026 with a B.S. in Computer Science. Dean\'s List. He is based in Matawan, NJ, and works in New York.';
    }
    if (has('cert', 'certification')) {
      return 'Certs: Azure Administrator Associate (Jan 2026), Azure Fundamentals, AWS Cloud Practitioner, and AT&T Technology Academy.';
    }
    if (has('contact', 'email', 'reach', 'hire')) {
      return 'Best contact is ryanmohammadamir@gmail.com. GitHub is github.com/ryana79.';
    }
    if (has('project', 'built', 'ship')) {
      return 'Featured work: InferenceOps, CardWise, CloudPulse, Platform Control Room (platformcontrolroom.com), Incident Postmortem Manager, Azure Serverless User Manager, and Glight Cutz.';
    }
    return 'That is not in the notes. Email Ryan at ryanmohammadamir@gmail.com and he can answer it directly.';
  }

  async function ask(q) {
    if (!q.trim()) return;
    addMsg('user', q);
    const typing = showTyping();
    let text = '';
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      });
      if (res.ok) {
        const data = await res.json();
        text = (data.text || '').trim();
      }
    } catch (_) { /* static host or network: answer from the fact sheet */ }
    typing.remove();
    addMsg('agent', text || localAnswer(q));
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value;
    input.value = '';
    ask(q);
  });

  chips.forEach(c => {
    c.addEventListener('click', () => ask(c.textContent));
  });
}

// Keep the initial page independent of lab data and the React architecture app.
document.querySelectorAll('[data-lab]').forEach(trigger => {
  const panel = document.getElementById(trigger.getAttribute('aria-controls'));
  const label = trigger.textContent;
  let request;
  function close() {
    request?.abort();
    panel.hidden = true;
    trigger.textContent = label;
    trigger.setAttribute('aria-expanded','false');
    trigger.focus({preventScroll:true});
    trigger.scrollIntoView({block:'nearest'});
  }
  trigger.hidden = false;
  trigger.closest('.feature').addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) close();
  });
  trigger.addEventListener('click', async () => {
    if (!panel.hidden) return close();
    panel.hidden = false;
    trigger.textContent = 'Close preview ×';
    trigger.setAttribute('aria-expanded','true');
    panel.innerHTML = '<p role="status">Opening preview…</p>';
    request = new AbortController();
    const signal = request.signal;
    try {
      const res = await fetch('/projects/'+trigger.dataset.lab+'/steps.json',{signal});
      if (!res.ok) throw Error('Unavailable');
      const steps = await res.json();
      if (signal.aborted) return;
      panel.innerHTML = '<div class="choices"></div><div aria-live="polite"><strong></strong><p></p></div>';
      const choices = panel.firstElementChild;
      steps.forEach(([title,value,detail], i) => {
        const button = document.createElement('button');
        button.textContent = '0'+(i+1)+'  '+title;
        button.setAttribute('aria-pressed','false');
        button.onclick = () => {
          for (const item of choices.children) item.setAttribute('aria-pressed',String(item===button));
          panel.querySelector('strong').textContent = value;
          panel.querySelector('p').textContent = detail;
        };
        choices.append(button);
      });
      const series = {
        'platform-control-room': [1954,3014,1990,2032,1977].map((v,i)=>['Run '+(i+1),v]),
        inferenceops: [['NYC taxi',14.58],['Robot',9.09]]
      }[trigger.dataset.lab];
      if (series) {
        const bars = document.createElement('div');
        bars.className = 'measurements';
        const max = Math.max(...series.map(([,time])=>time));
        for (const [name,time] of series) {
          const line = document.createElement('div');
          const bar = document.createElement('meter');
          bar.max = max;
          bar.value = time;
          bar.setAttribute('aria-label',name+' in milliseconds');
          line.append(name,bar,time+' ms');
          bars.append(line);
        }
        panel.append(bars);
      }
      choices.firstChild.click();
      if (document.activeElement === trigger || document.activeElement === document.body) {
        choices.firstChild.focus({preventScroll:true});
        panel.scrollIntoView({block:'nearest'});
      }
    } catch {
      if (!signal.aborted) panel.innerHTML = '<p role="status">Preview unavailable. The case study includes the full walkthrough.</p>';
    }
  });
});
