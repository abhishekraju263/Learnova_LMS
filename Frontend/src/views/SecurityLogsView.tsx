import { useEffect, useState } from "react";
import { ShieldAlert, Terminal, Loader2, DownloadCloud } from "lucide-react";
import { superAdminAPI } from "../services/api";

export default function SecurityLogsView() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await superAdminAPI.getSecurityLogs();
      setLogs(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(); }, []);

  const getSeverityStyle = (sev: string) => {
    switch (sev) {
      case "Critical": return "bg-red-500/10 text-red-400 border-red-500/20";
      case "High": return "bg-orange-500/10 text-orange-400 border-orange-500/20";
      case "Medium": return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
      default: return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-headline font-extrabold tracking-tight mb-2">Security Audit Logs</h1>
          <p className="text-on-surface-variant text-lg">Immutable event ledger and malicious activity monitoring.</p>
        </div>
        <button className="bg-surface-container-low text-on-surface font-bold px-6 py-3 rounded-xl flex items-center gap-2 hover:bg-surface-container-high transition-colors">
           <DownloadCloud size={20} className="text-primary"/> Export CSV
        </button>
      </div>

      <div className="bg-[#0b101e] rounded-3xl p-6 md:p-8 font-mono text-sm border border-outline-variant/10 shadow-xl overflow-hidden relative">
        <div className="absolute top-0 w-full left-0 h-1 bg-gradient-to-r from-red-500 via-orange-500 to-green-500 rounded-t-3xl" />
        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-white/10 text-white/40">
           <Terminal size={20} />
           <span className="uppercase tracking-[0.2em] font-bold text-xs">Runtime System Ledger [Read-Only]</span>
        </div>

        {loading ? (
           <div className="flex items-center gap-3 text-primary h-32 justify-center">
              <Loader2 className="animate-spin" size={24} />
              <span className="uppercase tracking-widest font-bold text-xs">Streaming logs...</span>
           </div>
        ) : (
           <div className="space-y-4 overflow-x-auto min-h-[400px]">
             {logs.length === 0 && <span className="text-white/30">No security events found.</span>}
             {logs.map(log => (
               <div key={log.id} className="flex items-start md:items-center gap-4 text-white/80 hover:bg-white/5 p-2 rounded-lg transition-colors whitespace-nowrap min-w-max">
                  <div className="text-white/40 min-w-[200px] shrink-0 text-xs">{new Date(log.timestamp).toLocaleString()}</div>
                  <div className={`px-2 py-0.5 rounded border text-[10px] uppercase tracking-wider font-bold min-w-[80px] text-center shrink-0 ${getSeverityStyle(log.severity)}`}>
                     {log.severity}
                  </div>
                  <div className="text-blue-300 min-w-[140px] shrink-0 flex items-center gap-2">
                     <ShieldAlert size={14} className={log.severity === 'Critical' ? "text-red-400" : "opacity-0"} />
                     [{log.ip}]
                  </div>
                  <div className="text-green-300 font-bold shrink-0 min-w-[250px]">{log.action}</div>
                  <div className="text-white/40 text-xs shrink-0">&lt;{log.user}&gt;</div>
               </div>
             ))}
           </div>
        )}
      </div>
    </div>
  );
}
