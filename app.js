const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const appLoader = $('#app-loader');
const loaderLogo = $('.loader-logo', appLoader);
const loaderStartedAt = performance.now();

loaderLogo?.addEventListener('error', () => {
  const fallback = loaderLogo.dataset.fallback;
  if (fallback && loaderLogo.src !== new URL(fallback, location.href).href) loaderLogo.src = fallback;
});

function dismissLoader() {
  if (!appLoader || appLoader.classList.contains('leaving')) return;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const minimumDisplay = reducedMotion ? 350 : 3400;
  const wait = Math.max(0, minimumDisplay - (performance.now() - loaderStartedAt));
  setTimeout(() => {
    appLoader.classList.add('leaving');
    document.body.classList.remove('app-loading');
    appLoader.addEventListener('transitionend', () => appLoader.remove(), { once: true });
    setTimeout(() => appLoader.remove(), 900);
  }, wait);
}

if (document.readyState === 'complete') dismissLoader();
else window.addEventListener('load', dismissLoader, { once: true });
setTimeout(dismissLoader, 7000);

function updateClock() {
  $('#clock').textContent = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    timeZone: 'Asia/Bangkok'
  }).format(new Date()).replaceAll('.', ':');
}
updateClock();
setInterval(updateClock, 1000);

let edgeLatency = 38;
let packetLoss = .02;
function updateConnectionTelemetry() {
  const drift = Math.round((Math.random() - .48) * 7);
  const occasionalJitter = Math.random() < .06 ? Math.round(Math.random() * 8) : 0;
  edgeLatency = Math.max(27, Math.min(68, edgeLatency + drift + occasionalJitter));
  packetLoss = Math.max(.01, Math.min(.12, packetLoss + (Math.random() - .55) * .018));
  const remoteLatency = Math.max(25, edgeLatency + Math.round((Math.random() - .5) * 4));
  const warning = edgeLatency >= 56;
  const edgeNode = $('#edge-latency');
  const remoteNode = $('#remote-latency');
  if (edgeNode) {
    edgeNode.textContent = `Online · ${edgeLatency} ms`;
    edgeNode.classList.toggle('network-warn', warning);
  }
  if (remoteNode) {
    remoteNode.textContent = `${remoteLatency} ms`;
    remoteNode.classList.toggle('network-warn', warning);
  }
  const packetNode = $('#packet-loss');
  if (packetNode) packetNode.textContent = `${packetLoss.toFixed(2)}%`;
}
setInterval(updateConnectionTelemetry, 1350);

function showToast(title, note = '') {
  const toast = $('#toast');
  $('strong', toast).textContent = title;
  $('small', toast).textContent = note;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 3000);
}

