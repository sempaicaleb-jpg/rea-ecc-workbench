const $ = (sel) => document.querySelector(sel);

/* ---------- Reveal au scroll ---------- */
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

/* ---------- Compteurs hero ---------- */
const counterIO = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const el = e.target, target = Number(el.dataset.count), t0 = performance.now();
    const tick = (t) => {
      const p = Math.min((t - t0) / 1400, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    counterIO.unobserve(el);
  }
}, { threshold: 0.6 });
document.querySelectorAll('[data-count]').forEach((el) => counterIO.observe(el));

/* ---------- Données de démo (rejouant une vraie session du sandbox) ---------- */
const DEMO = {
  rea: {
    cliVersion: '7.1.0',
    skill: 'aligned',
    providers: [
      { id: 'ghidra', available: true, version: '12.2' },
      { id: 'kuna', available: true, version: '1.1000' },
      { id: 'jadx', available: true, version: '1.5.7' },
      { id: 'wabt', available: true, version: '1.0.42' },
      { id: 'ida', available: false },
      { id: 'hopper', available: false },
    ],
  },
  ecc: 'Readiness: ok\nplugin ecc@ecc v2.2.3 (72 agents, 328 skills, 99 commands)\nrules: common, typescript\nstore: sqlite (state.db)',
  mcp: 'rea: connected\ncontext7: connected\nplaywright: connected\nchrome-devtools: connected',
  summaryView: {
    predicate: 'rea.analysis-view',
    view: 'summary',
    parent: 'ev_2cadc098',
    target: 'demo-js/src/app.js',
    records: 1,
    signals: { secret: 10, token: 21, createHmac: 11, endpoints: 8 },
    endpoints: ['GET /api/secret'],
    notes: 'Vue résumé officielle REA projetée depuis l\'Evidence rea.javascript-application-analysis.',
  },
};

function renderReaCard(d) {
  const ok = d.providers?.filter((p) => p.available) || [];
  $('#card-rea p').innerHTML =
    `<b style="color:var(--ok)">${ok.length}</b> providers actifs<br>` +
    d.providers?.map((p) => `${p.available ? '✅' : '❌'} ${p.id}${p.version ? ' ' + p.version : ''}`).join('<br>') +
    `<br>skill: ${d.skill} · CLI ${d.cliVersion}`;
}

function renderEccCard(out) {
  const m = out.match(/Readiness: (\w+)/);
  $('#card-ecc p').innerHTML = m ? `<b style="color:var(--ok)">${m[0]}</b><br><pre>${out.slice(0, 360)}</pre>` : `<pre>${out.slice(0, 360)}</pre>`;
}

function renderMcpCard(out) {
  const lines = (out || '').split('\n').filter((l) => l.includes(':')).slice(0, 6);
  $('#card-mcp p').innerHTML = `<pre>${lines.join('\n') || 'aucun serveur'}</pre>`;
}

renderReaCard(DEMO.rea);
renderEccCard(DEMO.ecc);
renderMcpCard(DEMO.mcp);

/* ---------- Lancer un job (démo, simulation locale) ---------- */
const jobs = [{
  id: 'demo-22fba97c',
  kind: 'rea-js',
  target: 'demo-js',
  status: 'done',
  bundle: { sizeKb: 246, records: 1, signals: { secret: 10, token: 21, createHmac: 11, endpoints: 8 } },
}];

function renderJobs() {
  $('#jobs-list').innerHTML = jobs.map((j) => `
    <div class="job">
      <b>${j.kind}</b> → <code>${j.target.split('/').pop()}</code>
      <span class="badge ${j.status}">${j.status}</span>
      ${j.bundle ? `<small>${j.bundle.sizeKb} Ko · ${j.bundle.records} records · signaux: ${JSON.stringify(j.bundle.signals)}</small>` : ''}
    </div>`).join('');
}

renderJobs();

$('#run').addEventListener('click', () => {
  const kind = $('#kind').value;
  const target = $('#target').value.trim();
  if (!target) return;
  $('#run').disabled = true;
  $('#run').textContent = 'Analyse…';
  $('#last-summary').hidden = false;
  $('#summary-out').textContent = '⏳ analyse en cours…';
  const job = { id: `demo-${String(jobs.length + 1).padStart(4, '0')}`, kind, target, status: 'running' };
  jobs.unshift(job);
  renderJobs();
  setTimeout(() => {
    job.status = 'done';
    job.bundle = { sizeKb: 246, records: 1, signals: { secret: 10, token: 21, createHmac: 11, endpoints: 8 } };
    $('#run').disabled = false;
    $('#run').textContent = 'Lancer';
    $('#summary-out').textContent = JSON.stringify(DEMO.summaryView, null, 2);
    renderJobs();
  }, 2600);
});
