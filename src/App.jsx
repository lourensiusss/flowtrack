import { useState, useEffect, useMemo } from "react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Plus, TrendingUp, TrendingDown, Wallet, Filter, X, ChevronDown, ArrowUpRight, ArrowDownRight, Settings, CheckCircle, AlertCircle, Loader } from "lucide-react";

const APPS_SCRIPT_URL = "https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec"; // Ganti dengan URL Apps Script Anda

const CATEGORIES_INCOME = ["Gaji", "Freelance", "Investasi", "Bonus", "Lainnya"];
const CATEGORIES_EXPENSE = ["Makanan", "Transport", "Belanja", "Tagihan", "Hiburan", "Kesehatan", "Pendidikan", "Lainnya"];

const INITIAL_DATA = [
  { id: 1, date: "2025-01-05", type: "income", category: "Gaji", amount: 8500000, note: "Gaji Januari" },
  { id: 2, date: "2025-01-08", type: "expense", category: "Makanan", amount: 350000, note: "Grocery bulanan" },
  { id: 3, date: "2025-01-12", type: "expense", category: "Transport", amount: 200000, note: "Bensin & parkir" },
  { id: 4, date: "2025-01-15", type: "income", category: "Freelance", amount: 1500000, note: "Project desain" },
  { id: 5, date: "2025-01-20", type: "expense", category: "Tagihan", amount: 450000, note: "Listrik & internet" },
  { id: 6, date: "2025-01-25", type: "expense", category: "Hiburan", amount: 180000, note: "Streaming & game" },
  { id: 7, date: "2025-02-05", type: "income", category: "Gaji", amount: 8500000, note: "Gaji Februari" },
  { id: 8, date: "2025-02-10", type: "expense", category: "Makanan", amount: 420000, note: "Makan luar" },
  { id: 9, date: "2025-02-14", type: "expense", category: "Belanja", amount: 650000, note: "Baju & sepatu" },
  { id: 10, date: "2025-02-20", type: "income", category: "Investasi", amount: 320000, note: "Dividen saham" },
  { id: 11, date: "2025-03-05", type: "income", category: "Gaji", amount: 8500000, note: "Gaji Maret" },
  { id: 12, date: "2025-03-08", type: "expense", category: "Kesehatan", amount: 280000, note: "Vitamin & obat" },
  { id: 13, date: "2025-03-15", type: "income", category: "Bonus", amount: 2000000, note: "Bonus proyek" },
  { id: 14, date: "2025-03-22", type: "expense", category: "Pendidikan", amount: 500000, note: "Kursus online" },
];

const formatRupiah = (val) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(val);
const formatShort = (val) => val >= 1000000 ? `${(val/1000000).toFixed(1)}jt` : val >= 1000 ? `${(val/1000).toFixed(0)}rb` : val;

const MONTHS = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const MONTHS_FULL = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];

