const state = { year: "", month: "", categoria: "", centro: "", staff: "", periodo: "", charts: {}, currentPage: "dashboard", timelineView: "general", invView: "general" };
const themeMedia = window.matchMedia("(prefers-color-scheme: dark)");

function themeVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function resolvedTheme(preference) {
  return preference === "system" ? (themeMedia.matches ? "dark" : "light") : preference;
}

function applyChartTheme() {
  Chart.defaults.color = themeVar("--chart-muted");
  Chart.defaults.borderColor = themeVar("--chart-grid");
}

function setThemePreference(preference, reloadPage = true) {
  const next = ["light", "dark", "system"].includes(preference) ? preference : "system";
  document.documentElement.dataset.themeMode = next;
  document.documentElement.dataset.theme = resolvedTheme(next);
  localStorage.setItem("aura-theme", next);
  document.querySelectorAll("[data-theme-option]").forEach(button => {
    button.classList.toggle("active", button.dataset.themeOption === next);
  });
  applyChartTheme();
  if (reloadPage) loadPageData(state.currentPage);
}

function statusBadge(s) {
  const lb = { pending: "Pendiente", confirmed: "Confirmada", in_progress: "En proceso", completed: "Completada", cancelled: "Cancelada", no_show: "No show" };
  return `<span class="status-badge ${s}"><span class="status-dot ${s}"></span>${lb[s]||s}</span>`;
}
function fmtCurrency(v) { return "$" + Number(v).toLocaleString("es-MX", {minimumFractionDigits:0,maximumFractionDigits:0}); }
function initials(name) { return name.split(" ").map(w=>w[0]).join("").substring(0,2).toUpperCase(); }
function avatarColor(name) { const c=["accent","blue","purple","coral","amber","green"]; let h=0; for(let i=0;i<name.length;i++) h=name.charCodeAt(i)+((h<<5)-h); return c[Math.abs(h)%c.length]; }
function getQS() {
  const p = new URLSearchParams();
  if (state.year) p.set("year", state.year);
  if (state.month) p.set("month", state.month);
  if (state.categoria) p.set("categoria", state.categoria);
  if (state.centro) p.set("centro", state.centro);
  if (state.staff) p.set("staff", state.staff);
  if (state.periodo) p.set("periodo", state.periodo);
  return p.toString();
}

// ====== NAVIGATION ======
function switchPage(page) {
  state.currentPage = page;
  document.querySelectorAll(".page").forEach(el => el.classList.remove("active"));
  document.getElementById("page-"+page).classList.add("active");
  document.querySelectorAll(".nav-item[data-page]").forEach(el => el.classList.remove("active"));
  document.querySelector(`.nav-item[data-page="${page}"]`).classList.add("active");
  const titles = { dashboard:"Dashboard", citas:"Citas", clientes:"Clientes", staff:"Staff", salon:"Salón", sucursales:"Sucursales", ventas:"Ventas", comisiones:"Comisiones", rentabilidad:"Rentabilidad", inventario:"Recursos / Estaciones", reportes:"Reportes", config:"Configuración" };
  document.getElementById("header-title").textContent = titles[page] || page;
  loadPageData(page);
}

document.querySelectorAll(".nav-item[data-page]").forEach(el => {
  el.addEventListener("click", () => switchPage(el.dataset.page));
});

// ====== FILTERS ======
async function loadFilters() {
  const r = await fetch("/api/filters");
  const d = await r.json();
  const s = id => document.getElementById(id);
  s("filter-year").innerHTML = '<option value="">Todos</option>' + d.years.map(y => `<option value="${y}">${y}</option>`).join("");
  s("filter-categoria").innerHTML = '<option value="">Todas</option>' + d.categorias.map(c => `<option value="${c}">${c}</option>`).join("");
  s("filter-centro").innerHTML = '<option value="">Todos</option>' + d.centros.map(c => `<option value="${c}">${c}</option>`).join("");
  s("filter-month").innerHTML = '<option value="">Todos</option>' + d.meses.map(m => `<option value="${m.num}">${m.nombre}</option>`).join("");
  s("filter-staff").innerHTML = '<option value="">Todos</option>' + d.staff.map(s => `<option value="${s}">${s}</option>`).join("");
  s("data-cutoff").textContent = d.data_corte || "--";
}

// ====== DATA LOADING ======
async function loadKPI() {
  const [r1, r2, r3] = await Promise.all([
    fetch("/api/kpi?" + getQS()),
    fetch("/api/profitability?" + getQS()),
    fetch("/api/salon/uptime?" + getQS())
  ]);
  const d = await r1.json();
  const p = await r2.json();
  const u = await r3.json();
  const sections = [
    {tag:"INGRESOS", cards:[
      {v:d.total_ventas_fmt, l:"Ventas (completadas)", i:"green", ic:"currency-dollar"},
      {v:d.total_completadas, l:"Completadas (generan $)", i:"green", ic:"check-circle"},
      {v:d.ticket_promedio_fmt, l:"Ticket promedio", i:"purple", ic:"receipt"}
    ]},
    {tag:"COSTO OPORTUNIDAD", cards:[
      {v:d.cancelaciones, l:"Canceladas", i:"coral", ic:"x-circle"},
      {v:d.oportunidad_perdida_fmt, l:"Oportunidad perdida", i:"coral", ic:"currency-dollar"},
      {v:d.cancel_rate_fmt, l:"Cancel rate", i:"coral", ic:"percent"}
    ]},
    {tag:"OPERACIONES", cards:[
      {v:d.ocupacion_fmt, l:"Ocupación (hoy)", i:"accent", ic:"clock-counter-clockwise"},
      {v:d.rebooking_rate_fmt, l:"Rebooking", i:"amber", ic:"arrows-clockwise"},
      {v:d.completadas_pct_fmt, l:"Tasa de finalización", i:"purple", ic:"check-square"}
    ]},
    {tag:"STAFF", cards:[
      {v:u.uptime_fmt, l:"Uptime (staff activo)", i:"blue", ic:"trend-up"},
      {v:u.downtime_fmt, l:"Downtime (staff muerto)", i:"amber", ic:"clock"},
      {v:d.clientes_nuevos, l:"Clientes nuevos", i:"green", ic:"user-plus"}
    ]}
  ];
  const html = sections.map(s => `
    <div class="kpi-section">
      <div class="kpi-section-tag">${s.tag}</div>
      <div class="kpi-subgrid">
        ${s.cards.map(c => `
          <div class="kpi-card">
            <div class="kpi-tag">${s.tag}</div>
            <div class="kpi-header"><div class="kpi-icon ${c.i}"><i class="ph-bold ph-${c.ic}"></i></div></div>
            <div class="kpi-value">${c.v}</div>
            <div class="kpi-label">${c.l}</div>
          </div>
        `).join("")}
      </div>
    </div>
  `).join("");
  document.getElementById("kpi-sections").innerHTML = html;
}

const chartColors = ["#0054a6","#2fb344","#d63939","#f59f00","#ae3ec9","#0ca678","#4263eb","#e64980","#17a2b8","#82c91e","#fd7e14"];
Chart.register(ChartDataLabels);
Chart.defaults.set("plugins.datalabels", { display: false });

function replaceChartThemeColors(value) {
  if (Array.isArray(value)) return value.map(replaceChartThemeColors);
  if (value && typeof value === "object") {
    Object.keys(value).forEach(key => { value[key] = replaceChartThemeColors(value[key]); });
    return value;
  }
  if (value === "#475569") return themeVar("--chart-label");
  if (value === "#94a3b8") return themeVar("--chart-muted");
  if (value === "#f1f5f9") return themeVar("--chart-grid");
  return value;
}

function mkChart(id, type, data, opts) {
  const ctx = document.getElementById(id);
  if (!ctx) return null;
  const config = { type, data, options: replaceChartThemeColors(opts || {}), plugins: [ChartDataLabels] };
  return new Chart(ctx.getContext("2d"), config);
}

