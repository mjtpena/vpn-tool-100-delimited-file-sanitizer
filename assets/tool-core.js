(function () {
  const cfg = window.TOOL_CONFIG;
  if (!cfg) return;

  const titleEl = document.getElementById('tool-title');
  const descEl = document.getElementById('tool-description');
  const appEl = document.getElementById('app');
  if (!titleEl || !descEl || !appEl) return;

  titleEl.textContent = cfg.title || 'Tool';
  descEl.textContent = cfg.description || '';

  const esc = (s) => String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  function copyText(value) {
    if (!value) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
  }

  function number(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function fmt(n, digits) {
    const value = Number(n);
    if (!Number.isFinite(value)) return 'n/a';
    return new Intl.NumberFormat(undefined, {
      maximumFractionDigits: digits == null ? 2 : digits,
      minimumFractionDigits: 0,
    }).format(value);
  }

  function unique(arr) {
    const out = [];
    const seen = new Set();
    for (const item of arr) {
      const k = String(item);
      if (!seen.has(k)) {
        seen.add(k);
        out.push(item);
      }
    }
    return out;
  }

  function renderScorecard() {
    const criteria = Array.isArray(cfg.criteria) ? cfg.criteria : [];
    appEl.innerHTML = `
      <div class="toolbar">
        <button id="score-reset" class="secondary" type="button">Reset scores</button>
      </div>
      <table class="table" id="score-table">
        <thead><tr><th>Criterion</th><th>Weight</th><th>Score (1-5)</th></tr></thead>
        <tbody>
          ${criteria.map((c, i) => `<tr>
            <td>${esc(c.name)}</td>
            <td>${esc(c.weight)}</td>
            <td>
              <input type="range" min="1" max="5" step="1" value="3" data-idx="${i}" class="score-range" />
              <span id="score-val-${i}" class="metric"><strong>3</strong></span>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>
      <div class="result-panel">
        <div class="kpi">
          <div class="kpi-card"><div class="label">Overall</div><div id="kpi-overall" class="value">0%</div></div>
          <div class="kpi-card"><div class="label">Risk band</div><div id="kpi-band" class="value">-</div></div>
          <div class="kpi-card"><div class="label">Weakest criteria</div><div id="kpi-weak" class="value" style="font-size:13px;font-weight:600">-</div></div>
        </div>
        <div class="note">Use this score as a facilitation tool, not as a sole decision mechanism.</div>
      </div>
      <div class="result-panel">
        <label for="score-output">Summary (Markdown)</label>
        <textarea id="score-output" readonly></textarea>
        <div class="toolbar"><button id="score-copy" class="secondary" type="button">Copy summary</button></div>
      </div>
    `;

    const ranges = Array.from(appEl.querySelectorAll('.score-range'));
    const output = document.getElementById('score-output');
    const overallEl = document.getElementById('kpi-overall');
    const bandEl = document.getElementById('kpi-band');
    const weakEl = document.getElementById('kpi-weak');

    function calculate() {
      let totalWeighted = 0;
      let maxWeighted = 0;
      const weak = [];
      ranges.forEach((r, idx) => {
        const score = number(r.value, 3);
        const weight = number(criteria[idx].weight, 1);
        document.getElementById(`score-val-${idx}`).innerHTML = `<strong>${score}</strong>`;
        totalWeighted += score * weight;
        maxWeighted += 5 * weight;
        if (score <= 2) weak.push(criteria[idx].name);
      });

      const pct = maxWeighted ? Math.round((totalWeighted / maxWeighted) * 100) : 0;
      let band = 'High risk';
      let klass = 'bad';
      if (pct >= 82) { band = 'Strong'; klass = 'good'; }
      else if (pct >= 65) { band = 'Moderate'; klass = 'warn'; }

      overallEl.textContent = `${pct}%`;
      overallEl.className = `value ${klass}`;
      bandEl.textContent = band;
      bandEl.className = `value ${klass}`;
      weakEl.textContent = weak.length ? weak.slice(0, 3).join('; ') : 'None flagged';

      const lines = [];
      lines.push(`# ${cfg.title} - Summary`);
      lines.push('');
      lines.push(`- Overall score: **${pct}%**`);
      lines.push(`- Risk band: **${band}**`);
      if (weak.length) lines.push(`- Weakest criteria: ${weak.join(', ')}`);
      lines.push('');
      lines.push('## Detailed scoring');
      criteria.forEach((c, idx) => {
        const score = number(ranges[idx].value, 3);
        lines.push(`- ${c.name}: ${score}/5 (weight ${c.weight})`);
      });
      output.value = lines.join('\n');
    }

    ranges.forEach(r => r.addEventListener('input', calculate));
    document.getElementById('score-reset').addEventListener('click', () => {
      ranges.forEach(r => { r.value = '3'; });
      calculate();
    });
    document.getElementById('score-copy').addEventListener('click', () => copyText(output.value));
    calculate();
  }

  function renderChecklist() {
    appEl.innerHTML = `
      <div class="toolbar">
        <button id="required-only" class="secondary" type="button">Select required</button>
        <button id="clear-all" class="secondary" type="button">Clear all</button>
      </div>
      <div id="checklist-sections"></div>
      <div class="result-panel">
        <div class="metric">Selected: <strong id="check-selected">0</strong></div>
        <div class="metric">Required missing: <strong id="check-missing">0</strong></div>
        <label for="check-output">Checklist snapshot (Markdown)</label>
        <textarea id="check-output" readonly></textarea>
        <div class="toolbar"><button id="check-copy" class="secondary" type="button">Copy checklist</button></div>
      </div>
    `;

    const sectionsEl = document.getElementById('checklist-sections');
    const checkboxes = [];
    (cfg.sections || []).forEach((section, si) => {
      const block = document.createElement('div');
      block.className = 'result-panel';
      const h = document.createElement('h3');
      h.textContent = section.name || `Section ${si + 1}`;
      h.style.margin = '0 0 8px';
      block.appendChild(h);

      (section.items || []).forEach((item, ii) => {
        const id = `chk-${si}-${ii}`;
        const row = document.createElement('label');
        row.style.display = 'flex';
        row.style.alignItems = 'flex-start';
        row.style.gap = '8px';
        row.style.marginBottom = '6px';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.id = id;
        cb.dataset.required = item.required ? '1' : '0';
        cb.dataset.text = item.text || '';
        cb.dataset.section = section.name || '';
        const span = document.createElement('span');
        span.textContent = item.text || '';
        if (item.required) {
          const req = document.createElement('strong');
          req.textContent = ' *';
          req.style.color = 'var(--warn)';
          span.appendChild(req);
        }
        row.appendChild(cb);
        row.appendChild(span);
        block.appendChild(row);
        checkboxes.push(cb);
      });
      sectionsEl.appendChild(block);
    });

    const output = document.getElementById('check-output');
    const selectedEl = document.getElementById('check-selected');
    const missingEl = document.getElementById('check-missing');

    function refresh() {
      let selected = 0;
      let missingRequired = 0;
      const grouped = new Map();

      checkboxes.forEach(cb => {
        const section = cb.dataset.section || 'General';
        if (!grouped.has(section)) grouped.set(section, []);
        grouped.get(section).push({ text: cb.dataset.text || '', checked: cb.checked });
        if (cb.checked) selected += 1;
        if (cb.dataset.required === '1' && !cb.checked) missingRequired += 1;
      });

      selectedEl.textContent = String(selected);
      missingEl.textContent = String(missingRequired);

      const lines = [`# ${cfg.title} - Checklist`, ''];
      grouped.forEach((items, section) => {
        lines.push(`## ${section}`);
        items.forEach(item => lines.push(`- [${item.checked ? 'x' : ' '}] ${item.text}`));
        lines.push('');
      });
      output.value = lines.join('\n').trim();
    }

    checkboxes.forEach(cb => cb.addEventListener('change', refresh));
    document.getElementById('required-only').addEventListener('click', () => {
      checkboxes.forEach(cb => { cb.checked = cb.dataset.required === '1'; });
      refresh();
    });
    document.getElementById('clear-all').addEventListener('click', () => {
      checkboxes.forEach(cb => { cb.checked = false; });
      refresh();
    });
    document.getElementById('check-copy').addEventListener('click', () => copyText(output.value));
    refresh();
  }

  function renderTemplate() {
    appEl.innerHTML = `
      <div id="template-fields" class="row"></div>
      <div class="toolbar" style="margin-top:10px;">
        <button id="template-generate" type="button">Generate draft</button>
        <button id="template-clear" class="secondary" type="button">Clear fields</button>
      </div>
      <div class="result-panel">
        <label for="template-output">Generated draft (Markdown)</label>
        <textarea id="template-output"></textarea>
        <div class="toolbar"><button id="template-copy" class="secondary" type="button">Copy draft</button></div>
      </div>
    `;

    const fieldsWrap = document.getElementById('template-fields');
    const fields = Array.isArray(cfg.fields) ? cfg.fields : [];
    const fieldEls = [];

    fields.forEach((f) => {
      const col = document.createElement('div');
      col.className = (f.type === 'textarea') ? 'col-12' : 'col-6';
      const label = document.createElement('label');
      label.textContent = f.label || f.id;
      const input = document.createElement(f.type === 'textarea' ? 'textarea' : 'input');
      if (f.type !== 'textarea') input.type = 'text';
      input.placeholder = f.placeholder || '';
      input.dataset.field = f.id;
      col.appendChild(label);
      col.appendChild(input);
      fieldsWrap.appendChild(col);
      fieldEls.push(input);
    });

    const output = document.getElementById('template-output');

    function build() {
      const values = {};
      fieldEls.forEach(el => { values[el.dataset.field] = (el.value || '').trim(); });
      let text = String(cfg.template || '');
      text = text.replace(/\{\{\s*([a-zA-Z0-9_\-]+)\s*\}\}/g, (_, key) => values[key] || '_TBD_');
      output.value = text;
    }

    document.getElementById('template-generate').addEventListener('click', build);
    document.getElementById('template-clear').addEventListener('click', () => {
      fieldEls.forEach(el => { el.value = ''; });
      output.value = '';
    });
    document.getElementById('template-copy').addEventListener('click', () => copyText(output.value));
    build();
  }

  function runTextMode(mode, text) {
    const lines = text.split(/\r?\n/);
    const out = { summary: '', output: '' };

    if (mode === 'secret-scan') {
      const patterns = [
        { name: 'AWS access key', re: /\bAKIA[0-9A-Z]{16}\b/g },
        { name: 'Generic bearer token', re: /\b(?:eyJ[a-zA-Z0-9_\-]{20,}|ghp_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9\-]{20,})\b/g },
        { name: 'Private key marker', re: /-----BEGIN (?:RSA|EC|OPENSSH|PRIVATE) KEY-----/g },
      ];
      const findings = [];
      patterns.forEach(p => {
        const matches = text.match(p.re) || [];
        matches.forEach(m => {
          const masked = m.length > 10 ? `${m.slice(0, 4)}...${m.slice(-4)}` : m;
          findings.push(`${p.name}: ${masked}`);
        });
      });
      out.summary = `Findings: ${findings.length}`;
      out.output = findings.length ? unique(findings).join('\n') : 'No high-risk secret patterns detected.';
      return out;
    }

    if (mode === 'pii-scan') {
      const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig) || [];
      const phone = text.match(/\b(?:\+?\d[\d\s().-]{8,}\d)\b/g) || [];
      const ssn = text.match(/\b\d{3}-\d{2}-\d{4}\b/g) || [];
      const ids = text.match(/\b\d{9,}\b/g) || [];
      const linesOut = [
        `Emails (${unique(email).length}): ${unique(email).slice(0, 20).join(', ') || 'none'}`,
        `Phone-like (${unique(phone).length}): ${unique(phone).slice(0, 20).join(', ') || 'none'}`,
        `SSN-like (${unique(ssn).length}): ${unique(ssn).slice(0, 20).join(', ') || 'none'}`,
        `Long numeric IDs (${unique(ids).length}): ${unique(ids).slice(0, 20).join(', ') || 'none'}`,
      ];
      out.summary = `Potential PII markers: ${unique(email).length + unique(phone).length + unique(ssn).length + unique(ids).length}`;
      out.output = linesOut.join('\n\n');
      return out;
    }

    if (mode === 'extract-errors') {
      const hits = lines.filter(l => /\b(error|exception|fatal|panic|traceback|failed|timeout)\b/i.test(l));
      out.summary = `Matched lines: ${hits.length}`;
      out.output = hits.join('\n') || 'No error-like lines found.';
      return out;
    }

    if (mode === 'extract-action-items') {
      const hits = lines.filter(l => /\b(action|todo|next step|owner:|follow up|follow-up)\b/i.test(l));
      out.summary = `Action lines: ${hits.length}`;
      out.output = hits.join('\n') || 'No explicit action-item lines found.';
      return out;
    }

    if (mode === 'extract-urls') {
      const urls = unique((text.match(/https?:\/\/\S+/g) || []).map(s => s.replace(/[),.;]+$/, '').trim()));
      out.summary = `Unique URLs: ${urls.length}`;
      out.output = urls.join('\n') || 'No URLs found.';
      return out;
    }

    if (mode === 'extract-domains') {
      const domains = unique((text.match(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b/ig) || []).map(d => d.toLowerCase()));
      out.summary = `Unique domains: ${domains.length}`;
      out.output = domains.join('\n') || 'No domains found.';
      return out;
    }

    if (mode === 'extract-decisions') {
      const hits = lines.filter(l => /\b(decision|decided|approved|rejected|go\/no-go|go no-go)\b/i.test(l));
      out.summary = `Decision lines: ${hits.length}`;
      out.output = hits.join('\n') || 'No decision statements found.';
      return out;
    }

    if (mode === 'incident-timeline') {
      const events = [];
      lines.forEach(l => {
        const m = l.match(/(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:?\d{2})?)[\s\-|:]+(.+)/);
        if (m) events.push({ ts: new Date(m[1]), rawTs: m[1], msg: m[2].trim() });
      });
      events.sort((a, b) => a.ts - b.ts);
      out.summary = `Timeline events: ${events.length}`;
      out.output = events.map((e, i) => `${i + 1}. ${e.rawTs} - ${e.msg}`).join('\n') || 'No parseable timestamped events found.';
      return out;
    }

    if (mode === 'extract-sql-tables') {
      const regex = /\b(?:from|join|update|into)\s+([a-zA-Z0-9_`".]+)/ig;
      const tables = [];
      let m;
      while ((m = regex.exec(text)) !== null) {
        tables.push(m[1].replace(/["`]/g, ''));
      }
      const uniq = unique(tables);
      out.summary = `Referenced tables: ${uniq.length}`;
      out.output = uniq.join('\n') || 'No table references found.';
      return out;
    }

    if (mode === 'extract-api-endpoints') {
      const endpoints = unique((text.match(/\/api\/[A-Za-z0-9\-._~/%{}:]+/g) || []).map(s => s.split('?')[0]));
      out.summary = `API endpoints: ${endpoints.length}`;
      out.output = endpoints.join('\n') || 'No API-style endpoints found.';
      return out;
    }

    if (mode === 'extract-jira-keys') {
      const keys = unique((text.match(/\b[A-Z][A-Z0-9]{1,9}-\d+\b/g) || []).sort());
      out.summary = `Jira keys: ${keys.length}`;
      out.output = keys.join('\n') || 'No Jira issue keys found.';
      return out;
    }

    if (mode === 'normalize-case-dedupe') {
      const uniq = unique(lines.map(l => l.trim().toLowerCase()).filter(Boolean)).sort((a, b) => a.localeCompare(b));
      out.summary = `Unique normalized lines: ${uniq.length}`;
      out.output = uniq.join('\n');
      return out;
    }

    if (mode === 'redact-identifiers') {
      let cleaned = text;
      cleaned = cleaned.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/ig, '<UUID>');
      cleaned = cleaned.replace(/\b\d{8,}\b/g, '<LONG_ID>');
      cleaned = cleaned.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig, '<EMAIL>');
      out.summary = 'Identifiers redacted';
      out.output = cleaned;
      return out;
    }

    if (mode === 'markdown-summary') {
      const plain = text
        .replace(/^#{1,6}\s*/gm, '')
        .replace(/`{1,3}[^`]*`{1,3}/g, '')
        .replace(/\*\*|__|\*|_/g, '')
        .replace(/\[(.*?)\]\((.*?)\)/g, '$1')
        .replace(/\n{3,}/g, '\n\n');
      const chunks = plain.split(/\n+/).map(s => s.trim()).filter(Boolean).slice(0, 18);
      out.summary = `Summary lines: ${chunks.length}`;
      out.output = chunks.map(x => `- ${x}`).join('\n') || 'No content to summarize.';
      return out;
    }

    if (mode === 'risk-keyword-heatmap') {
      const words = ['risk', 'issue', 'blocker', 'delay', 'outage', 'security', 'compliance', 'incident', 'dependency', 'escalation'];
      const lower = text.toLowerCase();
      const counts = words.map(w => ({ w, c: (lower.match(new RegExp(`\\b${w}\\b`, 'g')) || []).length }));
      counts.sort((a, b) => b.c - a.c);
      out.summary = 'Keyword frequency heatmap';
      out.output = counts.map(x => `${x.w}: ${x.c}`).join('\n');
      return out;
    }

    out.summary = 'No mode matched';
    out.output = text;
    return out;
  }

  function renderTextTool() {
    appEl.innerHTML = `
      <div class="row">
        <div class="col-12">
          <label for="text-input">Input text</label>
          <textarea id="text-input" placeholder="${esc(cfg.placeholder || 'Paste text...')}"></textarea>
        </div>
      </div>
      <div class="toolbar">
        <button id="text-run" type="button">Run analysis</button>
        <button id="text-clear" class="secondary" type="button">Clear</button>
      </div>
      <div class="result-panel">
        <div class="metric">Summary: <strong id="text-summary">-</strong></div>
        <label for="text-output">Result</label>
        <textarea id="text-output"></textarea>
        <div class="toolbar"><button id="text-copy" class="secondary" type="button">Copy result</button></div>
      </div>
    `;

    const input = document.getElementById('text-input');
    const output = document.getElementById('text-output');
    const summary = document.getElementById('text-summary');

    function run() {
      const result = runTextMode(cfg.mode, input.value || '');
      summary.textContent = result.summary || '-';
      output.value = result.output || '';
    }

    document.getElementById('text-run').addEventListener('click', run);
    document.getElementById('text-clear').addEventListener('click', () => { input.value = ''; output.value = ''; summary.textContent = '-'; });
    document.getElementById('text-copy').addEventListener('click', () => copyText(output.value));
  }

  function plannerInputs(mode) {
    const map = {
      'sprint-capacity': [
        ['team_size', 'Team size', 8],
        ['sprint_days', 'Sprint days', 10],
        ['hours_day', 'Hours/day', 6],
        ['meeting_hours', 'Total meeting hours', 80],
        ['support_hours', 'Total support hours', 40],
        ['focus_pct', 'Focus factor (%)', 70],
        ['hours_per_point', 'Hours per story point', 6],
      ],
      'oncall-staffing': [
        ['coverage_hours', 'Coverage hours/week', 168],
        ['shift_hours', 'Shift length (hours)', 8],
        ['parallel_streams', 'Concurrent streams', 2],
        ['max_shifts', 'Max shifts per engineer/week', 4],
      ],
      'budget-burn': [
        ['budget', 'Available budget', 1200000],
        ['monthly_fixed', 'Monthly fixed cost', 80000],
        ['monthly_variable', 'Monthly variable cost', 25000],
        ['growth_pct', 'Monthly growth (%)', 3],
      ],
      'headcount-ramp': [
        ['current', 'Current headcount', 45],
        ['hires_per_month', 'Planned hires/month', 2],
        ['attrition_pct', 'Monthly attrition (%)', 1.2],
        ['months', 'Planning horizon (months)', 12],
      ],
      'throughput-forecast': [
        ['backlog', 'Backlog items', 420],
        ['done_per_week', 'Completed per week', 45],
        ['intake_per_week', 'Incoming per week', 30],
      ],
      'sla-risk': [
        ['tickets_per_day', 'Incoming tickets/day', 180],
        ['agents', 'Active agents', 9],
        ['tickets_per_agent', 'Tickets resolved/agent/day', 18],
        ['sla_target_pct', 'SLA target (%)', 95],
      ],
      'release-train': [
        ['backlog_points', 'Backlog story points', 1300],
        ['velocity', 'Points per team per sprint', 45],
        ['teams', 'Parallel teams', 3],
        ['sprint_weeks', 'Sprint length (weeks)', 2],
      ],
      'cloud-cost-scenario': [
        ['current_monthly', 'Current monthly cloud spend', 240000],
        ['growth_pct', 'Monthly growth (%)', 4],
        ['savings_pct', 'Optimization savings (%)', 12],
        ['months', 'Forecast months', 12],
      ],
      'training-hours': [
        ['people', 'People in scope', 120],
        ['hours_per_person', 'Training hours/person', 6],
        ['hours_per_week_per_person', 'Hours/week per person', 1.5],
      ],
      'support-coverage': [
        ['incoming_per_hour', 'Incoming tickets/hour', 32],
        ['resolve_per_agent_hour', 'Resolved per agent/hour', 3.6],
        ['agents', 'Agents per shift', 8],
        ['coverage_hours', 'Coverage hours/day', 14],
      ],
    };
    return map[mode] || [];
  }

  function computePlanner(mode, v) {
    if (mode === 'sprint-capacity') {
      const gross = v.team_size * v.sprint_days * v.hours_day;
      const net = Math.max(0, gross - v.meeting_hours - v.support_hours);
      const focus = net * (v.focus_pct / 100);
      const points = v.hours_per_point > 0 ? focus / v.hours_per_point : 0;
      return [
        ['Gross hours', gross],
        ['Net available hours', net],
        ['Focus-adjusted hours', focus],
        ['Estimated story points', points],
      ];
    }

    if (mode === 'oncall-staffing') {
      const shiftsNeeded = Math.ceil(v.coverage_hours / v.shift_hours) * v.parallel_streams;
      const engineers = Math.ceil(shiftsNeeded / Math.max(1, v.max_shifts));
      return [
        ['Shifts needed/week', shiftsNeeded],
        ['Minimum engineers required', engineers],
        ['Coverage risk', engineers <= 2 ? 'High' : (engineers <= 4 ? 'Moderate' : 'Lower')],
      ];
    }

    if (mode === 'budget-burn') {
      let balance = v.budget;
      let month = 0;
      let burn = v.monthly_fixed + v.monthly_variable;
      while (balance > 0 && month < 120) {
        balance -= burn;
        burn *= (1 + (v.growth_pct / 100));
        month += 1;
      }
      return [
        ['Initial monthly burn', v.monthly_fixed + v.monthly_variable],
        ['Estimated runway (months)', month],
        ['Ending balance after runway', balance],
      ];
    }

    if (mode === 'headcount-ramp') {
      let headcount = v.current;
      for (let i = 0; i < v.months; i += 1) {
        headcount = headcount + v.hires_per_month - (headcount * (v.attrition_pct / 100));
      }
      const delta = headcount - v.current;
      return [
        ['Projected headcount', headcount],
        ['Net change', delta],
        ['Average monthly net gain', v.months > 0 ? delta / v.months : 0],
      ];
    }

    if (mode === 'throughput-forecast') {
      const net = v.done_per_week - v.intake_per_week;
      const weeks = net > 0 ? (v.backlog / net) : Infinity;
      return [
        ['Net weekly burn-down', net],
        ['Weeks to clear backlog', Number.isFinite(weeks) ? weeks : 'Not clearing'],
        ['Trajectory', net > 0 ? 'Improving' : 'Growing backlog'],
      ];
    }

    if (mode === 'sla-risk') {
      const capacity = v.agents * v.tickets_per_agent;
      const ratio = capacity > 0 ? v.tickets_per_day / capacity : 999;
      const expectedSla = Math.max(0, Math.min(100, 100 - ((ratio - 1) * 50)));
      return [
        ['Daily capacity', capacity],
        ['Demand/capacity ratio', ratio],
        ['Estimated SLA attainment (%)', expectedSla],
        ['Gap to target (%)', v.sla_target_pct - expectedSla],
      ];
    }

    if (mode === 'release-train') {
      const pointsPerSprint = v.velocity * v.teams;
      const sprints = pointsPerSprint > 0 ? Math.ceil(v.backlog_points / pointsPerSprint) : 0;
      const weeks = sprints * v.sprint_weeks;
      return [
        ['Points per sprint (all teams)', pointsPerSprint],
        ['Sprints needed', sprints],
        ['Estimated calendar weeks', weeks],
      ];
    }

    if (mode === 'cloud-cost-scenario') {
      let cost = v.current_monthly;
      let total = 0;
      for (let m = 0; m < v.months; m += 1) {
        cost = cost * (1 + v.growth_pct / 100);
        cost = cost * (1 - v.savings_pct / 100);
        total += cost;
      }
      return [
        ['Projected monthly spend (end)', cost],
        ['Forecast cumulative spend', total],
        ['Average monthly spend', v.months > 0 ? total / v.months : 0],
      ];
    }

    if (mode === 'training-hours') {
      const totalHours = v.people * v.hours_per_person;
      const weeklyCapacity = v.people * v.hours_per_week_per_person;
      const weeks = weeklyCapacity > 0 ? totalHours / weeklyCapacity : 0;
      return [
        ['Total training hours', totalHours],
        ['Weekly capacity', weeklyCapacity],
        ['Estimated completion weeks', weeks],
      ];
    }

    if (mode === 'support-coverage') {
      const capacityPerHour = v.resolve_per_agent_hour * v.agents;
      const gapPerHour = v.incoming_per_hour - capacityPerHour;
      const dailyGap = gapPerHour * v.coverage_hours;
      return [
        ['Resolution capacity per hour', capacityPerHour],
        ['Hourly demand gap', gapPerHour],
        ['Daily backlog delta', dailyGap],
      ];
    }

    return [['Result', 'Mode not implemented']];
  }

  function renderPlanner() {
    const inputs = plannerInputs(cfg.mode);
    appEl.innerHTML = `
      <div id="planner-fields" class="row"></div>
      <div class="toolbar">
        <button id="planner-run" type="button">Recalculate</button>
      </div>
      <div class="result-panel">
        <div class="kpi" id="planner-kpi"></div>
        <label for="planner-output">Planning summary</label>
        <textarea id="planner-output" readonly></textarea>
        <div class="toolbar"><button id="planner-copy" class="secondary" type="button">Copy summary</button></div>
      </div>
    `;

    const fieldsEl = document.getElementById('planner-fields');
    const values = {};

    inputs.forEach(([id, label, dflt]) => {
      const col = document.createElement('div');
      col.className = 'col-4';
      col.innerHTML = `<label>${esc(label)}</label><input type="number" step="any" value="${esc(dflt)}" data-id="${esc(id)}" />`;
      fieldsEl.appendChild(col);
      values[id] = dflt;
      col.querySelector('input').addEventListener('input', (e) => {
        values[id] = number(e.target.value, dflt);
      });
    });

    const kpiEl = document.getElementById('planner-kpi');
    const output = document.getElementById('planner-output');

    function run() {
      const entries = computePlanner(cfg.mode, values);
      kpiEl.innerHTML = entries.slice(0, 3).map(([k, v]) => {
        let cls = 'value';
        const n = Number(v);
        if (Number.isFinite(n)) {
          if (n < 0) cls += ' bad';
          else cls += ' good';
        }
        return `<div class="kpi-card"><div class="label">${esc(k)}</div><div class="${cls}">${esc(Number.isFinite(n) ? fmt(n, 2) : String(v))}</div></div>`;
      }).join('');

      const lines = [`# ${cfg.title}`, ''];
      entries.forEach(([k, v]) => {
        const n = Number(v);
        lines.push(`- ${k}: ${Number.isFinite(n) ? fmt(n, 3) : v}`);
      });
      output.value = lines.join('\n');
    }

    document.getElementById('planner-run').addEventListener('click', run);
    document.getElementById('planner-copy').addEventListener('click', () => copyText(output.value));
    run();
  }

  function parseDelimited(text, delimiter) {
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      const next = text[i + 1];

      if (ch === '"') {
        if (inQuotes && next === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        row.push(cell);
        cell = '';
      } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
        if (ch === '\r' && next === '\n') i += 1;
        row.push(cell);
        if (row.some(x => x !== '')) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }

    row.push(cell);
    if (row.some(x => x !== '')) rows.push(row);
    return rows;
  }

  function toDelimited(rows, delimiter) {
    return rows.map(row => row.map(cell => {
      const value = String(cell == null ? '' : cell);
      if (value.includes('"') || value.includes('\n') || value.includes('\r') || value.includes(delimiter)) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    }).join(delimiter)).join('\n');
  }

  function detectDelimiter(text) {
    const first = (text.split(/\r?\n/).find(Boolean) || '');
    const options = [',', ';', '\t', '|'];
    let best = ',';
    let max = -1;
    options.forEach(d => {
      const count = first.split(d).length;
      if (count > max) {
        max = count;
        best = d;
      }
    });
    return best;
  }

  function collectPaths(obj, prefix, out) {
    if (Array.isArray(obj)) {
      if (!obj.length) out.push(prefix + '[]');
      obj.forEach((v, i) => collectPaths(v, `${prefix}[${i}]`, out));
      return;
    }
    if (obj && typeof obj === 'object') {
      const keys = Object.keys(obj);
      if (!keys.length) out.push(prefix || '$');
      keys.forEach(k => collectPaths(obj[k], prefix ? `${prefix}.${k}` : k, out));
      return;
    }
    out.push(prefix || '$');
  }

  function runDataMode(mode, text) {
    if (mode === 'json-format') {
      const parsed = JSON.parse(text);
      const pretty = JSON.stringify(parsed, null, 2);
      const topKeys = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? Object.keys(parsed).length : 0;
      return { summary: `Valid JSON. Top-level keys: ${topKeys}`, output: pretty };
    }

    if (mode === 'json-paths') {
      const parsed = JSON.parse(text);
      const paths = [];
      collectPaths(parsed, '', paths);
      const uniq = unique(paths).sort((a, b) => a.localeCompare(b));
      return { summary: `Extracted paths: ${uniq.length}`, output: uniq.join('\n') };
    }

    const delimiter = detectDelimiter(text || '');
    const rows = parseDelimited(text || '', delimiter);
    if (!rows.length) return { summary: 'No rows parsed', output: '' };
    const header = rows[0];
    const body = rows.slice(1);

    if (mode === 'csv-profile') {
      const lines = [];
      lines.push(`Rows: ${body.length}`);
      lines.push(`Columns: ${header.length}`);
      lines.push('');
      lines.push('Column completeness:');
      header.forEach((h, i) => {
        let empty = 0;
        const samples = [];
        body.forEach(r => {
          const v = (r[i] || '').trim();
          if (!v) empty += 1;
          if (v && samples.length < 3 && !samples.includes(v)) samples.push(v);
        });
        lines.push(`- ${h || `column_${i+1}`}: empty ${empty}/${body.length}, samples: ${samples.join(' | ') || 'n/a'}`);
      });
      return { summary: `Profiled ${body.length} rows`, output: lines.join('\n') };
    }

    if (mode === 'csv-to-markdown') {
      const preview = [header, ...body.slice(0, 25)];
      const safe = preview.map(r => header.map((_, i) => (r[i] || '').replace(/\|/g, '\\|')));
      const md = [];
      md.push(`| ${safe[0].join(' | ')} |`);
      md.push(`| ${safe[0].map(() => '---').join(' | ')} |`);
      safe.slice(1).forEach(r => md.push(`| ${r.join(' | ')} |`));
      return { summary: `Generated markdown table from ${Math.min(body.length, 25)} data rows`, output: md.join('\n') };
    }

    if (mode === 'delimited-sanitize') {
      const normalized = rows.map(r => r.map(v => String(v || '').trim()));
      return { summary: `Sanitized ${rows.length} rows (detected delimiter: ${delimiter === '\t' ? 'TAB' : delimiter})`, output: toDelimited(normalized, ',') };
    }

    return { summary: 'Unsupported data mode', output: '' };
  }

  function renderDataTool() {
    appEl.innerHTML = `
      <div class="row">
        <div class="col-12">
          <label for="data-input">Input data</label>
          <textarea id="data-input" placeholder="${esc(cfg.placeholder || '')}"></textarea>
        </div>
      </div>
      <div class="toolbar">
        <button id="data-run" type="button">Run tool</button>
        <button id="data-clear" class="secondary" type="button">Clear</button>
      </div>
      <div class="result-panel">
        <div class="metric">Summary: <strong id="data-summary">-</strong></div>
        <label for="data-output">Output</label>
        <textarea id="data-output"></textarea>
        <div class="toolbar"><button id="data-copy" class="secondary" type="button">Copy output</button></div>
      </div>
    `;

    const input = document.getElementById('data-input');
    const output = document.getElementById('data-output');
    const summary = document.getElementById('data-summary');

    function run() {
      try {
        const result = runDataMode(cfg.mode, input.value || '');
        summary.textContent = result.summary || '-';
        output.value = result.output || '';
      } catch (err) {
        summary.textContent = `Error: ${err.message}`;
        output.value = '';
      }
    }

    document.getElementById('data-run').addEventListener('click', run);
    document.getElementById('data-clear').addEventListener('click', () => { input.value = ''; output.value = ''; summary.textContent = '-'; });
    document.getElementById('data-copy').addEventListener('click', () => copyText(output.value));
  }

  if (cfg.type === 'scorecard') renderScorecard();
  else if (cfg.type === 'checklist') renderChecklist();
  else if (cfg.type === 'template') renderTemplate();
  else if (cfg.type === 'text_tool') renderTextTool();
  else if (cfg.type === 'planner') renderPlanner();
  else if (cfg.type === 'data_tool') renderDataTool();
  else appEl.textContent = 'Unknown tool type configuration.';
})();