export default function CashflowApp() {
  const [transactions, setTransactions] = useState(INITIAL_DATA);
  const [showForm, setShowForm] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth());
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [filterType, setFilterType] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [syncStatus, setSyncStatus] = useState(null); // null | 'loading' | 'success' | 'error'
  const [form, setForm] = useState({ date: new Date().toISOString().split("T")[0], type: "expense", category: "Makanan", amount: "", note: "" });
  const [scriptUrl, setScriptUrl] = useState(APPS_SCRIPT_URL);
  const [showSettings, setShowSettings] = useState(false);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const d = new Date(t.date);
      const matchMonth = d.getMonth() === filterMonth && d.getFullYear() === filterYear;
      const matchType = filterType === "all" || t.type === filterType;
      const matchCat = filterCategory === "all" || t.category === filterCategory;
      return matchMonth && matchType && matchCat;
    });
  }, [transactions, filterMonth, filterYear, filterType, filterCategory]);

  const totalIncome = useMemo(() => filteredTransactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0), [filteredTransactions]);
  const totalExpense = useMemo(() => filteredTransactions.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0), [filteredTransactions]);
  const balance = totalIncome - totalExpense;
  const savingRate = totalIncome > 0 ? ((balance / totalIncome) * 100).toFixed(1) : 0;

  const monthlyChartData = useMemo(() => {
    const months = {};
    transactions.forEach(t => {
      const d = new Date(t.date);
      if (d.getFullYear() === filterYear) {
        const key = d.getMonth();
        if (!months[key]) months[key] = { month: MONTHS[key], income: 0, expense: 0 };
        if (t.type === "income") months[key].income += t.amount;
        else months[key].expense += t.amount;
      }
    });
    return Object.entries(months).sort((a,b) => a[0]-b[0]).map(([,v]) => v);
  }, [transactions, filterYear]);

  const categoryData = useMemo(() => {
    const cats = {};
    filteredTransactions.filter(t => t.type === "expense").forEach(t => {
      cats[t.category] = (cats[t.category] || 0) + t.amount;
    });
    return Object.entries(cats).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value);
  }, [filteredTransactions]);

  const COLORS = ["#FF6B6B","#FFB347","#4ECDC4","#45B7D1","#96CEB4","#DDA0DD","#98D8C8","#F7DC6F"];

  const handleAddTransaction = async () => {
    if (!form.amount || !form.date) return;
    const newTx = { ...form, id: Date.now(), amount: parseInt(form.amount) };
    setTransactions(prev => [newTx, ...prev]);
    
    // Sync ke Google Sheets
    if (scriptUrl && scriptUrl !== APPS_SCRIPT_URL) {
      setSyncStatus("loading");
      try {
        await fetch(scriptUrl, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "addTransaction", data: newTx })
        });
        setSyncStatus("success");
        setTimeout(() => setSyncStatus(null), 3000);
      } catch {
        setSyncStatus("error");
        setTimeout(() => setSyncStatus(null), 3000);
      }
    }
    
    setForm({ date: new Date().toISOString().split("T")[0], type: "expense", category: "Makanan", amount: "", note: "" });
    setShowForm(false);
  };

  const allCategories = [...new Set(transactions.map(t => t.category))];

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: "#0A0A0F", minHeight: "100vh", color: "#E8E8F0" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Syne:wght@600;700;800&display=swap" rel="stylesheet" />
      
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; } 
        ::-webkit-scrollbar-track { background: #111; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 2px; }
        .card { background: #13131A; border: 1px solid #1E1E2E; border-radius: 16px; }
        .glass { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); backdrop-filter: blur(10px); }
        .btn-primary { background: linear-gradient(135deg, #7C3AED, #A855F7); color: white; border: none; border-radius: 12px; padding: 12px 24px; font-family: inherit; font-weight: 600; cursor: pointer; transition: all 0.2s; }
        .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 8px 25px rgba(124,58,237,0.4); }
        .btn-ghost { background: transparent; border: 1px solid #2A2A3E; color: #888; border-radius: 10px; padding: 8px 16px; font-family: inherit; cursor: pointer; transition: all 0.2s; font-size: 13px; }
        .btn-ghost:hover { border-color: #7C3AED; color: #A855F7; }
        .tab { padding: 8px 20px; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 500; transition: all 0.2s; border: none; background: transparent; color: #666; font-family: inherit; }
        .tab.active { background: #1E1E2E; color: #E8E8F0; }
        .input { background: #0D0D14; border: 1px solid #2A2A3E; border-radius: 10px; padding: 10px 14px; color: #E8E8F0; font-family: inherit; font-size: 14px; width: 100%; outline: none; transition: border-color 0.2s; }
        .input:focus { border-color: #7C3AED; }
        .badge-income { background: rgba(74,222,128,0.12); color: #4ADE80; border-radius: 6px; padding: 2px 10px; font-size: 12px; font-weight: 600; }
        .badge-expense { background: rgba(248,113,113,0.12); color: #F87171; border-radius: 6px; padding: 2px 10px; font-size: 12px; font-weight: 600; }
        @keyframes slideUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
        .animate-slide { animation: slideUp 0.3s ease forwards; }
        .metric-card:hover { transform: translateY(-2px); transition: transform 0.2s; }
        select option { background: #1E1E2E; }
      `}</style>

      {/* Header */}
      <header style={{ padding: "20px 24px", borderBottom: "1px solid #1E1E2E", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, background: "#0A0A0F", zIndex: 100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#7C3AED,#A855F7)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Wallet size={18} />
          </div>
          <div>
            <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 18, letterSpacing: "-0.5px" }}>FlowTrack</div>
            <div style={{ fontSize: 11, color: "#555", marginTop: -2 }}>Laporan Cashflow Pribadi</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {syncStatus === "loading" && <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#888" }}><Loader size={14} style={{ animation: "spin 1s linear infinite" }} /> Syncing...</div>}
          {syncStatus === "success" && <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#4ADE80" }}><CheckCircle size={14} /> Tersimpan ke Sheets</div>}
          {syncStatus === "error" && <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#F87171" }}><AlertCircle size={14} /> Sync gagal</div>}
          <button className="btn-ghost" onClick={() => setShowSettings(!showSettings)} style={{ padding: "8px 10px" }}>
            <Settings size={16} />
          </button>
          <button className="btn-primary" onClick={() => setShowForm(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 18px" }}>
            <Plus size={16} /> Tambah
          </button>
        </div>
      </header>

      {/* Settings Panel */}
      {showSettings && (
        <div style={{ margin: "0 24px", padding: "16px 20px", background: "#13131A", border: "1px solid #1E1E2E", borderTop: "none", borderRadius: "0 0 12px 12px", animation: "slideUp 0.2s ease" }}>
          <div style={{ fontSize: 13, color: "#888", marginBottom: 8 }}>Google Apps Script URL</div>
          <div style={{ display: "flex", gap: 10 }}>
            <input className="input" value={scriptUrl} onChange={e => setScriptUrl(e.target.value)} placeholder="https://script.google.com/macros/s/..." />
            <button className="btn-primary" onClick={() => setShowSettings(false)} style={{ whiteSpace: "nowrap", padding: "10px 16px", fontSize: 13 }}>Simpan</button>
          </div>
          <div style={{ fontSize: 11, color: "#555", marginTop: 6 }}>Masukkan URL dari Google Apps Script yang sudah di-deploy sebagai Web App</div>
        </div>
      )}

      <main style={{ maxWidth: 1100, margin: "0 auto", padding: "24px" }}>
        
        {/* Month/Year Filter */}
        <div style={{ display: "flex", gap: 10, marginBottom: 24, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 4, background: "#13131A", padding: 4, borderRadius: 10, border: "1px solid #1E1E2E" }}>
            {MONTHS.map((m, i) => (
              <button key={m} className="tab" style={{ padding: "6px 14px", fontSize: 13 }} onClick={() => setFilterMonth(i)}
                data-active={filterMonth === i ? "true" : undefined}
                className={`tab ${filterMonth === i ? "active" : ""}`}>{m}</button>
            ))}
          </div>
          <select className="input" value={filterYear} onChange={e => setFilterYear(+e.target.value)} style={{ width: "auto", padding: "8px 12px" }}>
            {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        {/* Metric Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 24 }}>
          {[
            { label: "Total Pemasukan", value: totalIncome, icon: <ArrowUpRight size={18} />, color: "#4ADE80", bg: "rgba(74,222,128,0.08)" },
            { label: "Total Pengeluaran", value: totalExpense, icon: <ArrowDownRight size={18} />, color: "#F87171", bg: "rgba(248,113,113,0.08)" },
            { label: "Saldo Bersih", value: balance, icon: <Wallet size={18} />, color: balance >= 0 ? "#60A5FA" : "#F87171", bg: balance >= 0 ? "rgba(96,165,250,0.08)" : "rgba(248,113,113,0.08)" },
            { label: "Tingkat Tabungan", value: `${savingRate}%`, icon: <TrendingUp size={18} />, color: "#A78BFA", bg: "rgba(167,139,250,0.08)", isPercent: true },
          ].map((m, i) => (
            <div key={i} className="card metric-card" style={{ padding: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontSize: 12, color: "#666", marginBottom: 8, fontWeight: 500 }}>{m.label}</div>
                  <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "'Syne', sans-serif", color: m.color }}>
                    {m.isPercent ? m.value : formatShort(Math.abs(m.value))}
                    {!m.isPercent && <span style={{ fontSize: 12, color: "#555", marginLeft: 4 }}>IDR</span>}
                  </div>
                  {!m.isPercent && <div style={{ fontSize: 11, color: "#444", marginTop: 2 }}>{formatRupiah(m.value)}</div>}
                </div>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: m.bg, display: "flex", alignItems: "center", justifyContent: "center", color: m.color }}>
                  {m.icon}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: "flex", gap: 4, marginBottom: 20, background: "#13131A", padding: 4, borderRadius: 10, border: "1px solid #1E1E2E", width: "fit-content" }}>
          {["dashboard", "transaksi", "laporan"].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} className={`tab ${activeTab === tab ? "active" : ""}`} style={{ textTransform: "capitalize" }}>{tab}</button>
          ))}
        </div>

        {/* DASHBOARD TAB */}
        {activeTab === "dashboard" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16, marginBottom: 16 }}>
              
              {/* Area Chart */}
              <div className="card" style={{ padding: 20 }}>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Tren Cashflow {filterYear}</div>
                <div style={{ fontSize: 12, color: "#555", marginBottom: 20 }}>Pemasukan vs Pengeluaran per bulan</div>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={monthlyChartData}>
                    <defs>
                      <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4ADE80" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#4ADE80" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F87171" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#F87171" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E1E2E" />
                    <XAxis dataKey="month" tick={{ fill: "#555", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={formatShort} tick={{ fill: "#555", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v) => formatRupiah(v)} contentStyle={{ background: "#1E1E2E", border: "1px solid #2A2A3E", borderRadius: 8, fontSize: 13 }} />
                    <Area type="monotone" dataKey="income" stroke="#4ADE80" strokeWidth={2} fill="url(#incomeGrad)" name="Pemasukan" />
                    <Area type="monotone" dataKey="expense" stroke="#F87171" strokeWidth={2} fill="url(#expenseGrad)" name="Pengeluaran" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Pie Chart */}
              <div className="card" style={{ padding: 20 }}>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Kategori Pengeluaran</div>
                <div style={{ fontSize: 12, color: "#555", marginBottom: 10 }}>{MONTHS_FULL[filterMonth]} {filterYear}</div>
                {categoryData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={160}>
                      <PieChart>
                        <Pie data={categoryData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                          {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v) => formatRupiah(v)} contentStyle={{ background: "#1E1E2E", border: "1px solid #2A2A3E", borderRadius: 8, fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
                      {categoryData.slice(0, 4).map((c, i) => (
                        <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                            <div style={{ width: 8, height: 8, borderRadius: 2, background: COLORS[i % COLORS.length] }} />
                            {c.name}
                          </div>
                          <div style={{ fontSize: 12, color: "#888" }}>{formatShort(c.value)}</div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", color: "#444", fontSize: 13 }}>Belum ada data pengeluaran</div>
                )}
              </div>
            </div>

            {/* Recent Transactions */}
            <div className="card" style={{ padding: 20 }}>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Transaksi Terkini</div>
              {filteredTransactions.slice(0, 5).map((t, i) => (
                <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: i < 4 ? "1px solid #1E1E2E" : "none" }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: t.type === "income" ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {t.type === "income" ? <ArrowUpRight size={16} color="#4ADE80" /> : <ArrowDownRight size={16} color="#F87171" />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{t.note}</div>
                    <div style={{ fontSize: 12, color: "#555", marginTop: 2 }}>{t.category} • {t.date}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: t.type === "income" ? "#4ADE80" : "#F87171" }}>
                      {t.type === "income" ? "+" : "-"}{formatRupiah(t.amount)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TRANSAKSI TAB */}
        {activeTab === "transaksi" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            {/* Filter Bar */}
            <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
              {["all", "income", "expense"].map(t => (
                <button key={t} onClick={() => setFilterType(t)} className="btn-ghost"
                  style={{ borderColor: filterType === t ? "#7C3AED" : "#2A2A3E", color: filterType === t ? "#A855F7" : "#666", fontSize: 13 }}>
                  {t === "all" ? "Semua" : t === "income" ? "Pemasukan" : "Pengeluaran"}
                </button>
              ))}
              <select className="input" value={filterCategory} onChange={e => setFilterCategory(e.target.value)} style={{ width: "auto", padding: "8px 12px", fontSize: 13 }}>
                <option value="all">Semua Kategori</option>
                {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* Transaction List */}
            <div className="card">
              {filteredTransactions.length === 0 ? (
                <div style={{ padding: 40, textAlign: "center", color: "#444" }}>
                  <Wallet size={40} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
                  <div>Belum ada transaksi untuk periode ini</div>
                </div>
              ) : filteredTransactions.map((t, i) => (
                <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 20px", borderBottom: i < filteredTransactions.length - 1 ? "1px solid #1A1A26" : "none" }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: t.type === "income" ? "rgba(74,222,128,0.1)" : "rgba(248,113,113,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {t.type === "income" ? <TrendingUp size={16} color="#4ADE80" /> : <TrendingDown size={16} color="#F87171" />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.note || "—"}</div>
                    <div style={{ fontSize: 12, color: "#555", marginTop: 2 }}>{t.date}</div>
                  </div>
                  <span className={t.type === "income" ? "badge-income" : "badge-expense"}>{t.category}</span>
                  <div style={{ fontSize: 14, fontWeight: 600, color: t.type === "income" ? "#4ADE80" : "#F87171", minWidth: 120, textAlign: "right" }}>
                    {t.type === "income" ? "+" : "-"}{formatRupiah(t.amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LAPORAN TAB */}
        {activeTab === "laporan" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              
              {/* Bar Chart */}
              <div className="card" style={{ padding: 20 }}>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Perbandingan Bulanan</div>
                <div style={{ fontSize: 12, color: "#555", marginBottom: 16 }}>Bar chart pemasukan & pengeluaran</div>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={monthlyChartData} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E1E2E" vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: "#555", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={formatShort} tick={{ fill: "#555", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={v => formatRupiah(v)} contentStyle={{ background: "#1E1E2E", border: "1px solid #2A2A3E", borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="income" fill="#4ADE80" radius={[4,4,0,0]} name="Pemasukan" />
                    <Bar dataKey="expense" fill="#F87171" radius={[4,4,0,0]} name="Pengeluaran" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Summary Table */}
              <div className="card" style={{ padding: 20 }}>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Ringkasan {MONTHS_FULL[filterMonth]}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {[
                    { label: "Total Pemasukan", value: totalIncome, color: "#4ADE80" },
                    { label: "Total Pengeluaran", value: totalExpense, color: "#F87171" },
                    { label: "Selisih (Saldo)", value: balance, color: balance >= 0 ? "#60A5FA" : "#F87171" },
                    { label: "Tingkat Tabungan", value: savingRate + "%", color: "#A78BFA", raw: true },
                    { label: "Jumlah Transaksi", value: filteredTransactions.length + " transaksi", color: "#888", raw: true },
                  ].map((item, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: i < 4 ? "1px solid #1A1A26" : "none" }}>
                      <div style={{ fontSize: 13, color: "#666" }}>{item.label}</div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: item.color }}>{item.raw ? item.value : formatRupiah(item.value)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="card" style={{ padding: 20 }}>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Rincian per Kategori — {MONTHS_FULL[filterMonth]}</div>
              {categoryData.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {categoryData.map((c, i) => (
                    <div key={i}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                          <div style={{ width: 10, height: 10, borderRadius: 3, background: COLORS[i % COLORS.length] }} />
                          {c.name}
                        </div>
                        <div style={{ fontSize: 13, color: "#888" }}>
                          {formatRupiah(c.value)} <span style={{ color: "#555" }}>({totalExpense > 0 ? ((c.value/totalExpense)*100).toFixed(1) : 0}%)</span>
                        </div>
                      </div>
                      <div style={{ height: 4, background: "#1A1A26", borderRadius: 2 }}>
                        <div style={{ height: "100%", borderRadius: 2, background: COLORS[i % COLORS.length], width: `${totalExpense > 0 ? (c.value/totalExpense)*100 : 0}%`, transition: "width 0.5s ease" }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: "center", color: "#444", padding: 20, fontSize: 13 }}>Belum ada data pengeluaran bulan ini</div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Add Transaction Modal */}
      {showForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200, padding: 20, backdropFilter: "blur(4px)" }} onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="card animate-slide" style={{ width: "100%", maxWidth: 440, padding: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, fontSize: 18 }}>Tambah Transaksi</div>
              <button onClick={() => setShowForm(false)} style={{ background: "none", border: "none", color: "#666", cursor: "pointer" }}><X size={20} /></button>
            </div>

            {/* Type Toggle */}
            <div style={{ display: "flex", gap: 8, marginBottom: 16, background: "#0D0D14", padding: 4, borderRadius: 10 }}>
              {["expense", "income"].map(t => (
                <button key={t} onClick={() => { setForm(f => ({ ...f, type: t, category: t === "income" ? "Gaji" : "Makanan" })); }}
                  style={{ flex: 1, padding: "10px", borderRadius: 8, border: "none", cursor: "pointer", fontFamily: "inherit", fontWeight: 600, fontSize: 14, transition: "all 0.2s",
                    background: form.type === t ? (t === "income" ? "rgba(74,222,128,0.15)" : "rgba(248,113,113,0.15)") : "transparent",
                    color: form.type === t ? (t === "income" ? "#4ADE80" : "#F87171") : "#555"
                  }}>
                  {t === "income" ? "Pemasukan" : "Pengeluaran"}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, color: "#666", display: "block", marginBottom: 6 }}>Jumlah (IDR)</label>
                <input className="input" type="number" placeholder="0" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} style={{ fontSize: 18, fontWeight: 600 }} />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#666", display: "block", marginBottom: 6 }}>Kategori</label>
                <select className="input" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                  {(form.type === "income" ? CATEGORIES_INCOME : CATEGORIES_EXPENSE).map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#666", display: "block", marginBottom: 6 }}>Tanggal</label>
                <input className="input" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              </div>
              <div>
                <label style={{ fontSize: 12, color: "#666", display: "block", marginBottom: 6 }}>Keterangan</label>
                <input className="input" placeholder="Contoh: Gaji Januari, Makan siang..." value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
              </div>
            </div>

            <button className="btn-primary" onClick={handleAddTransaction} style={{ width: "100%", marginTop: 20, padding: "14px" }}>
              Simpan Transaksi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