async function loadCharts() {
  const qs = getQS();
  const group = state.timelineView === "branch" ? "&group=centro" : "";
  const [cat, tl, sv, st] = await Promise.all([
    fetch("/api/sales_by_category?"+qs), fetch("/api/sales_timeline?"+qs+group),
    fetch("/api/sales_by_service?"+qs), fetch("/api/appointments_by_staff?"+qs)
  ]);
  const [cd, tld, svd, std] = await Promise.all([cat.json(), tl.json(), sv.json(), st.json()]);
  ["category","timeline","services","staff"].forEach(k => { if(state.charts[k]) state.charts[k].destroy(); });
  state.charts.category = mkChart("chart-category","doughnut",{labels:cd.labels,datasets:[{data:cd.values,backgroundColor:chartColors.slice(0,cd.labels.length),borderWidth:0}]},{cutout:"72%",responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true,position:"bottom",labels:{boxWidth:10,font:{size:9},padding:8}},datalabels:{display:false}}});
  const branchColors = ["#0054a6","#2fb344","#f59f00","#d63939","#ae3ec9"];
  if (tld.datasets) {
    state.charts.timeline = mkChart("chart-timeline","line",{
      labels: tld.labels,
      datasets: tld.datasets.map((ds, i) => ({
        label: ds.label.replace(/^Beauty & Spa \((.*)\)$/, "$1"),
        data: ds.values,
        borderColor: branchColors[i % branchColors.length],
        backgroundColor: branchColors[i % branchColors.length] + "14",
        fill: false, tension: 0.4, pointRadius: 3, borderWidth: 2
      }))
    },{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:"top",labels:{boxWidth:12,font:{size:10}}},datalabels:{display:true,color:"#475569",font:{size:8,weight:"bold"},formatter:v=>"$"+v.toLocaleString(),anchor:"end",align:"top",offset:2}},scales:{x:{grid:{display:false},ticks:{font:{size:10},color:"#94a3b8",maxRotation:45}},y:{grid:{color:"#f1f5f9"},ticks:{font:{size:10},color:"#94a3b8",callback:v=>"$"+v.toLocaleString()}}}});
  } else {
    state.charts.timeline = mkChart("chart-timeline","line",{labels:tld.labels,datasets:[{data:tld.values,borderColor:"#0054a6",backgroundColor:"rgba(0,84,166,0.08)",fill:true,tension:0.4,pointRadius:3,pointBackgroundColor:"#0054a6",borderWidth:2}]},{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},datalabels:{display:true,color:"#0054a6",font:{size:9,weight:"bold"},formatter:v=>"$"+v.toLocaleString(),anchor:"end",align:"top",offset:2}},scales:{x:{grid:{display:false},ticks:{font:{size:10},color:"#94a3b8",maxRotation:45}},y:{grid:{color:"#f1f5f9"},ticks:{font:{size:10},color:"#94a3b8",callback:v=>"$"+v.toLocaleString()}}}});
  }
  state.charts.services = mkChart("chart-services","bar",{labels:svd.labels,datasets:[{data:svd.values,backgroundColor:chartColors.slice(0,svd.labels.length),borderWidth:0,borderRadius:4}]},{indexAxis:"y",responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},datalabels:{display:true,color:"#475569",font:{size:9,weight:"bold"},formatter:v=>"$"+v.toLocaleString(),anchor:"end",align:"end",offset:2}}});
  state.charts.staff = mkChart("chart-staff","bar",{labels:std.labels,datasets:[{data:std.values,backgroundColor:chartColors.slice(0,std.labels.length),borderWidth:0,borderRadius:4}]},{indexAxis:"y",responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},datalabels:{display:true,color:"#475569",font:{size:9,weight:"bold"},formatter:v=>v.toLocaleString(),anchor:"end",align:"end",offset:2}}});
}

function setTimelineView(view) {
  state.timelineView = view;
  document.querySelectorAll(".toggle-btn").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  loadCharts();
}

async function loadStaffTable() {
  const r = await fetch("/api/staff_performance?"+getQS());
  const d = await r.json();
  clearTableFilter("staff-body");
  document.getElementById("staff-body").innerHTML = d.map(r => {
    const cp = r.citas > 0 ? ((r.canceladas/r.citas)*100).toFixed(1) : "0.0";
    return `<tr><td><strong>${r.miembro_equipo}</strong></td><td>${r.citas}</td><td><strong>${fmtCurrency(r.ventas)}</strong></td><td>${fmtCurrency(r.ticket_prom)}</td><td>${r.avg_diario || "—"}</td><td>${r.avg_semanal || "—"}</td><td>${r.canceladas}</td><td>${cp}%</td></tr>`;
  }).join("");
  applyActiveSearch("staff-body");
}

async function loadTable() {
  const r = await fetch("/api/appointments?"+getQS());
  const d = await r.json();
  clearTableFilter("table-body");
  document.getElementById("table-body").innerHTML = d.map(r =>
    `<tr><td><strong>${r.cliente}</strong></td><td>${r.servicio}</td><td>${r.miembro_equipo}</td><td style="color:var(--text-secondary)">${r.franja_horaria?r.franja_horaria.split("-")[0]:"—"}</td><td>${statusBadge(r._status_normalized)}</td><td><strong>${fmtCurrency(r.ventas_netas)}</strong></td></tr>`
  ).join("");
  applyActiveSearch("table-body");
}

async function loadCitas() {
  const [r, s] = await Promise.all([
    fetch("/api/appointments?"+getQS()), fetch("/api/appointments/stats?"+getQS())
  ]);
  const d = await r.json();
  const st = await s.json();
  const labels = { pending:"Pendientes", confirmed:"Confirmadas", in_progress:"En proceso", completed:"Completadas", cancelled:"Canceladas", no_show:"No show" };
  const icons = { pending:"clock", confirmed:"check-circle", in_progress:"play-circle", completed:"check-square", cancelled:"x-circle", no_show:"user-x" };
  const colors = { pending:"amber", confirmed:"blue", in_progress:"accent", completed:"green", cancelled:"coral", no_show:"purple" };
  const statuses = ["completed","cancelled","no_show","confirmed","in_progress","pending"];
  document.getElementById("citas-stats").innerHTML = statuses.map(s => `
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon ${colors[s]}"><i class="ph-bold ph-${icons[s]}"></i></div></div><div class="kpi-value">${st[s]||0}</div><div class="kpi-label">${labels[s]}</div></div>
  `).join("") + `
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon blue"><i class="ph-bold ph-calendar-blank"></i></div></div><div class="kpi-value">${st.total}</div><div class="kpi-label">Total</div></div>
  `;
  clearTableFilter("citas-body");
  document.getElementById("citas-body").innerHTML = d.map(r =>
    `<tr><td><strong>${r.cliente}</strong></td><td>${r.servicio}</td><td>${r.miembro_equipo}</td><td style="color:var(--text-secondary)">${r.fecha_programada}</td><td style="color:var(--text-secondary)">${r.franja_horaria?r.franja_horaria.split("-")[0]:"—"}</td><td>${statusBadge(r._status_normalized)}</td><td><strong>${fmtCurrency(r.ventas_netas)}</strong></td></tr>`
  ).join("");
  applyActiveSearch("citas-body");
}

async function loadClientes() {
  const [kpi, perf] = await Promise.all([
    fetch("/api/kpi?"+getQS()), fetch("/api/staff_performance?"+getQS())
  ]);
  const k = await kpi.json();
  document.getElementById("cli-total").textContent = k.clientes_totales;
  document.getElementById("cli-nuevos").textContent = k.clientes_nuevos;
  const c = await fetch("/api/appointments?limit=5000&"+getQS());
  const d = await c.json();
  const counts = {};
  d.forEach(r => { const n = r.cliente; counts[n] = (counts[n]||0) + 1; });
  const recurrentes = Object.values(counts).filter(v => v > 1).length;
  document.getElementById("cli-recurrentes").textContent = recurrentes;
  document.getElementById("cli-gasto-prom").textContent = fmtCurrency(k.ticket_promedio);
  const sorted = Object.entries(counts).sort((a,b) => b[1] - a[1]).slice(0,50);
  clearTableFilter("clientes-body");
  document.getElementById("clientes-body").innerHTML = sorted.map(([name, cnt]) =>
    `<tr><td><strong>${name}</strong></td><td>${cnt}</td><td>--</td><td>--</td><td>--</td></tr>`
  ).join("");
  applyActiveSearch("clientes-body");
}

