import { useEffect, useState } from "react";
import { Building, Users, Server, Activity, ShieldCheck, Loader2, RefreshCw } from "lucide-react";
import { superAdminAPI } from "../services/api";

export default function SuperAdminDashboard({ setView }: { setView: (view: string) => void }) {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const res = await superAdminAPI.getSystemMetrics();
      setMetrics(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchMetrics();
    setRefreshing(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      <div className="flex items-start justify-between">
        <header>
          <h1 className="font-headline text-4xl md:text-5xl font-extrabold tracking-tight mb-2">
            System Control Center
          </h1>
          <p className="text-on-surface-variant text-lg">
            Global metrics and platform health overview.
          </p>
        </header>
        <button
          onClick={handleRefresh}
          disabled={refreshing || loading}
          className="flex items-center gap-2 px-4 py-2 bg-surface-container-low rounded-xl text-sm font-bold text-on-surface-variant hover:bg-surface-container-high transition-colors"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: "Total Institutions", value: metrics?.totalInstitutions, border: "border-primary", Icon: Building, action: () => setView("institutions") },
          { label: "Platform Users", value: metrics?.totalUsers?.toLocaleString(), border: "border-secondary", Icon: Users, action: () => setView("global-users") },
          { label: "Active Sessions", value: metrics?.activeSessions, border: "border-tertiary", Icon: Activity },
          { label: "Server Health", value: metrics?.serverHealth, border: "border-green-500", Icon: ShieldCheck },
        ].map(({ label, value, border, Icon, action }) => (
          <button
            key={label}
            onClick={action}
            disabled={!action}
            className={`bg-white p-8 rounded-2xl shadow-sm border-b-4 ${border} relative overflow-hidden text-left w-full hover:shadow-md transition-shadow group ${!action ? 'cursor-default group-hover:transform-none' : ''}`}
          >
            <div className="relative z-10">
              <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-4">
                {label}
              </p>
              <div className="flex items-end gap-3">
                {loading ? <Loader2 className="animate-spin" /> : <span className={`text-4xl font-headline font-black ${action ? 'group-hover:text-primary transition-colors' : ''}`}>{value || "—"}</span>}
              </div>
            </div>
            <Icon className="absolute -right-4 -bottom-4 text-surface-container-low opacity-20 group-hover:opacity-30 transition-opacity" size={96} />
          </button>
        ))}
      </div>

      <div className="bg-on-surface text-white rounded-3xl p-8 relative overflow-hidden flex flex-col md:flex-row shadow-2xl">
        <div className="relative z-10 flex-1 space-y-6">
          <div>
            <h2 className="text-2xl font-headline font-bold mb-2">Hardware Utlization</h2>
            <p className="text-white/60 text-sm">Real-time resource allocation metrics for Learnova infrastructure.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-8">
             <div>
                <p className="text-xs font-bold tracking-widest uppercase text-white/50 mb-1">CPU Usage</p>
                <p className="text-3xl font-black text-primary-fixed">{loading ? "—" : metrics?.cpuUsage}</p>
             </div>
             <div>
                <p className="text-xs font-bold tracking-widest uppercase text-white/50 mb-1">Memory Pipeline</p>
                <p className="text-3xl font-black text-secondary-fixed">{loading ? "—" : metrics?.memoryUsage}</p>
             </div>
             <div>
                <p className="text-xs font-bold tracking-widest uppercase text-white/50 mb-1">Avg Database Latency</p>
                <p className="text-3xl font-black text-tertiary-fixed">14ms</p>
             </div>
          </div>
        </div>
        <div className="hidden md:flex flex-1 items-center justify-end relative z-10">
          <Server size={120} className="text-white/10" />
        </div>
        <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-primary-gradient rounded-full opacity-20 blur-3xl mix-blend-screen" />
        <div className="absolute -right-10 -top-10 w-60 h-60 bg-secondary-fixed rounded-full opacity-10 blur-3xl mix-blend-screen" />
      </div>
    </div>
  );
}