function sparkline(container, color, values) {
  if (!container) return;
  const width = 210, height = 24;
  const min = Math.min(...values), max = Math.max(...values);
  const points = values.map((value, index) => {
    const x = index * width / (values.length - 1);
    const y = height - ((value - min) / Math.max(max - min, 1)) * (height - 3) - 1;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  container.innerHTML = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none"><polyline points="${points}" fill="none" stroke="${color}" stroke-width="1.4" vector-effect="non-scaling-stroke"/><line x1="0" y1="23" x2="210" y2="23" stroke="#20322f"/></svg>`;
}
sparkline($('#water-spark'), '#22d5b9', [13,15,14,18,17,22,20,25,24,29,31,33]);
sparkline($('#capture-spark'), '#a58cff', [9,11,10,13,12,15,14,18,16,19,20,22]);
sparkline($('#power-spark'), '#ffbd58', [11,12,10,14,16,15,14,16,17,15,18,17]);

let water = 347.8, capture = 5.63, power = 12.4, soc = 76.4;
setInterval(() => {
  water += Math.random() * .025;
  capture += Math.random() * .0015;
  power += (Math.random() - .5) * .08;
  soc += (Math.random() - .42) * .008;
  $('#water-value').textContent = water.toFixed(1);
  $('#capture-value').textContent = capture.toFixed(2);
  $('#power-value').textContent = `${power >= 0 ? '+' : ''}${power.toFixed(1)}`;
  $('#soc-value').textContent = soc.toFixed(1);
  $('#freshness').textContent = (Math.random() * .7 + .1).toFixed(1);
}, 1800);

const subsystemDetails = {
  capture: { metrics: [['Belt speed','42.8 Hz'],['Motor current','3.2 A'],['Field voltage','18.4 kV'],['Capture rate','86%']], note: 'The electrostatic field concentrates microplastic particles on the inlet conveyor.' },
  inlet: { metrics: [['Suction pressure','2.4 bar'],['Flow rate','21.4 L/min'],['Pump load','64%'],['Data quality','GOOD']], note: 'Hydraulic suction transfers the concentrated mixture into the evaporative chamber.' },
  separator: { metrics: [['Temperature','96.2 °C'],['Pressure','1.3 bar'],['Heating load','14.9 kW'],['Efficiency','78.6%']], note: 'Water evaporates while non-volatile microplastic remains as solid residue.' },
  compactor: { metrics: [['Torque','82%'],['Motor current','11.6 A'],['Feed rate','68%'],['Service due','12 days']], note: 'Elevated torque can indicate uneven residue distribution or a restriction at the compactor inlet.' },
  hopper: { metrics: [['Level','61%'],['Mass estimate','18.2 kg'],['Outlet gate','CLOSED'],['Capacity','GOOD']], note: 'The cake hopper stores compacted residue for controlled removal and reuse.' },
  turbine: { metrics: [['Rotor speed','3,420 RPM'],['Generation','18.7 kW'],['Steam inlet','1.2 bar'],['Bearing state','GOOD']], note: 'Recovered steam drives the generator before continuing to the condenser.' },
  bess: { metrics: [['State of charge','76.4%'],['Charge power','12.4 kW'],['Cell temperature','31.8 °C'],['Health','96%']], note: 'The battery system stores recovered electrical energy and stabilizes unit operation.' },
  condenser: { metrics: [['Coolant flow','18.2 L/min'],['Outlet temperature','28.4 °C'],['Pressure','0.9 bar'],['Efficiency','84%']], note: 'Exhaust steam is cooled and returned to liquid water before discharge.' },
  discharge: { metrics: [['Flow rate','19.7 L/min'],['Turbidity','0.8 NTU'],['Valve state','OPEN'],['Quality check','PASS']], note: 'Processed water is released only while all quality and safety permissives remain valid.' }
};

$$('[data-subsystem]').forEach(button => button.addEventListener('click', () => {
  const profile = subsystemDetails[button.dataset.opPart] || {
    metrics: [['Operating state','RUNNING'],['Data quality','GOOD'],['Runtime','124.6 h'],['Maintenance','34 days']],
    note: 'Live subsystem values are available for monitoring and operator review.'
  };
  const alertLevel = button.classList.contains('critical') ? 'CRITICAL' : button.classList.contains('warning') ? 'WARNING' : 'HEALTHY';
  $('#dialog-title').textContent = button.dataset.subsystem;
  $('#detail-status').textContent = `ONLINE · ${alertLevel}`;
  $('#detail-status').className = alertLevel.toLowerCase();
  profile.metrics.forEach(([label, value], index) => {
    $(`#detail-label-${index + 1}`).textContent = label;
    $(`#detail-value-${index + 1}`).textContent = value;
  });
  $('#detail-note').textContent = profile.note;
  $('#detail-dialog').showModal();
}));

$('#stop-button')?.addEventListener('click', () => $('#stop-dialog').showModal());
$('#confirm-stop')?.addEventListener('click', event => {
  const reason = $('#stop-reason').value.trim();
  if (!reason) { event.preventDefault(); $('#stop-reason').focus(); return; }
  $('#system-state').textContent = 'STOPPING';
  $('.running').classList.add('stopping');
  $('#stop-button').disabled = true;
  $('#stop-button').innerHTML = '<span>■</span> Stopping';
  showToast('Controlled stop requested', 'Awaiting PLC acknowledgement');
});

function acknowledge(button) {
  const alarm = button.closest('.alarm');
  button.textContent = 'Acknowledged';
  button.disabled = true;
  alarm.style.opacity = '.5';
  const list = button.closest('.operations-alarm-list');
  if (list) updateOperationsAlarmCount();
  const overviewPanel = button.closest('.alarm-panel');
  if (overviewPanel) {
    const count = $$('.ack:not(:disabled)', overviewPanel).length;
    $('h2 span', overviewPanel).textContent = count;
  }
  showToast('Alarm acknowledged', 'Saved to audit trail');
}

function bindAlarmButtons(scope = document) {
  $$('.ack', scope).forEach(button => {
    if (button.dataset.bound) return;
    button.dataset.bound = 'true';
    button.addEventListener('click', () => acknowledge(button));
  });
}
bindAlarmButtons();

const pages = ['overview','operations','trends','ai','automation','predictive','remote','mission','maintenance','reports'];
const intelligencePages = ['ai','automation','predictive'];
const pageTitles = {
  overview: 'Command center', operations: 'Process & alarms', trends: 'Analytics',
  ai: 'Intelligence', automation: 'Intelligence', predictive: 'Intelligence',
  remote: 'Remote control', mission: 'Mission & navigation', maintenance: 'Maintenance', reports: 'Reports'
};
const pageSections = {
  overview: 'CONTROL ROOM', operations: 'OPERATIONS', trends: 'ANALYTICS', ai: 'INTELLIGENCE',
  automation: 'INTELLIGENCE', predictive: 'INTELLIGENCE', remote: 'REMOTE OPERATIONS',
  mission: 'REMOTE OPERATIONS', maintenance: 'ASSET MANAGEMENT', reports: 'ASSET MANAGEMENT'
};

const fullscreenToggle = $('#fullscreen-toggle');
fullscreenToggle?.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    showToast('Fullscreen unavailable', 'Your browser blocked the request');
  }
});
document.addEventListener('fullscreenchange', () => {
  if (!fullscreenToggle) return;
  const active = Boolean(document.fullscreenElement);
  fullscreenToggle.classList.toggle('active', active);
  fullscreenToggle.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Enter fullscreen');
  fullscreenToggle.title = active ? 'Exit full screen' : 'Open full screen';
  $('b', fullscreenToggle).textContent = active ? 'Exit full screen' : 'Full screen';
});