async function loadStaffProfiles() {
  const g = document.getElementById("staff-grid");
  g.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:60px 0;color:var(--text-tertiary)">Cargando empleadas...</div>';
  const r = await fetch("/api/staff/profiles?"+getQS());
  const d = await r.json();
  const stars = r => "★".repeat(Math.floor(r)) + (r%1>=0.5?"½":"") + "☆".repeat(5-Math.ceil(r));
  delete _cardOriginalData["staff-grid"];
  const html = d.map(s => `
    <div class="staff-card">
      <div class="staff-avatar ${avatarColor(s.miembro_equipo)}">${initials(s.miembro_equipo)}</div>
      <div class="staff-info">
        <div class="staff-name">${s.miembro_equipo}</div>
        <div class="staff-role">${s.rol||"Staff"}</div>
        <div class="staff-rating"><span class="stars">${stars(s.rating)}</span><span class="num">${s.rating.toFixed(1)}</span></div>
        <div class="staff-contact">
          <div class="staff-contact-item"><i class="ph-bold ph-envelope-simple"></i> ${s.contacto||"—"}</div>
          <div class="staff-contact-item"><i class="ph-bold ph-phone"></i> ${s.telefono||"—"}</div>
          ${s.alias?`<div class="staff-contact-item"><i class="ph-bold ph-tag"></i> @${s.alias}</div>`:""}
        </div>
        <span class="staff-perm ${s.permiso.toLowerCase()}">${s.permiso}</span>
        <div class="staff-stats">
          <div class="staff-stat"><div class="staff-stat-value">${s.servicios}</div><div class="staff-stat-label">Servicios</div></div>
          <div class="staff-stat"><div class="staff-stat-value">${fmtCurrency(s.ventas)}</div><div class="staff-stat-label">Ventas</div></div>
          <div class="staff-stat"><div class="staff-stat-value">${fmtCurrency(s.ticket_prom)}</div><div class="staff-stat-label">Venta / servicio</div></div>
          <div class="staff-stat"><div class="staff-stat-value">${s.canceladas}</div><div class="staff-stat-label">Canceladas</div></div>
          <div class="staff-stat"><div class="staff-stat-value">${s.cancel_rate}%</div><div class="staff-stat-label">Cancel rate</div></div>
          <div class="staff-stat"><div class="staff-stat-value">${Number(s.horas_muertas).toLocaleString("es-MX")}h</div><div class="staff-stat-label">Tiempo muerto ${s.tiempo_muerto_pct}%</div></div>
        </div>
      </div>
    </div>
  `).join("");
  g.innerHTML = html;
  _cardOriginalData["staff-grid"] = html;
  const searchInput = document.querySelector("#page-staff .table-search-input[placeholder*='colaboradora']");
  if (searchInput && searchInput.value) {
    filterCards("staff-grid", searchInput.value);
  }
  loadStaffBranch();
}

// ====== SALON ======
async function loadSalon() {
  const [u, res, br] = await Promise.all([
    fetch("/api/salon/usage?"+getQS()), fetch("/api/salon/resources?"+getQS()), fetch("/api/salon/by_branch?"+getQS())
  ]);
  const usage = await u.json();
  const resources = await res.json();
  const branches = await br.json();
  document.getElementById("salon-rec-total").textContent = usage.recursos_totales;
  document.getElementById("salon-rec-usados").textContent = usage.recursos_usados_hoy;
  document.getElementById("salon-citas-hoy").textContent = usage.citas_hoy;
  const totVentas = branches.reduce((s,b) => s + b.ventas, 0);
  const totHoras = branches.reduce((s,b) => s + b.horas, 0);
  document.getElementById("salon-roi").textContent = totHoras > 0 ? "$" + (totVentas / totHoras).toFixed(0) + "/h" : "$0/h";
  ["recursoTipo","horasPico"].forEach(k => { if(state.charts[k]) state.charts[k].destroy(); });
  state.charts.recursoTipo = mkChart("chart-recurso-tipo","bar",{labels:usage.por_tipo.map(r=>r.tipo),datasets:[{data:usage.por_tipo.map(r=>r.citas),backgroundColor:chartColors,borderWidth:0,borderRadius:4}]},{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}}});
  state.charts.horasPico = mkChart("chart-horas-pico","bar",{labels:usage.horas_pico.map(r=>r.hora),datasets:[{data:usage.horas_pico.map(r=>r.citas),backgroundColor:chartColors,borderWidth:0,borderRadius:4}]},{indexAxis:"y",responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}}});
  clearTableFilter("salon-body");
  document.getElementById("salon-body").innerHTML = resources.map(r => {
    const top = r.staff.slice(0,2).map(s=>s.nombre).join(", ");
    return `<tr><td><strong>${r.recurso}</strong></td><td>${r.centro}</td><td>${r.total_citas}</td><td>${r.total_horas}h</td><td><strong>${fmtCurrency(r.total_ventas)}</strong></td><td style="color:var(--text-secondary);font-size:12px">${top}</td></tr>`;
  }).join("");
  applyActiveSearch("salon-body");
  clearTableFilter("salon-branch-body");
  document.getElementById("salon-branch-body").innerHTML = branches.map(b => {
    const roi = b.minutos > 0 ? "$" + ((b.ventas / b.minutos) * 60).toFixed(0) + "/h" : "$0/h";
    return `<tr><td><strong>${b.centro}</strong></td><td>${b.citas}</td><td><strong>${fmtCurrency(b.ventas)}</strong></td><td>${fmtCurrency(b.ticket_prom)}</td><td>${b.clientes}</td><td>${b.horas}h</td><td>${b.canceladas}</td><td><strong>${roi}</strong></td></tr>`;
  }).join("");
  applyActiveSearch("salon-branch-body");
}

async function loadStaffBranch() {
  const r = await fetch("/api/staff_by_branch?"+getQS());
  const d = await r.json();
  const filter = document.getElementById("staff-branch-filter").value;
  const tipo = document.getElementById("staff-tipo-filter")?.value || "todas";
  let rows = filter ? d.filter(s => s.centro === filter) : d;
  if (tipo === "actual") rows = rows.filter(s => s.es_real);
  else if (tipo === "ex") rows = rows.filter(s => !s.es_real);
  const html = rows.map(s => {
    return `<tr><td><strong>${s.miembro_equipo}</strong>${s.es_real?"":" <span style=\"font-size:10px;color:var(--text-tertiary)\">EX</span>"}</td><td>${s.centro}</td><td>${s.citas}</td><td><strong>${fmtCurrency(s.ventas)}</strong></td><td>${fmtCurrency(s.ticket_prom)}</td><td>${s.horas}h</td><td>${s.canceladas}</td><td>${s.utilizacion}%</td></tr>`;
  }).join("");
  document.getElementById("staff-branch-body").innerHTML = html;
  // Guardar como original para el buscador
  _tableOriginalData["staff-branch-body"] = html;
  // Aplicar búsqueda activa si existe
  const searchInput = document.querySelector("#page-staff .table-search-input");
  if (searchInput && searchInput.value) {
    filterTable("staff-branch-body", searchInput.value);
  }
}

async function loadSucursales() {
  const [r, p] = await Promise.all([
    fetch("/api/salon/by_branch?"+getQS()),
    fetch("/api/profitability?"+getQS())
  ]);
  const d = await r.json();
  const prof = await p.json();
  const profitByBranch = {};
  prof.by_branch.forEach(b => { profitByBranch[b.centro] = b; });
  const merged = d.map(b => {
    const pb = profitByBranch[b.centro] || {};
    return { ...b, costos_ops: pb.costos_ops || 0, nomina: pb.nomina || 0 };
  });
  const chartColors2 = ["#0054a6","#fd7e14","#ae3ec9","#2fb344","#d63939"];
  document.getElementById("suc-total").textContent = merged.length;
  document.getElementById("suc-ventas").textContent = fmtCurrency(merged.reduce((s,b) => s + b.ventas, 0));
  document.getElementById("suc-costos").textContent = fmtCurrency(merged.reduce((s,b) => s + b.costos_ops, 0));
  document.getElementById("suc-nomina").textContent = fmtCurrency(merged.reduce((s,b) => s + b.nomina, 0));
  document.getElementById("suc-clientes").textContent = merged.reduce((s,b) => s + b.clientes, 0);
  const totH = merged.reduce((s,b) => s + b.horas, 0);
  const totV = merged.reduce((s,b) => s + b.ventas, 0);
  document.getElementById("suc-roi").textContent = totH > 0 ? "$" + (totV / totH).toFixed(0) + "/h" : "$0/h";
  ["sucVentas","sucCitas","sucRoi","sucCancel"].forEach(k => { if(state.charts[k]) state.charts[k].destroy(); });
  state.charts.sucVentas = mkChart("chart-suc-ventas","bar",{labels:merged.map(b=>b.centro),datasets:[{data:merged.map(b=>Math.round(b.ventas)),backgroundColor:chartColors2.slice(0,merged.length),borderWidth:0,borderRadius:4}]},{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},datalabels:{display:true,color:"#475569",font:{size:9,weight:"bold"},formatter:v=>"$"+v.toLocaleString(),anchor:"end",align:"top",offset:2}}});
  state.charts.sucCitas = mkChart("chart-suc-citas","doughnut",{labels:merged.map(b=>b.centro),datasets:[{data:merged.map(b=>b.citas),backgroundColor:chartColors2.slice(0,merged.length),borderWidth:0}]},{cutout:"65%",responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},datalabels:{display:true,color:"#475569",font:{size:9,weight:"bold"},formatter:v=>v.toLocaleString()}}});
  state.charts.sucRoi = mkChart("chart-suc-roi","bar",{labels:merged.map(b=>b.centro),datasets:[{data:merged.map(b=>+(b.ventas/b.horas).toFixed(0)),backgroundColor:chartColors2.slice(0,merged.length),borderWidth:0,borderRadius:4}]},{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},datalabels:{display:true,color:"#475569",font:{size:9,weight:"bold"},formatter:v=>"$"+v.toLocaleString(),anchor:"end",align:"top",offset:2}}});
  state.charts.sucCancel = mkChart("chart-suc-cancel","bar",{labels:merged.map(b=>b.centro),datasets:[{data:merged.map(b=>+((b.canceladas/b.citas)*100).toFixed(1)),backgroundColor:chartColors2.slice(0,merged.length),borderWidth:0,borderRadius:4}]},{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},datalabels:{display:true,color:"#475569",font:{size:9,weight:"bold"},formatter:v=>v+"%",anchor:"end",align:"top",offset:2}}});
  clearTableFilter("sucursales-body");
  document.getElementById("sucursales-body").innerHTML = merged.map(b => {
    const roi = b.horas > 0 ? "$" + (b.ventas / b.horas).toFixed(0) + "/h" : "$0/h";
    const pct = b.citas > 0 ? ((b.canceladas / b.citas) * 100).toFixed(1) + "%" : "0%";
    return `<tr><td><strong>${b.centro}</strong></td><td>${b.citas}</td><td><strong>${fmtCurrency(b.ventas)}</strong></td><td style="color:var(--red)">${fmtCurrency(b.costos_ops)}</td><td style="color:var(--orange)">${fmtCurrency(b.nomina)}</td><td><strong style="color:var(--green)">${fmtCurrency(b.utilidad)}</strong></td><td>${b.margen}%</td><td>${fmtCurrency(b.ticket_prom)}</td><td>${b.clientes}</td><td>${b.horas}h</td><td>${b.canceladas}</td><td>${pct}</td><td><strong>${roi}</strong></td><td>${b.recursos}</td></tr>`;
  }).join("");
  applyActiveSearch("sucursales-body");
}

