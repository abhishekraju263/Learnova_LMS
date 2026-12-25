import { useState, useEffect } from "react";
import { Search, Loader2, Globe, FileText } from "lucide-react";
import { superAdminAPI } from "../services/api";

export default function GlobalUserLookup() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const handleSearch = async (val: string) => {
    setSearch(val);
    setLoading(true);
    try {
      const res = await superAdminAPI.getGlobalUsers(val);
      setUsers(res.data.content);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { handleSearch(""); }, []);

  const getRoleStyle = (role: string) => {
    switch (role.toUpperCase()) {
      case "STUDENT": return "bg-secondary-fixed text-on-secondary-fixed";
      case "TEACHER": return "bg-tertiary-fixed text-on-tertiary-fixed-variant";
      case "MANAGER": return "bg-primary-fixed text-on-primary-fixed";
      default: return "bg-surface-container-high text-on-surface-variant";
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-headline font-extrabold tracking-tight mb-2">Global Directory</h1>
        <p className="text-on-surface-variant text-lg">Search for any cross-tenant user on the platform.</p>
      </div>

      <div className="bg-surface-container-low rounded-2xl p-5 flex items-center gap-4 border border-outline-variant/20 shadow-sm">
        <Search className="text-on-surface-variant ml-2" size={24} />
        <input 
          type="text" 
          value={search} 
          onChange={(e) => handleSearch(e.target.value)} 
          placeholder="Lookup exactly by email, ID or globally across names..." 
          className="bg-transparent border-none w-full text-base font-medium outline-none text-on-surface" 
        />
        {loading && <Loader2 className="animate-spin text-primary" size={24} />}
      </div>

      <div className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-outline-variant/20">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-low/50">
               <th className="px-8 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Global User</th>
               <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Role</th>
               <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Tenant ID</th>
               <th className="px-8 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest text-right">Sys Profile</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-low">
            {users.length === 0 && !loading ? (
              <tr><td colSpan={4} className="py-20 text-center text-on-surface-variant"><Globe size={48} className="mx-auto opacity-20 mb-4" />No user records found globally.</td></tr>
            ) : users.map(user => (
              <tr key={user.id} className="hover:bg-surface-bright group transition-colors">
                <td className="px-8 py-4">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-sm font-bold text-on-primary-container shadow-inner">
                        {user.firstName[0]}{user.lastName[0]}
                      </div>
                      <div>
                        <div className="font-bold text-sm">{user.firstName} {user.lastName}</div>
                        <div className="text-xs text-on-surface-variant font-medium mt-0.5">{user.email}</div>
                      </div>
                   </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getRoleStyle(user.role)}`}>{user.role}</span>
                </td>
                <td className="px-6 py-4 text-sm font-medium opacity-80 font-mono tracking-widest">{user.institutionId}</td>
                <td className="px-8 py-4 text-right">
                  <button className="text-primary hover:text-primary-fixed transition-colors font-bold text-sm inline-flex items-center gap-1">
                     <FileText size={16} /> Data
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
