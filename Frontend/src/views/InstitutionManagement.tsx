import { useEffect, useState, FormEvent } from "react";
import { Building, Plus, Loader2, Search, Activity, Power } from "lucide-react";
import { superAdminAPI } from "../services/api";

export default function InstitutionManagement() {
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: "", domain: "" });
  const [submitting, setSubmitting] = useState(false);

  const fetchInstitutions = async () => {
    setLoading(true);
    try {
      const res = await superAdminAPI.getInstitutions();
      setInstitutions(res.data);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  useEffect(() => { fetchInstitutions(); }, []);

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await superAdminAPI.registerInstitution(form);
      setShowModal(false);
      setForm({ name: "", domain: "" });
      fetchInstitutions();
    } catch (e) {
      console.error(e);
    } finally { setSubmitting(false); }
  };

  const toggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "Active" ? "Suspended" : "Active";
    try {
      await superAdminAPI.updateInstitutionStatus(id, newStatus);
      fetchInstitutions();
    } catch (e) { console.error(e); }
  };

  const filtered = institutions.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) || i.domain.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-headline font-extrabold tracking-tight mb-2">Institutions</h1>
          <p className="text-on-surface-variant text-lg">Onboard and manage global tenants.</p>
        </div>
        <button onClick={() => setShowModal(true)} className="bg-primary-gradient text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-primary/20 hover:opacity-90">
          <Plus size={20} /> Register Institution
        </button>
      </div>

      <div className="bg-surface-container-low rounded-2xl p-4 flex items-center gap-4 border border-outline-variant/20 shadow-sm">
        <Search className="text-on-surface-variant ml-2" size={20} />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or domain..." className="bg-transparent border-none w-full text-sm outline-none" />
      </div>

      <div className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-outline-variant/20">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-low/50">
              <th className="px-8 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Name</th>
              <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Domain</th>
              <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Joined Date</th>
              <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Status</th>
              <th className="px-8 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-low">
            {loading ? <tr><td colSpan={5} className="py-16 text-center"><Loader2 className="animate-spin inline text-primary" /></td></tr> :
            filtered.length === 0 ? <tr><td colSpan={5} className="py-16 text-center text-on-surface-variant">No institutions found.</td></tr> :
            filtered.map(inst => (
              <tr key={inst.id} className="hover:bg-surface-bright group transition-colors">
                <td className="px-8 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
                      <Building size={20} />
                    </div>
                    <span className="font-bold text-sm">{inst.name}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-on-surface-variant font-medium">{inst.domain}</td>
                <td className="px-6 py-4 text-sm text-on-surface-variant">{inst.joinedAt}</td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${inst.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {inst.status}
                  </span>
                </td>
                <td className="px-8 py-4 text-right">
                  <button onClick={() => toggleStatus(inst.id, inst.status)} className="p-2 hover:bg-surface-container-high rounded-full transition-colors text-on-surface-variant" title="Toggle Status">
                    {inst.status === "Active" ? <Power size={18} className="text-red-500" /> : <Activity size={18} className="text-green-500" />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 relative">
            <h2 className="font-headline text-2xl font-bold mb-6">Register Institution</h2>
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Institution Name</label>
                <input required type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Root Domain</label>
                <input required type="text" value={form.domain} onChange={e => setForm({...form, domain: e.target.value})} placeholder="e.g. harvard.edu" className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 rounded-xl border border-outline-variant/40 font-bold text-sm">Cancel</button>
                <button type="submit" disabled={submitting} className="flex-1 py-3 bg-primary-gradient text-white rounded-xl font-bold text-sm flex justify-center items-center gap-2">
                  {submitting ? <Loader2 className="animate-spin" size={16} /> : "Submit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