function exportSucursales() {
  Promise.all([
    fetch("/api/salon/by_branch?"+getQS()).then(r=>r.json()),
    fetch("/api/profitability?"+getQS()).then(r=>r.json())
  ]).then(([d, prof]) => {
    const profitByBranch = {};
    prof.by_branch.forEach(b => { profitByBranch[b.centro] = b; });
    const rows = [["Sucursal","Citas","Ventas Totales","Gastos Ops","Nómina","Ticket Prom","Clientes Únicos","Horas Recurso","Cancelaciones","% Cancel","ROI/hora","Recursos"]];
    d.forEach(b => {
      const pb = profitByBranch[b.centro] || {};
      rows.push([b.centro, b.citas, b.ventas, pb.costos_ops || 0, pb.nomina || 0, b.ticket_prom, b.clientes, b.horas, b.canceladas, ((b.canceladas/b.citas)*100).toFixed(1), (b.ventas/b.horas).toFixed(0), b.recursos]);
    });
    const csv = rows.map(r => r.map(c => typeof c === "string" && c.includes(",") ? `"${c}"` : c).join(",")).join("\n");
    const blob = new Blob(["\ufeff"+csv], {type:"text/csv;charset=utf-8"});
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "sucursales.csv"; a.click();
  });
}

async function loadVentas() {
  const [kpi, cat, sv] = await Promise.all([
    fetch("/api/kpi?"+getQS()), fetch("/api/sales_by_category?"+getQS()), fetch("/api/sales_by_service?"+getQS())
  ]);
  const k = await kpi.json();
  const cd = await cat.json();
  const svd = await sv.json();
  document.getElementById("ven-total").textContent = fmtCurrency(cd.values.reduce((a,b)=>a+b,0));
  document.getElementById("ven-promedio").textContent = k.ticket_promedio_fmt;
  document.getElementById("ven-citas").textContent = k.total_citas;
  document.getElementById("ven-mejor-cat").textContent = cd.labels[0] || "—";
  ["venCat","venSv"].forEach(k => { if(state.charts[k]) state.charts[k].destroy(); });
  state.charts.venCat = mkChart("chart-ven-categoria","doughnut",{labels:cd.labels,datasets:[{data:cd.values,backgroundColor:chartColors,borderWidth:0}]},{cutout:"72%",responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}}});
  state.charts.venSv = mkChart("chart-ven-servicios","bar",{labels:svd.labels,datasets:[{data:svd.values,backgroundColor:chartColors.slice(0,svd.labels.length),borderWidth:0,borderRadius:4}]},{indexAxis:"y",responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}}});
  fetch("/api/services/all?"+getQS()).then(r=>r.json()).then(d => {
    window._serviciosAll = d;
    clearTableFilter("servicios-all-body");
    document.getElementById("servicios-all-body").innerHTML = d.map(s =>
      `<tr><td><strong>${s.servicio}</strong></td><td>${s.categoria||"—"}</td><td>${s.citas}</td><td><strong>${fmtCurrency(s.ventas)}</strong></td><td>${fmtCurrency(s.ticket_prom)}</td><td>${s.tiempo_prom} min</td></tr>`
    ).join("");
    applyActiveSearch("servicios-all-body");
  });
}

function toggleServicios() {
  const w = document.getElementById("servicios-table-wrapper");
  const t = document.getElementById("servicios-toggle-text");
  if (w.style.display === "none") {
    w.style.display = "block";
    t.textContent = "Ocultar";
    if (window._serviciosAll) {
      clearTableFilter("servicios-all-body");
      document.getElementById("servicios-all-body").innerHTML = window._serviciosAll.map(s =>
        `<tr><td><strong>${s.servicio}</strong></td><td>${s.categoria||"—"}</td><td>${s.citas}</td><td><strong>${fmtCurrency(s.ventas)}</strong></td><td>${fmtCurrency(s.ticket_prom)}</td><td>${s.tiempo_prom} min</td></tr>`
      ).join("");
      applyActiveSearch("servicios-all-body");
    }
  } else {
    w.style.display = "none";
    t.textContent = "Ver todos";
  }
}

async function loadComisiones() {
  const [r1, r2] = await Promise.all([
    fetch("/api/staff_performance?"+getQS()),
    fetch("/api/config")
  ]);
  const d = await r1.json();
  const cfg = await r2.json();
  const comPct = cfg.comision_porcentaje || 10;
  clearTableFilter("comisiones-body");
  document.getElementById("comisiones-body").innerHTML = d.map(r => {
    const com = r.ventas * (comPct / 100);
    return `<tr><td><strong>${r.miembro_equipo}</strong></td><td>${r.citas}</td><td><strong>${fmtCurrency(r.ventas)}</strong></td><td>${fmtCurrency(r.ticket_prom)}</td><td><strong>${fmtCurrency(com)}</strong></td><td>${r.canceladas}</td></tr>`;
  }).join("");
  applyActiveSearch("comisiones-body");
}

