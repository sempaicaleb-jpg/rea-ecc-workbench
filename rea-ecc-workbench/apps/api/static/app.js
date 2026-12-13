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

/* ---------- API ---------- */
async function api(path, opts) { return (await fetch(path, opts)).json(); }

/* ---------- Mode démo (déploiement sans toolchain locale) ---------- */
let DEMO = false;

function renderReaCard(d) {
  const ok = d.providers?.filter((p) => p.available) || [];
  $('#card-rea p').innerHTML =
    `<b style="color:var(--ok)">${ok.length}</b> providers actifs<br>` +
    d.providers?.map((p) => `${p.available ? '✅' : '❌'} ${p.id}${p.version ? ' ' + p.version : ''}`).join('<br>') +
    `<br>skill: ${d.skill} · CLI ${d.cliVersion}`;
}

function renderEccCard(d) {
  const m = d.output?.match(/Readiness: (\w+)/);
  $('#card-ecc p').innerHTML = m ? `<b style="color:var(--ok)">${m[0]}</b><br><pre>${d.output.slice(0, 360)}</pre>` : `<pre>${(d.output || 'erreur').slice(0, 360)}</pre>`;
}

function renderMcpCard(d) {
  const lines = (d.output || '').split('\n').filter((l) => l.includes(':')).slice(0, 6);
  $('#card-mcp p').innerHTML = `<pre>${lines.join('\n') || 'aucun serveur'}</pre>`;
}

async function loadCards() {
  api('/api/rea/doctor').then((d) => renderReaCard(d)).catch(() => { $('#card-rea p').textContent = 'REA injoignable'; });
  api('/api/ecc/status').then((d) => renderEccCard(d)).catch(() => { $('#card-ecc p').textContent = 'ECC injoignable'; });
  api('/api/mcp/list').then((d) => renderMcpCard(d)).catch(() => { $('#card-mcp p').textContent = 'Claude Code injoignable'; });
}

async function initCards() {
  try {
    const d = await api('/api/demo');
    if (!d || !d.demo) return loadCards();
    DEMO = true;
    document.getElementById('demo-banner').hidden = false;
    renderReaCard(d.rea); renderEccCard(d.ecc); renderMcpCard(d.mcp);
  } catch { loadCards(); }
}

/* ---------- Lancer un job ---------- */
$('#run').addEventListener('click', async () => {
  const kind = $('#kind').value;
  const target = $('#target').value.trim();
  if (!target) return;
  $('#run').disabled = true;
  $('#run').textContent = 'Analyse…';
  const r = await api(DEMO ? '/api/demo/jobs' : '/api/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind, target }),
  });
  $('#run').disabled = false;
  $('#run').textContent = 'Lancer';
  if (r.error) return alert(r.error);
  $('#last-summary').hidden = false;
  $('#summary-out').textContent = '⏳ analyse en cours…';
  pollJob(r.id, kind === 'ecc-consult');
  refreshJobs();
});

async function pollJob(id, showOutput) {
  const timer = setInterval(async () => {
    const job = await api(`${DEMO ? '/api/demo/jobs' : '/api/jobs'}/${id}`);
    if (job.status === 'running') return;
    clearInterval(timer);
    if (showOutput) {
      $('#summary-out').textContent = job.output || job.error || '(vide)';
    } else if (job.summary?.view && !job.summary.view.error) {
      $('#summary-out').textContent = JSON.stringify(job.summary.view, null, 2).slice(0, 9000);
    } else {
      $('#summary-out').textContent = JSON.stringify({ status: job.status, bundle: job.bundle, error: job.error, summary: job.summary }, null, 2).slice(0, 9000);
    }
    refreshJobs();
  }, 2000);
}

async function refreshJobs() {
  const d = await api(DEMO ? '/api/demo/jobs' : '/api/jobs');
  if (!d.jobs.length) return;
  $('#jobs-list').innerHTML = d.jobs.map((j) => `
    <div class="job">
      <b>${j.kind}</b> → <code>${j.target.split('/').pop()}</code>
      <span class="badge ${j.status}">${j.status}</span>
      ${j.bundle ? `<small>${j.bundle.sizeKb} Ko · ${j.bundle.records} records · signaux: ${JSON.stringify(j.bundle.signals)}</small>` : ''}
      ${j.error ? `<small class="err">${j.error.slice(0, 220)}</small>` : ''}
    </div>`).join('');
}

initCards();
refreshJobs();
