import { useState, FormEvent, useEffect, useCallback } from "react";
import { UserPlus, Users, Loader2, X, Building, Trash2 } from "lucide-react";
import { superAdminAPI, authAPI } from "../services/api";

export default function SuperAdminManagerManagement() {
  const [managers, setManagers] = useState<any[]>([]);
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [form, setForm] = useState({ name: "", email: "", institution: "", role: "MANAGER" });
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const instRes = await superAdminAPI.getInstitutions();
      const instData = instRes.data;
      setInstitutions(instData);

      const userRes = await superAdminAPI.getGlobalUsers();
      const users = userRes.data.content || [];
      const managerUsers = users.filter((u: any) => u.role === 'MANAGER' || u.role === 'SUPER_ADMIN');

      const mappedManagers = managerUsers.map((m: any) => {
         const fullName = (m.firstName || "") + (m.lastName ? " " + m.lastName : "");
         const inst = instData.find((i: any) => i.id === m.institutionId);
         return {
            id: m.id,
            name: fullName.trim() || m.email,
            email: m.email,
            role: m.role,
            institution: m.role === 'SUPER_ADMIN' ? "Global Root Domain" : (inst ? inst.name : "Unknown Tenant")
         };
      });
      setManagers(mappedManagers);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
       const parts = form.name.trim().split(" ");
       const firstName = parts[0];
       const lastName = parts.slice(1).join(" ");

       await authAPI.register({
         email: form.email,
         firstName,
         lastName,
         password: 'password123', // Default provisioning password
         role: form.role,
         institutionId: form.role === 'SUPER_ADMIN' ? null : form.institution
       });
       setShowModal(false);
       setForm({ name: "", email: "", institution: "", role: "MANAGER" });
       fetchData();
    } catch (err) {
       console.error("Failed to provision manager:", err);
       alert("Failed to provision manager. The email might already exist.");
    } finally {
       setSubmitting(false);
    }
  };

  const handleDeleteUser = async (userId: string, email: string) => {
    if (window.confirm(`Are you sure you want to permanently revoke provisioned access for ${email}? This cannot be undone.`)) {
      try {
        await superAdminAPI.deleteGlobalUser(userId);
        fetchData();
      } catch (err) {
        console.error(err);
        alert("Failed to remove user account.");
      }
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-headline font-extrabold tracking-tight mb-2">Admin Provisioning</h1>
          <p className="text-on-surface-variant text-lg">Create tenant-level manager accounts or system-level super admins.</p>
        </div>
        <button onClick={() => setShowModal(true)} className="bg-primary-gradient text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-primary/20 hover:opacity-90">
          <UserPlus size={20} /> Provision Credentials
        </button>
      </div>

      <div className="bg-white rounded-[2rem] overflow-hidden shadow-[0_24px_48px_-12px_rgba(0,0,0,0.05)] border border-outline-variant/20 pt-6">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-low/30 border-y border-outline-variant/10">
               <th className="px-8 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Admin Profile</th>
               <th className="px-6 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Scope Assignment</th>
               <th className="px-8 py-5 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-low max-w-full">
             {loading ? (
                <tr><td colSpan={3} className="py-20 text-center"><Loader2 className="animate-spin text-primary mx-auto" size={48} /></td></tr>
             ) : managers.length === 0 ? (
                <tr><td colSpan={3} className="py-20 text-center"><Users className="opacity-20 mx-auto" size={48} /></td></tr>
             ) : managers.map(mgr => (
                <tr key={mgr.id} className="hover:bg-surface-container-low/20 transition-colors pointer group">
                   <td className="px-8 py-6">
                     <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-primary-gradient shadow-md flex items-center justify-center text-white font-bold">{mgr.name.substring(0, 2).toUpperCase()}</div>
                        <div>
                           <div className="font-bold text-base text-on-surface">{mgr.name}</div>
                           <div className="text-sm text-on-surface-variant">{mgr.email}</div>
                        </div>
                     </div>
                   </td>
                   <td className="px-6 py-6">
                     <span className={`px-4 py-2 rounded-lg font-bold text-sm border flex w-fit items-center gap-2 ${mgr.role === 'SUPER_ADMIN' ? 'bg-primary-container text-on-primary-container border-primary/20' : 'bg-surface-container-low text-on-surface border-outline-variant/10'}`}>
                        <Building size={16} className={mgr.role === 'SUPER_ADMIN' ? 'text-primary' : 'text-primary/70'} /> {mgr.institution}
                     </span>
                     <div className="mt-2 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant ml-2">{mgr.role}</div>
                   </td>
                   <td className="px-8 py-6 text-right">
                      <button onClick={() => handleDeleteUser(mgr.id, mgr.email)} className="p-2 text-on-surface-variant hover:text-error hover:bg-error-container rounded-lg transition-colors inline-block text-right">
                         <Trash2 size={18} />
                      </button>
                   </td>
                </tr>
             ))}
          </tbody>
        </table>
      </div>

      {showModal && (
         <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 relative">
               <button onClick={() => setShowModal(false)} className="absolute top-6 right-6 p-2 text-on-surface-variant hover:bg-surface-container-high rounded-full"><X size={20} /></button>
               <h2 className="font-headline text-2xl font-bold mb-6">Provision Account</h2>
               
               <form onSubmit={handleCreate} className="space-y-4">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Full Name</label>
                    <input required type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm font-bold outline-none border-2 border-transparent focus:border-primary" />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Email</label>
                    <input required type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm font-bold outline-none border-2 border-transparent focus:border-primary" />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Account Role</label>
                    <select required value={form.role} onChange={e => setForm({...form, role: e.target.value})} className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm font-bold outline-none border-2 border-transparent focus:border-primary">
                       <option value="MANAGER">Tenant Manager</option>
                       <option value="SUPER_ADMIN">System Super Admin</option>
                    </select>
                  </div>
                  {form.role === 'MANAGER' && (
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">Tenant Assignment</label>
                      <select required value={form.institution} onChange={e => setForm({...form, institution: e.target.value})} className="w-full bg-surface-container-low rounded-xl px-4 py-3 text-sm font-bold outline-none border-2 border-transparent focus:border-primary">
                         <option value="">Select an institution...</option>
                         {institutions.filter((i: any) => i.status === "Active").map(inst => (
                           <option key={inst.id} value={inst.id}>{inst.name}</option>
                         ))}
                      </select>
                    </div>
                  )}
                  <div className="pt-4">
                     <button type="submit" disabled={submitting} className="w-full bg-primary-gradient text-white py-4 rounded-xl flex items-center justify-center gap-2 font-bold shadow-lg shadow-primary/20 hover:opacity-90 disabled:opacity-50">
                        {submitting ? <Loader2 className="animate-spin" /> : <><UserPlus /> Provision Credentials</>}
                     </button>
                  </div>
               </form>
            </div>
         </div>
      )}
    </div>
  );
}