async function loadRentabilidad() {
  const r = await fetch("/api/profitability?"+getQS());
  const d = await r.json();
  const t = d.total;
  document.getElementById("rent-kpis").innerHTML = `
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon green"><i class="ph-bold ph-currency-dollar"></i></div></div><div class="kpi-value">${fmtCurrency(t.ingresos)}</div><div class="kpi-label">Ingresos totales</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon purple"><i class="ph-bold ph-shopping-cart"></i></div></div><div class="kpi-value">${t.citas}</div><div class="kpi-label">Citas completadas</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon red"><i class="ph-bold ph-credit-card"></i></div></div><div class="kpi-value">${fmtCurrency(t.costos_ops)}</div><div class="kpi-label">Costos operativos (30%)</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon orange"><i class="ph-bold ph-users"></i></div></div><div class="kpi-value">${fmtCurrency(t.nomina)}</div><div class="kpi-label">Nómina (22.5%)</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon blue"><i class="ph-bold ph-trend-up"></i></div></div><div class="kpi-value">${fmtCurrency(t.utilidad)}</div><div class="kpi-label">Utilidad neta <span style="color:var(--green);font-size:12px">(${t.margen}%)</span></div></div>
  `;
  clearTableFilter("rent-branch-body");
  document.getElementById("rent-branch-body").innerHTML = d.by_branch.map(r => `
    <tr>
      <td><strong>${r.centro}</strong></td>
      <td>${r.citas}</td>
      <td>${fmtCurrency(r.ingresos)}</td>
      <td style="color:var(--red)">${fmtCurrency(r.costos_ops)}</td>
      <td style="color:var(--orange)">${fmtCurrency(r.nomina)}</td>
      <td><strong style="color:var(--green)">${fmtCurrency(r.utilidad)}</strong></td>
      <td>${r.margen}%</td>
    </tr>
  `).join("");
  applyActiveSearch("rent-branch-body");
  clearTableFilter("rent-staff-body");
  document.getElementById("rent-staff-body").innerHTML = d.by_staff.map(r => `
    <tr>
      <td><strong>${r.miembro_equipo}</strong> ${r.es_real ? '<span class="badge badge-green">Staff</span>' : '<span class="badge badge-gray">Ex</span>'}</td>
      <td>${r.citas}</td>
      <td>${fmtCurrency(r.ingresos)}</td>
      <td style="color:var(--red)">${fmtCurrency(r.costos_ops)}</td>
      <td style="color:var(--orange)">${fmtCurrency(r.nomina)}</td>
      <td><strong style="color:var(--green)">${fmtCurrency(r.utilidad)}</strong></td>
      <td>${r.margen}%</td>
    </tr>
  `).join("");
  applyActiveSearch("rent-staff-body");
  const bLabels = d.by_branch.map(r => r.centro.replace(/^Beauty & Spa \((.*)\)$/, "$1"));
  const chartsInst = window._charts || {};
  if (chartsInst.rentBranch) chartsInst.rentBranch.destroy();
  if (chartsInst.rentStaff) chartsInst.rentStaff.destroy();
  chartsInst.rentBranch = mkChart("chart-rent-branch", "bar", {
    labels: bLabels,
    datasets: [
      { label: "Ingresos", data: d.by_branch.map(r => r.ingresos), backgroundColor: "rgba(16,185,129,0.7)", borderRadius: 4 },
      { label: "Utilidad", data: d.by_branch.map(r => r.utilidad), backgroundColor: "rgba(59,130,246,0.7)", borderRadius: 4 }
    ]
  }, { plugins: { legend: { position: "top" }, datalabels: { display: true, color: "#475569", font: { size: 9, weight: "bold" }, formatter: v => "$" + v.toLocaleString(), anchor: "end", align: "top", offset: 2 } } });
  const topStaffBar = d.by_staff.slice(0, 12);
  chartsInst.rentStaff = mkChart("chart-rent-staff", "bar", {
    labels: topStaffBar.map(r => r.miembro_equipo.replace(/^(EX-..-.).*/, "$1")),
    datasets: [
      { label: "Utilidad generada", data: topStaffBar.map(r => r.utilidad), backgroundColor: "rgba(16,185,129,0.7)", borderRadius: 4 }
    ]
  }, { indexAxis: "y", plugins: { legend: { display: false }, datalabels: { display: true, color: "#475569", font: { size: 9, weight: "bold" }, formatter: v => "$" + v.toLocaleString(), anchor: "end", align: "end", offset: 2 } } });
  window._charts = chartsInst;
}

async function loadReportes() {
  const r = await fetch("/api/report/summary?"+getQS());
  const d = await r.json();
  const a = d.ahora;
  document.getElementById("report-kpis").innerHTML = `
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon green"><i class="ph-bold ph-currency-dollar"></i></div></div><div class="kpi-value">${fmtCurrency(a.ingresos)}</div><div class="kpi-label">Ingresos del período</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon accent"><i class="ph-bold ph-calendar-check"></i></div></div><div class="kpi-value">${a.citas}</div><div class="kpi-label">Citas completadas</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon red"><i class="ph-bold ph-x-circle"></i></div></div><div class="kpi-value">${a.canceladas}</div><div class="kpi-label">Cancelaciones</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon purple"><i class="ph-bold ph-receipt"></i></div></div><div class="kpi-value">${fmtCurrency(a.gasto_prom)}</div><div class="kpi-label">Gasto promedio</div></div>
  `;
  const c = d.comparacion;
  const periodLabel = document.getElementById("filter-periodo");
  const periodText = periodLabel ? periodLabel.options[periodLabel.selectedIndex]?.text || "período seleccionado" : "período seleccionado";
  document.getElementById("report-period-label").textContent = `Comparando: ${periodText}`;
  clearTableFilter("report-compare-body");
  if (c) {
    const rows = [
      { key: "Ingresos", now: c.ingresos.actual, prev: c.ingresos.anterior, chg: c.ingresos.cambio },
      { key: "Citas completadas", now: c.citas.actual, prev: c.citas.anterior, chg: c.citas.cambio },
      { key: "Cancelaciones", now: c.canceladas.actual, prev: c.canceladas.anterior, chg: c.canceladas.cambio },
      { key: "Gasto promedio", now: c.gasto_prom.actual, prev: c.gasto_prom.anterior, chg: c.gasto_prom.cambio }
    ];
    document.getElementById("report-compare-body").innerHTML = rows.map(r => {
      const direction = r.key === "Cancelaciones" ? -1 : 1;
      const isUp = r.chg * direction > 0;
      const icon = r.chg > 0 ? "ph-trend-up" : "ph-trend-down";
      const color = isUp ? "var(--green)" : "var(--red)";
      const fmt = r.key === "Ingresos" || r.key === "Gasto promedio" ? fmtCurrency : v => v;
      return `<tr>
        <td><strong>${r.key}</strong></td>
        <td>${r.key === "Ingresos" || r.key === "Gasto promedio" ? fmtCurrency(r.now) : r.now}</td>
        <td>${r.key === "Ingresos" || r.key === "Gasto promedio" ? fmtCurrency(r.prev) : r.prev}</td>
        <td><span style="color:${color};font-weight:600">${r.chg > 0 ? "+" : ""}${r.chg}%</span></td>
        <td><i class="ph-bold ${icon}" style="color:${color};font-size:18px"></i></td>
      </tr>`;
    }).join("");
    const chartsInst = window._charts || {};
    if (chartsInst.reportTrend) chartsInst.reportTrend.destroy();
    if (chartsInst.reportComp) chartsInst.reportComp.destroy();
    chartsInst.reportTrend = mkChart("chart-report-trend", "bar", {
      labels: ["Actual", "Anterior"],
      datasets: [
        { label: "Ingresos", data: [c.ingresos.actual, c.ingresos.anterior], backgroundColor: ["rgba(16,185,129,0.7)", "rgba(148,163,184,0.5)"], borderRadius: 4 }
      ]
    }, { plugins: { legend: { display: false }, datalabels: { display: true, color: "#475569", font: { size: 10, weight: "bold" }, formatter: v => "$" + v.toLocaleString(), anchor: "end", align: "top", offset: 2 } } });
    chartsInst.reportComp = mkChart("chart-report-comparison", "radar", {
      labels: ["Ingresos", "Citas", "Cancelaciones", "Gasto prom"],
      datasets: [
        { label: "Actual", data: [c.ingresos.actual, c.citas.actual, c.canceladas.actual, c.gasto_prom.actual], backgroundColor: "rgba(16,185,129,0.2)", borderColor: "rgba(16,185,129,0.8)", pointBackgroundColor: "rgba(16,185,129,1)" },
        { label: "Anterior", data: [c.ingresos.anterior, c.citas.anterior, c.canceladas.anterior, c.gasto_prom.anterior], backgroundColor: "rgba(148,163,184,0.2)", borderColor: "rgba(148,163,184,0.8)", pointBackgroundColor: "rgba(148,163,184,1)" }
      ]
    }, { plugins: { legend: { position: "top" }, datalabels: { display: true, color: "#475569", font: { size: 8, weight: "bold" }, formatter: v => typeof v === "number" ? (v > 1000 ? "$" + v.toLocaleString() : v.toLocaleString()) : v } }, scales: { r: { beginAtZero: true } } });
    window._charts = chartsInst;
  } else {
    document.getElementById("report-compare-body").innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-tertiary);padding:32px">Selecciona un período en los filtros globales (ej: Último mes)</td></tr>';
  }
  applyActiveSearch("report-compare-body");
}