function navigateTo(page, updateHash = true) {
  const target = pages.includes(page) ? page : 'overview';
  $$('.page-view').forEach(view => { view.hidden = view.dataset.view !== target; });
  $$('.nav-item').forEach(link => link.classList.toggle('active', link.dataset.page === target || (link.dataset.page === 'ai' && intelligencePages.includes(target))));
  $$('[data-intel-page]').forEach(button => button.classList.toggle('active', button.dataset.intelPage === target));
  $('.topbar h1').textContent = pageTitles[target];
  $('.topbar .eyebrow').textContent = `${pageSections[target]} / MC-01`;
  if (updateHash) history.replaceState(null, '', `#${target}`);
  if (target === 'remote') initDigitalTwin();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

$$('.nav-item').forEach(item => item.addEventListener('click', event => {
  event.preventDefault();
  navigateTo(item.dataset.page);
}));
$$('[data-intel-page]').forEach(button => button.addEventListener('click', () => navigateTo(button.dataset.intelPage)));

const incidents = {
  normal: { title: 'All systems normal', note: 'No active process warning', severity: 'NORMAL', parts: [], downstream: [], paths: [], level: 'normal', alarms: [] },
  compactor: { title: 'Compactor torque high', note: 'SC-401 · Torque 82% for 24 seconds', severity: 'WARNING', parts: ['compactor'], downstream: ['hopper'], paths: ['residue'], level: 'warning', alarms: [
    ['HIGH','Compactor torque elevated','SC-401 · 82% for 24 s']
  ] },
  condenser: { title: 'Condenser flow low', note: 'CD-601 · Coolant below 20 L/min', severity: 'WARNING', parts: ['condenser'], downstream: ['discharge'], paths: ['steam'], level: 'warning', alarms: [
    ['WARNING','Condenser coolant flow low','CD-601 · 18.2 L/min']
  ] },
  turbine: { title: 'Turbine speed unstable', note: 'TG-501 · Rotor variation ±180 RPM', severity: 'WARNING', parts: ['turbine'], downstream: ['bess','condenser','discharge'], paths: ['steam'], level: 'warning', alarms: [
    ['WARNING','Turbine speed unstable','TG-501 · Variation ±180 RPM']
  ] },
  bess: { title: 'BESS temperature high', note: 'BS-801 · Cell temperature 47.6 °C', severity: 'WARNING', parts: ['bess'], downstream: [], paths: ['steam'], level: 'warning', alarms: [
    ['WARNING','Battery cell temperature high','BS-801 · 47.6 °C']
  ] },
  hopper: { title: 'Cake hopper nearly full', note: 'CH-402 · Level reached 91%', severity: 'WARNING', parts: ['hopper'], downstream: [], paths: ['residue'], level: 'warning', alarms: [
    ['WARNING','Cake hopper capacity high','CH-402 · Level 91%']
  ] },
  inlet: { title: 'Inlet pressure low', note: 'IP-201 · Pressure 1.1 bar', severity: 'WARNING', parts: ['inlet'], downstream: ['separator','compactor','hopper','turbine','bess','condenser','discharge'], paths: ['residue','steam'], level: 'warning', alarms: [
    ['WARNING','Inlet pressure below target','IP-201 · 1.1 bar']
  ] },
  comms: { title: 'PLC communication lost', note: 'Last valid packet 8 seconds ago', severity: 'CRITICAL', parts: ['all'], downstream: [], paths: ['residue','steam'], level: 'critical', alarms: [
    ['CRITICAL','PLC communication lost','EDGE-01 · Fail-safe active']
  ] }
};

function renderIncident(name) {
  const incident = incidents[name] || incidents.normal;
  const status = $('#operations-status');
  status.className = `operations-status ${incident.level}`;
  $('#incident-title').textContent = incident.title;
  $('#incident-note').textContent = incident.note;
  $('#incident-severity').textContent = incident.severity;
  $$('[data-op-part]').forEach(node => {
    node.classList.remove('warning','critical','impacted');
    const state = $('em', node);
    if (state) {
      state.dataset.defaultState ||= state.textContent;
      state.textContent = state.dataset.defaultState;
    }
  });
  $$('[data-flow-path]').forEach(path => path.classList.remove('flow-warning','flow-critical'));
  $$('.op-link,.electric-link').forEach(link => link.classList.toggle('blocked', incident.level === 'critical'));
  if (incident.parts.includes('all')) {
    $$('[data-op-part]').forEach(node => {
      node.classList.add('critical');
      const state = $('em', node);
      if (state) state.textContent = 'OFFLINE';
    });
    $$('[data-flow-path]').forEach(path => path.classList.add('flow-critical'));
  } else {
    incident.parts.forEach(part => {
      const affected = $(`[data-op-part="${part}"]`);
      affected?.classList.add(incident.level);
      const state = affected && $('em', affected);
      if (state) state.textContent = incident.severity;
    });
    incident.downstream.forEach(part => {
      const downstream = $(`[data-op-part="${part}"]`);
      downstream?.classList.add('impacted');
      const state = downstream && $('em', downstream);
      if (state) state.textContent = 'IMPACTED';
    });
    incident.paths.forEach(path => $(`[data-flow-path="${path}"]`)?.classList.add('flow-warning'));
  }

  const list = $('#operations-alarm-list');
  list.innerHTML = incident.alarms.map(([severity,title,note], index) => `
    <div class="alarm ${severity === 'WARNING' ? 'warning' : ''}">
      <span class="alarm-icon">${severity === 'CRITICAL' ? '■' : severity === 'HIGH' ? '!' : '△'}</span>
      <div><p><b>${severity}</b><time>${index ? '19:37:08' : '19:41:22'}</time></p><strong>${title}</strong><small>${note}</small></div>
      <button class="ack">Acknowledge</button>
    </div>`).join('');
  $('#empty-alarms').hidden = incident.alarms.length > 0;
  list.hidden = incident.alarms.length === 0;
  bindAlarmButtons(list);
  updateOperationsAlarmCount();
}

function updateOperationsAlarmCount() {
  const active = $$('.operations-alarm-list .ack:not(:disabled)').length;
  $('#operations-alarm-count').textContent = active;
  $$('.nav-item[data-page="operations"] .nav-count').forEach(badge => {
    badge.textContent = active;
    badge.hidden = active === 0;
  });
}
$('#incident-scenario')?.addEventListener('change', event => renderIncident(event.target.value));
$('#ack-all')?.addEventListener('click', () => $$('.operations-alarm-list .ack:not(:disabled)').forEach(acknowledge));
renderIncident($('#incident-scenario')?.value || 'compactor');

$$('.suggested-prompts button').forEach(button => button.addEventListener('click', () => {
  $('#copilot-query').value = button.textContent;
  $('#copilot-query').focus();
}));
$('#copilot-form')?.addEventListener('submit', event => {
  event.preventDefault();
  const query = $('#copilot-query').value.trim();
  if (!query) return;
  const message = document.createElement('div');
  message.className = 'copilot-message user';
  message.innerHTML = `<span>RS</span><div><strong>Operator query</strong><p></p><small>OPERATOR REQUEST</small></div>`;
  $('p', message).textContent = query;
  $('#copilot-thread').append(message);
  $('#copilot-query').value = '';
  showToast('AI analysis queued', 'Telemetry snapshot attached');
});
$('.automation-toggle')?.addEventListener('click', event => {
  event.currentTarget.classList.toggle('on');
  showToast(event.currentTarget.classList.contains('on') ? 'Automation enabled' : 'Automation paused', 'Approval guard remains active');
});
$('.automation-test')?.addEventListener('click', () => showToast('Rule test passed', 'All permissives satisfied'));
$('#new-rule')?.addEventListener('click', () => showToast('Rule builder opened', 'Draft rule created'));
$('.schedule-service')?.addEventListener('click', () => showToast('Inspection scheduled', 'Screw compactor · 12 Sep'));
$('#new-work-order')?.addEventListener('click', () => showToast('Work order created', 'Draft ready for assignment'));
$('.asset-table')?.addEventListener('click', event => { if (event.target.matches('button')) showToast('Maintenance task opened', event.target.textContent); });
$('#generate-report')?.addEventListener('click', () => showToast('Report generated', 'Daily operations · PDF'));
$$('[data-report],.download-report').forEach(button => button.addEventListener('click', () => showToast('Report ready', button.dataset.report || button.textContent)));
$$('.range-buttons button').forEach(button => button.addEventListener('click', () => { $$('.range-buttons button').forEach(item => item.classList.remove('active')); button.classList.add('active'); }));
$('#start-mission')?.addEventListener('click', event => {
  event.currentTarget.classList.toggle('running-mission');
  const running = event.currentTarget.classList.contains('running-mission');
  event.currentTarget.textContent = running ? 'Pause mission' : 'Start mission';
  $('.map-unit').classList.toggle('moving', running);
  showToast(running ? 'Mission started' : 'Mission paused', 'Route status updated');
});

let twinModule = null;
let twinLoadPromise = null;
let remoteArmed = false;
let modelStyle = 'blueprint';
const controlState = { heave: 0, yaw: 0, surge: 0, sway: 0 };

function initDigitalTwin() {
  if (!twinLoadPromise) {
    twinLoadPromise = import('./remote-3d.js').then(module => {
      twinModule = module;
      module.initDigitalTwin();
      module.setRenderStyle(modelStyle);
      syncTwinControls();
    }).catch(() => {
      $('#model-loading strong').textContent = '3D unavailable';
      $('#model-loading small').textContent = 'Controls remain locked';
    });
  } else {
    twinLoadPromise.then(() => twinModule?.initDigitalTwin());
  }
}

function syncTwinControls() {
  twinModule?.setControlInput({
    ...controlState,
    throttle: Number($('#throttle').value) / 100,
    enabled: remoteArmed
  });
}

$$('[data-camera]').forEach(button => button.addEventListener('click', () => {
  $$('[data-camera]').forEach(item => item.classList.remove('active'));
  button.classList.add('active');
  twinModule?.setCameraPreset(button.dataset.camera);
}));

$$('[data-model-style]').forEach(button => button.addEventListener('click', () => {
  modelStyle = button.dataset.modelStyle;
  $$('[data-model-style]').forEach(item => item.classList.toggle('active', item === button));
  twinModule?.setRenderStyle(modelStyle);
}));

const armButton = $('#arm-button');
armButton?.addEventListener('click', () => {
  if (!$('#safety-confirm').checked) {
    showToast('Authorization required', 'Confirm control authorization');
    return;
  }
  remoteArmed = !remoteArmed;
  armButton.classList.toggle('armed', remoteArmed);
  armButton.textContent = remoteArmed ? 'Disable controls' : 'Enable controls';
  $('#control-lock').textContent = remoteArmed ? 'CONTROL ACTIVE' : 'LOCKED';
  $('#control-lock').classList.toggle('armed', remoteArmed);
  $('#controller-deck').classList.toggle('disabled', !remoteArmed);
  $('#throttle').disabled = !remoteArmed;
  if (!remoteArmed) resetAllSticks();
  syncTwinControls();
  showToast(remoteArmed ? 'Controls enabled' : 'Controller locked', remoteArmed ? 'Hold either stick to move' : 'Commands neutral');
});

$('#throttle')?.addEventListener('input', event => {
  $('#throttle-value').textContent = `${event.target.value}%`;
  syncTwinControls();
});

function formatAxis(value) {
  const rounded = Math.round(value * 100);
  return `${rounded >= 0 ? '+' : ''}${rounded}%`;
}

function configureStick(stickId, knobId, xAxis, yAxis) {
  const stick = $(`#${stickId}`);
  const knob = $(`#${knobId}`);
  if (!stick || !knob) return;
  const apply = event => {
    if (!remoteArmed) return;
    const rect = stick.getBoundingClientRect();
    const max = rect.width * .31;
    let x = event.clientX - (rect.left + rect.width / 2);
    let y = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(x, y);
    if (length > max) { x = x / length * max; y = y / length * max; }
    knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
    controlState[xAxis] = x / max;
    controlState[yAxis] = -y / max;
    $(`#${xAxis}-value`).textContent = formatAxis(controlState[xAxis]);
    $(`#${yAxis}-value`).textContent = formatAxis(controlState[yAxis]);
    syncTwinControls();
  };
  const reset = () => {
    knob.style.transform = 'translate(-50%, -50%)';
    controlState[xAxis] = 0;
    controlState[yAxis] = 0;
    $(`#${xAxis}-value`).textContent = '+0%';
    $(`#${yAxis}-value`).textContent = '+0%';
    syncTwinControls();
  };
  stick.addEventListener('pointerdown', event => { stick.setPointerCapture(event.pointerId); apply(event); });
  stick.addEventListener('pointermove', event => { if (stick.hasPointerCapture(event.pointerId)) apply(event); });
  stick.addEventListener('pointerup', event => { if (stick.hasPointerCapture(event.pointerId)) stick.releasePointerCapture(event.pointerId); reset(); });
  stick.addEventListener('pointercancel', reset);
  stick.resetStick = reset;
}
configureStick('joystick-left','joystick-left-knob','yaw','heave');
configureStick('joystick-right','joystick-right-knob','sway','surge');

function resetAllSticks() {
  $('#joystick-left')?.resetStick?.();
  $('#joystick-right')?.resetStick?.();
  Object.keys(controlState).forEach(key => { controlState[key] = 0; });
  syncTwinControls();
}

$('#reset-pose')?.addEventListener('click', () => {
  resetAllSticks();
  twinModule?.resetTwin();
  showToast('Position reset', 'MC-01 returned to origin');
});

$('#remote-stop')?.addEventListener('click', () => {
  remoteArmed = false;
  resetAllSticks();
  armButton.classList.remove('armed');
  armButton.textContent = 'Enable controls';
  $('#control-lock').textContent = 'LOCKED';
  $('#control-lock').classList.remove('armed');
  $('#controller-deck').classList.add('disabled');
  $('#throttle').disabled = true;
  twinModule?.stopMotion();
  showToast('Controlled stop', 'Motion returned to neutral');
});

window.addEventListener('maricycle:telemetry', event => {
  const { heading, speed, depth, latitude, longitude, offset } = event.detail;
  $('#heading-value').textContent = `${String(Math.round(heading)).padStart(3,'0')}°`;
  $('#speed-value').textContent = speed.toFixed(1);
  $('#depth-value').textContent = `${depth.toFixed(1)} m`;
  $('#latitude-value').textContent = latitude.toFixed(5).replace('-', '−');
  $('#longitude-value').textContent = longitude.toFixed(5);
  $('#offset-value').textContent = `${offset.toFixed(1)} m`;
});

const initialPage = location.hash.slice(1);
navigateTo(pages.includes(initialPage) ? initialPage : 'overview', false);
