(function () {
  'use strict';

  const ICON = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7"/></svg>',
    sealCheck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 4 5.5v5.2c0 5 3.4 9.6 8 11.3 4.6-1.7 8-6.3 8-11.3V5.5L12 2Z"/><path d="m8.4 12.2 2.4 2.4 4.8-5"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    qr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM21 14v3M14 21h3M21 21h1"/></svg>',
    monitor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>'
  };

  const RECEIPT = {
    id: 'VR-2026-1130-0001',
    issuedAt: '2026-11-24 09:30 UTC',
    validUntil: '2027-11-24 09:30 UTC',
    issuerDID: 'did:edu:hk:ust:8f3a9c2e',
    holderDID: 'did:person:0x2b91f47d',
    network: 'EduChain Consortium',
    block: '#1,284,502',
    txHash: '0x7f3a…9d21',
    anchored: '2026-11-24 09:31 UTC',
    disclosed: [
      { label: 'Qualification Level', value: "Bachelor's Degree", sub: '' },
      { label: 'Major', value: 'Computer Science', sub: '' },
      { label: 'Graduation Year', value: '2023', sub: '' },
      { label: 'Accreditation Status', value: 'Accredited', sub: '' }
    ],
    withheld: ['National ID', 'Transcript', 'Full Certificate', 'Date of Birth'],
    timeline: [
      { name: 'Issued', meta: '2026-11-24 09:30 UTC', state: 'Complete' },
      { name: 'Challenge Window · 72 h', meta: 'Closed 2026-11-27', state: 'Closed' },
      { name: 'Appeal Period · 7 d', meta: 'Closed 2026-12-04', state: 'Closed' },
      { name: 'Active', meta: 'Current status', state: 'Active' },
      { name: 'Valid Until', meta: '2027-11-24 09:30 UTC', state: 'Not due', pending: true }
    ],
    rules: [
      { k: 'Correct review', v: 'Reward granted; reputation increased', good: true },
      { k: 'Honest error', v: 'No reward; minor reputation decrease', good: true },
      { k: 'Negligence', v: 'Partial stake slash; fewer assignments', good: false },
      { k: 'False evidence / collusion', v: '50–100% of stake slashed', good: false },
      { k: 'Privacy breach', v: 'Major slashing, suspension and compensation liability', good: false }
    ],
    tokens: [
      { k: 'Exchange', v: '10 HKD = 1 EVC' },
      { k: 'Network fee', v: '5% · 0.05 EVC' },
      { k: 'Verification & audit rewards', v: '0.035 EVC' },
      { k: 'Risk reserve', v: '0.005 EVC' },
      { k: 'Protocol operations', v: '0.010 EVC' }
    ]
  };

  const LEVELS = {
    Standard: {
      desc: 'Signature, issuer identity and current credential status verified.',
      use: 'Normal recruitment',
      scope: 'Basic automated check',
      reviewers: [{ id: 'VRF-0x4c81', role: 'Automated verification', state: 'Confirmed' }],
      evidence: ['0x4f8a…c291 · issuer signature'],
      risk: 'No staked risk pool at this level'
    },
    Enhanced: {
      desc: 'Adds independent expert evidence and manual review.',
      use: 'Overseas or complex credentials',
      scope: 'Expert evidence review',
      reviewers: [{ id: 'AUD-0x7a3f', role: 'Independent expert', state: 'Confirmed' }],
      evidence: ['0x4f8a…c291 · school registry', '0x9b2e…7d40 · expert evidence'],
      risk: 'Basic risk coverage'
    },
    Assured: {
      desc: 'Multiple auditors review independently, backed by staked risk reserves.',
      use: 'High-risk or regulated roles',
      scope: 'Multi-auditor + staked risk pool',
      reviewers: [
        { id: 'AUD-0x7a3f', role: 'Independent expert · staked', state: 'Confirmed' },
        { id: 'AUD-0x91c2', role: 'Independent expert · staked', state: 'Confirmed' }
      ],
      evidence: ['0x4f8a…c291 · school registry', '0x9b2e…7d40 · issuer signature', '0x1d6b…a803 · audit opinion'],
      risk: 'Staked risk pool active · 2 auditors'
    }
  };

  let currentLevel = 'Assured';
  let toastTimer;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function render() {
    const lv = LEVELS[currentLevel];
    const fields = RECEIPT.disclosed.map(function (f) {
      return '<div class="field"><div class="field-label">' + esc(f.label) + '</div>' +
        '<div class="field-value">' + esc(f.value) + (f.sub ? '<small>' + esc(f.sub) + '</small>' : '') + '</div></div>';
    }).join('');

    const withheld = RECEIPT.withheld.map(function (w) {
      return '<span class="chip">' + esc(w) + '</span>';
    }).join('');

    const tabs = Object.keys(LEVELS).map(function (k) {
      return '<button class="tab" data-level="' + k + '" aria-selected="' + (k === currentLevel) + '">' + k + '</button>';
    }).join('');

    const reviewers = lv.reviewers.map(function (r, i) {
      return '<div class="reviewer"><div class="reviewer-avatar">' + String(i + 1).padStart(2, '0') +
        '</div><div class="reviewer-info"><div class="reviewer-name">' + esc(r.id) +
        '</div><div class="reviewer-role">' + esc(r.role) + '</div></div>' +
        '<div class="reviewer-state">' + esc(r.state) + '</div></div>';
    }).join('');

    const evidence = lv.evidence.map(function (h) {
      return '<li>' + esc(h) + '</li>';
    }).join('');

    const rules = RECEIPT.rules.map(function (r) {
      return '<div class="rule-row' + (r.good ? '' : ' negative') + '"><div class="rule-key">' + esc(r.k) +
        '</div><div class="rule-val">' + esc(r.v) + '</div></div>';
    }).join('');

    const tokens = RECEIPT.tokens.map(function (t) {
      return '<div class="data-row"><div class="dt">' + esc(t.k) + '</div><div class="dd">' + esc(t.v) + '</div></div>';
    }).join('');

    const timeline = RECEIPT.timeline.map(function (t) {
      return '<li><span class="timeline-dot' + (t.pending ? ' pending' : '') + '"></span>' +
        '<div class="timeline-body"><div><div class="timeline-name">' + esc(t.name) +
        '</div><div class="timeline-meta">' + esc(t.meta) + '</div></div>' +
        '<div class="timeline-state' + (t.pending ? ' pending' : '') + '">' + esc(t.state) + '</div></div></li>';
    }).join('');

    const steps = ['Verify evidence hash integrity', 'Check on-chain anchor and revocation status', 'Confirm reviewer signatures and stake records']
      .map(function (s, i) {
        return '<li data-step="' + i + '"><span class="step-mark">' + (i + 1) + '</span>' + esc(s) + '</li>';
      }).join('');

    document.getElementById('app').innerHTML =
      '<section class="hero">' +
        '<div class="seal">' + ICON.sealCheck + '</div>' +
        '<p class="eyebrow">VERIFICATION RECEIPT</p>' +
        '<h1>Verification Passed</h1>' +
        '<p class="hero-sub">The employer receives only authorised, disclosed fields. The original document never leaves its owner.</p>' +
        '<div class="receipt-idline"><code>' + esc(RECEIPT.id) + '</code>' +
          '<button class="icon-btn" data-action="copy" aria-label="Copy receipt ID" title="Copy receipt ID">' + ICON.copy + '</button>' +
        '</div>' +
        '<div class="badges"><span class="badge badge-ok">' + ICON.check + ' Verified</span>' +
          '<span class="badge badge-dark">' + esc(currentLevel) + '</span>' +
          '<span class="badge badge-line">Active</span></div>' +
      '</section>' +

      '<div id="verifyPanel" style="display:none">' +
        '<ul class="verify-steps">' + steps + '</ul>' +
        '<div class="verify-result">' + ICON.sealCheck +
          '<div><strong>On-chain records match · Verified</strong><span>Evidence hashes, revocation status and reviewer signatures all match.</span></div></div>' +
      '</div>' +

      '<div class="actions">' +
        '<button class="btn btn-primary" data-action="verify">' + ICON.sealCheck + ' Verify On-chain</button>' +
        '<button class="btn" data-action="qr">' + ICON.qr + ' Verification QR</button>' +
      '</div>' +

      '<section class="section">' +
        '<div class="section-head"><h2 class="section-title">Disclosed Fields</h2>' +
          '<span class="section-note">4 fields</span></div>' +
        '<div class="field-grid">' + fields + '</div>' +
        '<div class="withheld"><span class="withheld-label">Withheld / Redacted</span>' + withheld + '</div>' +
      '</section>' +

      '<section class="section">' +
        '<div class="section-head"><h2 class="section-title">Assurance Level</h2>' +
          '<span class="section-note">' + esc(lv.scope) + '</span></div>' +
        '<div class="tabs" role="tablist">' + tabs + '</div>' +
        '<p class="assurance-desc">' + esc(lv.desc) + '</p>' +
        '<p class="assurance-use">Use case: <strong>' + esc(lv.use) + '</strong></p>' +
        '<p class="subhead">Reviewers</p>' + reviewers +
        '<p class="subhead" style="margin-top:18px">Evidence Hashes</p>' +
        '<ul class="hash-list">' + evidence + '</ul>' +
      '</section>' +

      '<section class="section">' +
        '<div class="section-head"><h2 class="section-title">Staked Accountability</h2>' +
          '<span class="section-note">EVC</span></div>' +
        '<div class="rule-grid">' + rules + '</div>' +
        '<div class="data-rows" style="margin-top:16px">' + tokens + '</div>' +
        '<p class="stake-note">Evidence determines the result. Stake determines the cost of being wrong.</p>' +
      '</section>' +

      '<section class="section">' +
        '<div class="section-head"><h2 class="section-title">Receipt Lifecycle</h2>' +
          '<span class="section-note">Issued → Active</span></div>' +
        '<ul class="timeline">' + timeline + '</ul>' +
      '</section>' +

      '<section class="section">' +
        '<div class="section-head"><h2 class="section-title">Identity & On-chain Anchor</h2></div>' +
        '<div class="data-rows">' +
          '<div class="data-row"><div class="dt">Issuer DID</div><div class="dd">' + esc(RECEIPT.issuerDID) + '</div></div>' +
          '<div class="data-row"><div class="dt">Holder DID</div><div class="dd">' + esc(RECEIPT.holderDID) + '</div></div>' +
          '<div class="data-row"><div class="dt">Network</div><div class="dd">' + esc(RECEIPT.network) + '</div></div>' +
          '<div class="data-row"><div class="dt">Block</div><div class="dd">' + esc(RECEIPT.block) + '</div></div>' +
          '<div class="data-row"><div class="dt">Transaction Hash</div><div class="dd">' + esc(RECEIPT.txHash) + '</div></div>' +
          '<div class="data-row"><div class="dt">Anchored At</div><div class="dd">' + esc(RECEIPT.anchored) + '</div></div>' +
          '<div class="data-row"><div class="dt">Valid Until</div><div class="dd">' + esc(RECEIPT.validUntil) + '</div></div>' +
          '<div class="data-row"><div class="dt">Revocation Status</div><div class="dd ok">Not revoked · Continuously monitored</div></div>' +
        '</div>' +
        '<div class="monitor-note">' + ICON.monitor +
          '<span>Institution revocation status is continuously monitored. If a new dispute arises, the result can be traced, withdrawn or referred to the compensation process.</span></div>' +
      '</section>';
  }

  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  async function verifyOnChain(btn) {
    if (btn.disabled) return;
    const panel = document.getElementById('verifyPanel');
    panel.style.display = 'block';
    panel.scrollIntoView({ behavior: 'smooth', block: 'center' });

    btn.disabled = true;
    btn.classList.add('btn-primary');
    btn.innerHTML = '<span class="boot-spinner"></span> Verifying on-chain records…';

    const steps = panel.querySelectorAll('.verify-steps li');
    for (let i = 0; i < steps.length; i++) {
      steps[i].classList.add('active');
      await wait(620);
      steps[i].classList.remove('active');
      steps[i].classList.add('done');
      steps[i].querySelector('.step-mark').textContent = '✓';
    }
    panel.querySelector('.verify-result').classList.add('show');
    btn.classList.add('is-done');
    btn.innerHTML = ICON.check + ' Records Match';
    toast('Verified · On-chain records match');
  }

  function openQR() {
    const modal = document.getElementById('qrModal');
    const url = (location.origin && location.origin !== 'null' ? location.origin : '') +
      location.pathname + '?receipt=' + encodeURIComponent(RECEIPT.id);
    document.getElementById('qrUrl').textContent = url;
    const box = document.getElementById('qrCode');
    box.innerHTML = '';

    if (typeof QRCode !== 'undefined') {
      try {
        new QRCode(box, {
          text: url,
          width: 184,
          height: 184,
          colorDark: '#111214',
          colorLight: '#ffffff',
          correctLevel: QRCode.CorrectLevel.M
        });
      } catch (e) {
        box.innerHTML = '<div class="qr-fallback">' + esc(url) + '</div>';
      }
    } else {
      box.innerHTML = '<div class="qr-fallback">' + esc(url) + '</div>';
    }

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeQR() {
    const modal = document.getElementById('qrModal');
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  async function copyId() {
    try {
      await navigator.clipboard.writeText(RECEIPT.id);
      toast('Receipt ID copied');
    } catch (e) {
      toast('Receipt ID: ' + RECEIPT.id);
    }
  }

  function init() {
    render();
    const params = new URLSearchParams(location.search);
    if (params.get('receipt')) {
      setTimeout(function () { toast('Shared verification receipt loaded'); }, 400);
    }

    document.getElementById('app').addEventListener('click', function (e) {
      const levelBtn = e.target.closest('[data-level]');
      if (levelBtn) {
        currentLevel = levelBtn.getAttribute('data-level');
        render();
        return;
      }
      const action = e.target.closest('[data-action]');
      if (!action) return;
      const type = action.getAttribute('data-action');
      if (type === 'verify') verifyOnChain(action);
      else if (type === 'qr') openQR();
      else if (type === 'copy') copyId();
    });

    const modal = document.getElementById('qrModal');
    modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) closeQR();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeQR();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