function exportReportCSV() {
  const rows = document.querySelectorAll("#report-compare-body tr");
  let csv = "Métrica,Actual,Anterior,Cambio,Tendencia\n";
  rows.forEach(tr => {
    const tds = tr.querySelectorAll("td");
    if (tds.length >= 4) {
      const metrica = tds[0].textContent.trim();
      const actual = tds[1].textContent.trim();
      const anterior = tds[2].textContent.trim();
      const cambio = (tds[3].textContent || "").trim();
      csv += `"${metrica}","${actual}","${anterior}","${cambio}",""\n`;
    }
  });
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "reporte_aura_" + new Date().toISOString().slice(0,10) + ".csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

function setInvView(view) {
  state.invView = view;
  document.querySelectorAll(".table-card-header .toggle-btn").forEach(b => b.classList.toggle("active", b.dataset.invview === view));
  loadInventario();
}

async function loadInventario() {
  const qs = getQS() + (state.invView === "centro" ? "&group=centro" : "");
  const r = await fetch("/api/salon/resources?"+qs);
  const d = await r.json();
  const isGrouped = d.grouped;
  const items = isGrouped ? d.data.flatMap(g => g.resources) : d;
  const totalRecursos = items.length;
  const totalVentas = items.reduce((s, r) => s + r.total_ventas, 0);
  const totalCitas = items.reduce((s, r) => s + r.total_citas, 0);
  const totalHoras = items.reduce((s, r) => s + r.total_horas, 0);
  document.getElementById("inv-stats").innerHTML = `
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon blue"><i class="ph-bold ph-squares-four"></i></div></div><div class="kpi-value">${totalRecursos}</div><div class="kpi-label">Estaciones</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon green"><i class="ph-bold ph-currency-dollar"></i></div></div><div class="kpi-value">${fmtCurrency(totalVentas)}</div><div class="kpi-label">Ventas totales</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon accent"><i class="ph-bold ph-calendar-check"></i></div></div><div class="kpi-value">${totalCitas}</div><div class="kpi-label">Citas totales</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon purple"><i class="ph-bold ph-clock"></i></div></div><div class="kpi-value">${totalHoras.toFixed(0)}h</div><div class="kpi-label">Horas de uso</div></div>
  `;
  clearTableFilter("inventario-body");
  if (isGrouped) {
    document.getElementById("inventario-body").innerHTML = d.data.map(g => {
      const sub = g.resources.map(r => {
        const top = r.staff.slice(0,3).map(s => `${s.nombre} (${s.citas})`).join(", ");
        const ticket = r.total_citas > 0 ? fmtCurrency(r.total_ventas / r.total_citas) : "$0";
        return `<tr><td><strong>${r.recurso}</strong></td><td>${g.centro}</td><td>${r.total_citas}</td><td>${r.total_horas}h</td><td><strong>${fmtCurrency(r.total_ventas)}</strong></td><td>${ticket}</td><td style="color:var(--text-secondary);font-size:12px">${top}</td></tr>`;
      }).join("");
      return `<tr class="group-header"><td colspan="7"><strong>${g.centro}</strong> — Citas: ${g.subtotal_citas} · Horas: ${g.subtotal_horas}h · Ventas: ${fmtCurrency(g.subtotal_ventas)}</td></tr>` + sub;
    }).join("");
  } else {
    document.getElementById("inventario-body").innerHTML = items.map(r => {
      const top = r.staff.slice(0,3).map(s => `${s.nombre} (${s.citas})`).join(", ");
      const ticket = r.total_citas > 0 ? fmtCurrency(r.total_ventas / r.total_citas) : "$0";
      return `<tr><td><strong>${r.recurso}</strong></td><td>${r.centro}</td><td>${r.total_citas}</td><td>${r.total_horas}h</td><td><strong>${fmtCurrency(r.total_ventas)}</strong></td><td>${ticket}</td><td style="color:var(--text-secondary);font-size:12px">${top}</td></tr>`;
    }).join("");
  }
  applyActiveSearch("inventario-body");
}

async function loadConfig() {
  const r = await fetch("/api/config");
  const d = await r.json();
  document.getElementById("config-current").innerHTML = `
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon purple"><i class="ph-bold ph-percent"></i></div></div><div class="kpi-value">${d.comision_porcentaje}%</div><div class="kpi-label">Comisión</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon red"><i class="ph-bold ph-credit-card"></i></div></div><div class="kpi-value">${d.costos_operativos_porcentaje}%</div><div class="kpi-label">Costos operativos</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon orange"><i class="ph-bold ph-users"></i></div></div><div class="kpi-value">${d.nomina_porcentaje}%</div><div class="kpi-label">Nómina</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon blue"><i class="ph-bold ph-trend-up"></i></div></div><div class="kpi-value">${(100 - d.costos_operativos_porcentaje - d.nomina_porcentaje).toFixed(1)}%</div><div class="kpi-label">Margen utilidad</div></div>
  `;
  document.getElementById("cfg-comision").value = d.comision_porcentaje;
  document.getElementById("cfg-costos").value = d.costos_operativos_porcentaje;
  document.getElementById("cfg-nomina").value = d.nomina_porcentaje;
  document.getElementById("config-staff-body").innerHTML = (d.staff || []).map(s => `
    <tr>
      <td><strong>${s.nombre}</strong></td>
      <td>${s.rol || "-"}</td>
      <td>${s.contacto || "-"}</td>
      <td>${s.telefono || "-"}</td>
      <td>${s.rating ? "★".repeat(Math.floor(s.rating)) + (s.rating%1>=0.5?"½":"") + "☆".repeat(5-Math.ceil(s.rating)) : "-"}</td>
      <td><span class="badge ${s.permiso === 'Alto' ? 'badge-red' : s.permiso === 'Medio' ? 'badge-yellow' : 'badge-green'}">${s.permiso || "-"}</span></td>
    </tr>
  `).join("");
}

async function saveConfig() {
  const body = {
    comision_porcentaje: parseFloat(document.getElementById("cfg-comision").value) || 10,
    costos_operativos_porcentaje: parseFloat(document.getElementById("cfg-costos").value) || 30,
    nomina_porcentaje: parseFloat(document.getElementById("cfg-nomina").value) || 22.5
  };
  await fetch("/api/config", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  loadConfig();
}

async function loadCancelaciones() {
  const r = await fetch("/api/cancellations?"+getQS());
  const d = await r.json();
  const tot = d.length;
  const cancelSum = d.reduce((s, r) => s + r.canceladas, 0);
  const lostSum = d.reduce((s, r) => s + r.ingresos_perdidos, 0);
  const lucroSum = d.reduce((s, r) => s + r.lucro_cesante, 0);
  document.getElementById("cancel-kpis").innerHTML = `
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon red"><i class="ph-bold ph-x-circle"></i></div></div><div class="kpi-value">${cancelSum}</div><div class="kpi-label">Cancelaciones totales</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon orange"><i class="ph-bold ph-currency-dollar"></i></div></div><div class="kpi-value">${fmtCurrency(lostSum)}</div><div class="kpi-label">Ingresos perdidos</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon purple"><i class="ph-bold ph-trend-down"></i></div></div><div class="kpi-value">${fmtCurrency(lucroSum)}</div><div class="kpi-label">Lucro cesante est.</div></div>
    <div class="kpi-card"><div class="kpi-header"><div class="kpi-icon blue"><i class="ph-bold ph-users"></i></div></div><div class="kpi-value">${tot}</div><div class="kpi-label">Empleadas</div></div>
  `;
  clearTableFilter("cancel-body");
  document.getElementById("cancel-body").innerHTML = d.map(r => `
    <tr>
      <td><strong>${r.miembro_equipo}</strong> ${r.es_real ? '<span class="badge badge-green">Staff</span>' : '<span class="badge badge-gray">Ex</span>'}</td>
      <td>${r.completadas}</td>
      <td>${r.canceladas}</td>
      <td>${r.total}</td>
      <td><span class="badge ${r.cancel_rate > 20 ? 'badge-red' : r.cancel_rate > 12 ? 'badge-yellow' : 'badge-green'}">${r.cancel_rate}%</span></td>
      <td><strong>${fmtCurrency(r.ingresos_completadas)}</strong></td>
      <td style="color:var(--red)">${fmtCurrency(r.ingresos_perdidos)}</td>
      <td style="color:var(--orange)">${fmtCurrency(r.lucro_cesante)}</td>
    </tr>
  `).join("");
  applyActiveSearch("cancel-body");
  const top15 = d.slice(0, 15);
  const chartsInst = window._charts || {};
  if (chartsInst.cancelRate) chartsInst.cancelRate.destroy();
  if (chartsInst.cancelLoss) chartsInst.cancelLoss.destroy();
  chartsInst.cancelRate = mkChart("chart-cancel-rate", "bar", {
    labels: top15.map(r => r.miembro_equipo.replace(/^(EX-..-.).*/, "$1")),
    datasets: [{ label: "% Cancelación", data: top15.map(r => r.cancel_rate), backgroundColor: "rgba(239,68,68,0.7)", borderRadius: 4 }]
  }, { indexAxis: "y", plugins: { legend: { display: false }, datalabels: { display: true, color: "#475569", font: { size: 9, weight: "bold" }, formatter: v => v + "%", anchor: "end", align: "end", offset: 2 } }, scales: { x: { max: 100, title: { display: true, text: "%" } } } });
  chartsInst.cancelLoss = mkChart("chart-cancel-loss", "bar", {
    labels: top15.map(r => r.miembro_equipo.replace(/^(EX-..-.).*/, "$1")),
    datasets: [{ label: "Ingresos perdidos", data: top15.map(r => r.ingresos_perdidos), backgroundColor: "rgba(249,115,22,0.7)", borderRadius: 4 }]
  }, { indexAxis: "y", plugins: { legend: { display: false }, datalabels: { display: true, color: "#475569", font: { size: 9, weight: "bold" }, formatter: v => "$" + v.toLocaleString(), anchor: "end", align: "end", offset: 2 } }, scales: { x: { title: { display: true, text: "$" } } } });
  window._charts = chartsInst;
}

// ====== PAGE DATA DISPATCH ======
function loadPageData(page) {
  switch(page) {
    case "dashboard": Promise.all([loadKPI(), loadCharts(), loadTable(), loadStaffTable()]); break;
    case "citas": loadCitas(); break;
    case "clientes": loadClientes(); break;
    case "staff": loadStaffProfiles(); loadCancelaciones(); break;
    case "salon": loadSalon(); break;
    case "sucursales": loadSucursales(); break;
    case "ventas": loadVentas(); break;
    case "comisiones": loadComisiones(); break;
    case "rentabilidad": loadRentabilidad(); break;
    case "reportes": loadReportes(); break;
    case "config": loadConfig(); break;
    case "inventario": loadInventario(); break;
  }
}

// ====== INIT ======
document.addEventListener("DOMContentLoaded", async () => {
  setThemePreference(localStorage.getItem("aura-theme") || "system", false);
  document.querySelectorAll("[data-theme-option]").forEach(button => {
    button.addEventListener("click", () => setThemePreference(button.dataset.themeOption));
  });
  await loadFilters();
  const p = new URLSearchParams(location.search);
  ["year","month","categoria","centro","staff","periodo"].forEach(k => {
    if (p.has(k)) { state[k] = p.get(k); const el = document.getElementById("filter-"+k); if(el) el.value = state[k]; }
  });
  loadPageData("dashboard");
  document.querySelectorAll("#global-filters .filter-select").forEach(el => {
    el.addEventListener("change", () => {
      ["year","month","categoria","centro","staff","periodo"].forEach(k => { state[k] = document.getElementById("filter-"+k).value; });
      history.replaceState(null, "", "?" + getQS());
      loadPageData(state.currentPage);
    });
  });
  document.getElementById("staff-branch-filter")?.addEventListener("change", () => loadStaffBranch());
  document.getElementById("staff-tipo-filter")?.addEventListener("change", () => loadStaffBranch());
  document.querySelector(".hamburger-btn")?.addEventListener("click", toggleSidebar);
  document.getElementById("sidebar-overlay")?.addEventListener("click", toggleSidebar);
  applySidebarState();
  window.addEventListener("resize", () => {
    if (window.innerWidth <= 768) {
      sidebarCollapsed = false;
      document.getElementById("sidebar").classList.remove("collapsed");
      applySidebarState();
    } else {
      applySidebarState();
    }
  });
});

// ====== ESC KEY TO CLOSE MODALS ======
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    const expand = document.getElementById("chart-expand");
    if (expand && expand.style.display === "flex") {
      closeExpandChart();
      return;
    }
    const modal = document.getElementById("modal-cita");
    if (modal && modal.style.display !== "none") {
      closeModal();
      return;
    }
    const chat = document.getElementById("chat-panel");
    if (chat && chat.classList.contains("open")) {
      toggleChat();
      return;
    }
  }
});

themeMedia.addEventListener("change", () => {
  if ((localStorage.getItem("aura-theme") || "system") === "system") {
    setThemePreference("system");
  }
});

// ====== SIDEBAR TOGGLE ======
let sidebarCollapsed = false;
function applySidebarState() {
  const s = document.getElementById("sidebar");
  const m = document.querySelector(".main");
  if (sidebarCollapsed) {
    s.style.setProperty("width", "64px", "important");
    if (m) m.style.setProperty("margin-left", "64px", "important");
  } else {
    s.style.removeProperty("width");
    if (m) m.style.removeProperty("margin-left");
  }
}
function toggleSidebar() {
  const s = document.getElementById("sidebar");
  const o = document.getElementById("sidebar-overlay");
  if (!s) return;
  const wasOpen = s.classList.contains("open");
  s.classList.toggle("open");
  if (o) o.classList.toggle("show");
  if (!wasOpen) {
    sidebarCollapsed = false;
    s.classList.remove("collapsed");
    applySidebarState();
  }
}
function toggleCollapse() {
  if (window.innerWidth <= 768) { toggleSidebar(); return; }
  sidebarCollapsed = !sidebarCollapsed;
  document.getElementById("sidebar").classList.toggle("collapsed");
  document.getElementById("sidebar").classList.remove("open");
  applySidebarState();
}
document.querySelectorAll(".sidebar .nav-item[data-page]").forEach(el => {
  el.addEventListener("click", () => { if (window.innerWidth <= 768) toggleSidebar(); });
});

// ====== MODAL: Nueva Cita ======
async function openModal() {
  const [filters, services] = await Promise.all([
    fetch("/api/filters").then(r => r.json()),
    fetch("/api/services/all?"+getQS()).then(r => r.json())
  ]);
  const selServ = document.getElementById("cita-servicio");
  selServ.innerHTML = '<option value="">Seleccionar...</option>' + services.map(s => `<option value="${s.servicio}">${s.servicio}</option>`).join("");
  const selStaff = document.getElementById("cita-staff");
  selStaff.innerHTML = '<option value="">Seleccionar...</option>' + filters.staff.map(s => `<option value="${s}">${s}</option>`).join("");
  const selCentro = document.getElementById("cita-centro");
  selCentro.innerHTML = '<option value="">Seleccionar...</option>' + filters.centros.map(c => `<option value="${c}">${c}</option>`).join("");
  document.getElementById("cita-fecha").value = new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  document.getElementById("cita-hora").value = "10:00";
  document.getElementById("cita-cliente").value = "";
  document.getElementById("cita-notas").value = "";
  document.getElementById("modal-cita").style.display = "flex";
}

function closeModal() {
  document.getElementById("modal-cita").style.display = "none";
}

async function submitCita() {
  const data = {
    cliente: document.getElementById("cita-cliente").value.trim(),
    servicio: document.getElementById("cita-servicio").value,
    staff: document.getElementById("cita-staff").value,
    centro: document.getElementById("cita-centro").value,
    fecha: document.getElementById("cita-fecha").value,
    hora: document.getElementById("cita-hora").value,
    notas: document.getElementById("cita-notas").value.trim()
  };
  if (!data.cliente || !data.servicio || !data.staff || !data.centro) {
    alert("Completa todos los campos obligatorios");
    return;
  }
  const r = await fetch("/api/appointments/create", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  const res = await r.json();
  if (res.ok) {
    closeModal();
    if (state.currentPage === "citas") loadCitas();
  }
}

// ====== EXPAND CHART ======
function findChartInstance(canvasId) {
  for (const k of Object.keys(state.charts)) {
    const c = state.charts[k];
    if (c && c.canvas && c.canvas.id === canvasId) return c;
  }
  if (window._charts) {
    for (const c of Object.values(window._charts)) {
      if (c && c.canvas && c.canvas.id === canvasId) return c;
    }
  }
  return null;
}

function expandChart(canvasId) {
  const overlay = document.getElementById("chart-expand");
  const container = overlay.querySelector(".chart-expand-container");

  const chart = findChartInstance(canvasId);
  if (!chart) return;

  if (window._expandedChart instanceof Chart) {
    window._expandedChart.destroy();
    window._expandedChart = null;
  }

  overlay.style.display = "flex";
  // Preservar boton X: remover solo el canvas anterior, crear nuevo
  const oldCanvas = container.querySelector("#chart-expand-canvas");
  if (oldCanvas) oldCanvas.remove();
  const newCanvas = document.createElement("canvas");
  newCanvas.id = "chart-expand-canvas";
  newCanvas.style.cssText = "width:100%;height:100%";
  container.appendChild(newCanvas);

  const ctx = newCanvas.getContext("2d");
  const orig = chart.data;

  const data = {
    labels: JSON.parse(JSON.stringify(orig.labels)),
    datasets: orig.datasets.map(ds => ({
      label: ds.label,
      data: JSON.parse(JSON.stringify(ds.data)),
      backgroundColor: ds.backgroundColor,
      borderColor: ds.borderColor,
      borderWidth: ds.borderWidth,
      borderRadius: ds.borderRadius,
      fill: ds.fill,
      tension: ds.tension,
      pointRadius: ds.pointRadius,
      pointBackgroundColor: ds.pointBackgroundColor
    }))
  };

  const opts = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: data.datasets.length > 1 ? { position: "top", labels: { boxWidth: 12, font: { size: 11 } } } : { display: false },
      tooltip: { enabled: true },
      datalabels: { display: false }
    }
  };

  if (chart.config.type !== "doughnut" && chart.config.type !== "pie") {
    opts.scales = {
      x: { grid: { display: false }, ticks: { font: { size: 11 }, color: "#94a3b8" } },
      y: { grid: { color: "#f1f5f9" }, ticks: { font: { size: 11 }, color: "#94a3b8" }, beginAtZero: true }
    };
    if (chart.config.type === "bar" && chart.options?.indexAxis === "y") {
      opts.indexAxis = "y";
      opts.scales = {
        y: { grid: { display: false }, ticks: { font: { size: 10 }, color: "#94a3b8" } },
        x: { grid: { color: "#f1f5f9" }, ticks: { font: { size: 10 }, color: "#94a3b8" }, beginAtZero: true }
      };
    }
  } else {
    opts.cutout = "50%";
  }

  window._expandedChart = new Chart(ctx, {
    type: chart.config.type,
    data: data,
    options: opts,
    plugins: [ChartDataLabels]
  });
}

function closeExpandChart() {
  if (window._expandedChart instanceof Chart) {
    window._expandedChart.destroy();
  }
  window._expandedChart = null;
  document.getElementById("chart-expand").style.display = "none";
}

document.addEventListener("click", e => {
  const card = e.target.closest(".chart-card");
  if (card && !e.target.closest("button,.chart-toggle,.chart-card-header,.toggle-btn,.btn,.btn-primary")) {
    const canvas = card.querySelector("canvas");
    if (canvas) expandChart(canvas.id);
  }
});

// ====== SORTABLE TABLES (event delegation) ======
function parseSortValue(v) {
  const t = v.trim();
  if (t === "" || t === "—" || t === "-") return -Infinity;
  const clean = t.replace(/[$,%]/g, "").replace(/,/g, "");
  if (/^-?\d+(\.\d+)?h$/.test(clean)) return parseFloat(clean);
  if (/^-?\d+(\.\d+)?\s*min$/.test(clean)) return parseFloat(clean);
  const num = parseFloat(clean);
  if (!isNaN(num)) return num;
  return t.toLowerCase();
}

function detectColType(rows, idx) {
  const vals = [];
  for (const tr of rows) {
    if (tr.classList.contains("group-header")) continue;
    const cell = tr.children[idx];
    if (!cell) continue;
    const raw = cell.textContent.trim();
    if (raw === "" || raw === "—" || raw === "-") continue;
    vals.push(raw);
  }
  if (vals.length === 0) return "text";
  const clean = vals.map(v => v.replace(/[$,%]/g, "").replace(/,/g, ""));
  const numCount = clean.filter(v => /^-?\d+(\.\d+)?(h| min)?$/.test(v.trim()) || (!isNaN(parseFloat(v.trim())) && v.trim() !== "")).length;
  return numCount >= vals.length * 0.6 ? "number" : "text";
}

document.addEventListener("click", function(e) {
  const th = e.target.closest("table[data-sortable] thead th");
  if (!th) return;
  const table = th.closest("table");
  const tbody = table.querySelector("tbody");
  if (!tbody) return;
  const idx = Array.from(th.parentElement.children).indexOf(th);
  const dir = th.dataset.sort === "asc" ? "desc" : "asc";
  th.parentElement.querySelectorAll("th").forEach(h => { h.dataset.sort = ""; h.innerHTML = h.innerHTML.replace(/ [▲▼]$/, ""); });
  th.dataset.sort = dir;
  th.innerHTML += dir === "asc" ? " ▲" : " ▼";
  const rows = Array.from(tbody.querySelectorAll("tr"));
  if (rows.length === 0) return;
  const colType = detectColType(rows, idx);
  rows.sort((a, b) => {
    if (a.classList.contains("group-header")) return dir === "asc" ? -1 : 1;
    if (b.classList.contains("group-header")) return dir === "asc" ? 1 : -1;
    const va = parseSortValue(a.children[idx]?.textContent || "");
    const vb = parseSortValue(b.children[idx]?.textContent || "");
    if (colType === "number" && typeof va === "number" && typeof vb === "number") {
      return dir === "asc" ? va - vb : vb - va;
    }
    return dir === "asc" ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
  });
  rows.forEach(tr => tbody.appendChild(tr));
});

// ====== TABLE SEARCH FILTER ======
const _tableOriginalData = {};
const _cardOriginalData = {};

function clearTableFilter(tbodyId) {
  delete _tableOriginalData[tbodyId];
}

function applyActiveSearch(tbodyId) {
  const searchInput = document.querySelector(`#${tbodyId}`)?.closest(".table-card")?.querySelector(".table-search-input");
  if (searchInput && searchInput.value) {
    filterTable(tbodyId, searchInput.value);
  }
}

function filterCards(gridId, query) {
  const grid = document.getElementById(gridId);
  if (!grid) return;
  const q = query.toLowerCase().trim();

  if (!_cardOriginalData[gridId]) {
    _cardOriginalData[gridId] = grid.innerHTML;
  }

  if (!q) {
    grid.innerHTML = _cardOriginalData[gridId];
    return;
  }

  const temp = document.createElement("div");
  temp.innerHTML = _cardOriginalData[gridId];
  const cards = temp.querySelectorAll(".staff-card");
  let visible = 0;

  cards.forEach(card => {
    const text = card.textContent.toLowerCase();
    if (text.includes(q)) {
      grid.appendChild(card);
      visible++;
    }
  });

  if (visible === 0) {
    grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:60px 0;color:var(--text-tertiary)">No se encontraron resultados</div>';
  }
}

function filterTable(tbodyId, query) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  const q = query.toLowerCase().trim();

  // Guardar datos originales si no existen
  if (!_tableOriginalData[tbodyId]) {
    _tableOriginalData[tbodyId] = tbody.innerHTML;
  }

  // Si la búsqueda está vacía, restaurar todo
  if (!q) {
    tbody.innerHTML = _tableOriginalData[tbodyId];
    return;
  }

  // Filtrar filas
  const temp = document.createElement("tbody");
  temp.innerHTML = _tableOriginalData[tbodyId];
  const rows = temp.querySelectorAll("tr");
  let visible = 0;

  tbody.innerHTML = ""; // Limpiar antes de agregar filtradas

  rows.forEach(row => {
    const text = row.textContent.toLowerCase();
    if (text.includes(q)) {
      tbody.appendChild(row);
      visible++;
    }
  });

  // Mostrar mensaje si no hay resultados
  if (visible === 0) {
    const colCount = temp.querySelector("tr")?.children.length || 1;
    tbody.innerHTML = `<tr><td colspan="${colCount}" style="text-align:center;color:var(--text-tertiary);padding:32px">No se encontraron resultados</td></tr>`;
  }
}


// ====== CHATBOT ======
let chatOpen = false;
let chatLoading = false;

function toggleChat() {
  chatOpen = !chatOpen;
  const panel = document.getElementById("chat-panel");
  const badge = document.getElementById("chat-badge");
  panel.classList.toggle("open", chatOpen);
  if (chatOpen && badge) badge.style.display = "none";
}

function addChatMsg(text, isUser) {
  const container = document.getElementById("chat-messages");
  const div = document.createElement("div");
  div.className = `chat-msg ${isUser ? "user" : "bot"}`;
  const time = new Date().toLocaleTimeString("es-MX", {hour:"2-digit",minute:"2-digit"});
  div.innerHTML = `<div class="chat-bubble ${isUser ? "user" : "bot"}">${escapeHtml(text)}<div class="chat-meta">${time}</div></div>`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function addTyping() {
  const container = document.getElementById("chat-messages");
  const div = document.createElement("div");
  div.className = "chat-msg bot";
  div.id = "chat-typing";
  div.innerHTML = `<div class="chat-bubble bot"><div class="chat-typing"><span></span><span></span><span></span></div></div>`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function removeTyping() {
  const el = document.getElementById("chat-typing");
  if (el) el.remove();
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML.replace(/\n/g, "<br>");
}

async function sendChat() {
  const input = document.getElementById("chat-input");
  const btn = document.querySelector(".chat-send");
  const msg = input.value.trim();
  if (!msg || chatLoading) return;

  chatLoading = true;
  btn.disabled = true;
  input.value = "";
  addChatMsg(msg, true);
  addTyping();

  try {
    const r = await fetch("/api/chat", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({mensaje: msg})
    });
    const d = await r.json();
    removeTyping();
    if (r.status === 429) {
      addChatMsg("⏳ " + d.respuesta, false);
    } else {
      addChatMsg(d.respuesta, false);
    }
  } catch (e) {
    removeTyping();
    addChatMsg("Ups, algo salió mal. Intenta de nuevo en un momento. ⚠️", false);
  } finally {
    chatLoading = false;
    btn.disabled = false;
    input.focus();
  }
}
