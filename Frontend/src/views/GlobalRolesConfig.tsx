import { FormEvent, useState } from "react";
import { Settings2, Save, AlertTriangle } from "lucide-react";

export default function GlobalRolesConfig() {
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Mock state
  const [roles, setRoles] = useState({
    managersCanCreateUsers: true,
    teachersCanUploadGlobalMaterials: false,
    studentsCanSeeOtherStudents: false,
    requireEmailVerification: true,
    maxConcurrentSessions: 3,
  });

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccess(false);
    
    // Simulate API Config Patch
    setTimeout(() => {
      setSubmitting(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    }, 1500);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
         <h1 className="text-4xl font-headline font-extrabold tracking-tight mb-2">Global Policies & Roles</h1>
         <p className="text-on-surface-variant text-lg">Define the upper constraints bounds for tenant configurations.</p>
      </div>

      {success && (
        <div className="bg-green-100 border border-green-500 rounded-xl p-4 text-green-700 font-bold flex items-center gap-3 transition-all duration-500">
           <Save size={20} /> Policies injected into global cache successfully.
        </div>
      )}

      <div className="bg-white rounded-[2rem] shadow-[0_24px_48px_-12px_rgba(0,0,0,0.05)] border border-outline-variant/20 p-8 md:p-12 relative overflow-hidden">
         <div className="absolute top-0 right-0 p-8 opacity-5">
            <Settings2 size={180} />
         </div>

         <form className="relative z-10 space-y-10" onSubmit={handleSave}>
            
            <div className="space-y-6">
               <h3 className="text-xl font-headline font-bold border-b border-surface-container-high pb-4">Tenant Manager Permissions</h3>
               
               <label className="flex items-start gap-4 cursor-pointer group">
                  <input type="checkbox" className="w-5 h-5 rounded mt-1 border-outline-variant text-primary focus:ring-primary" checked={roles.managersCanCreateUsers} onChange={e => setRoles({...roles, managersCanCreateUsers: e.target.checked})} />
                  <div>
                     <p className="font-bold text-on-surface group-hover:text-primary transition-colors">Managers can provision offline users</p>
                     <p className="text-sm text-on-surface-variant mt-1">If disabled, managers must invite users mathematically through SSO.</p>
                  </div>
               </label>
            </div>

            <div className="space-y-6">
               <h3 className="text-xl font-headline font-bold border-b border-surface-container-high pb-4">Educational Cross-Policy</h3>
               
               <label className="flex items-start gap-4 cursor-pointer group">
                  <input type="checkbox" className="w-5 h-5 rounded mt-1 border-outline-variant text-primary focus:ring-primary" checked={roles.teachersCanUploadGlobalMaterials} onChange={e => setRoles({...roles, teachersCanUploadGlobalMaterials: e.target.checked})} />
                  <div>
                     <p className="font-bold text-on-surface group-hover:text-primary transition-colors">Cross-tenant material referencing</p>
                     <p className="text-sm text-on-surface-variant mt-1">Allows teachers in one institution to pull standard assets from the global Learnova dictionary.</p>
                  </div>
               </label>

               <label className="flex items-start gap-4 cursor-pointer group">
                  <input type="checkbox" className="w-5 h-5 rounded mt-1 border-outline-variant text-primary focus:ring-primary" checked={roles.studentsCanSeeOtherStudents} onChange={e => setRoles({...roles, studentsCanSeeOtherStudents: e.target.checked})} />
                  <div>
                     <p className="font-bold text-on-surface group-hover:text-primary transition-colors">Open Social Graph</p>
                     <p className="text-sm text-on-surface-variant mt-1">Students can search for peers not currently mapped to their explicit course load.</p>
                  </div>
               </label>
            </div>

            <div className="space-y-6">
               <div className="flex items-center gap-3 border-b border-surface-container-high pb-4">
                  <AlertTriangle className="text-error" />
                  <h3 className="text-xl font-headline font-bold text-error">Security Envelope</h3>
               </div>
               
               <label className="flex items-start gap-4 cursor-pointer group">
                  <input type="checkbox" className="w-5 h-5 rounded mt-1 border-error text-error focus:ring-error focus:ring-2" checked={roles.requireEmailVerification} onChange={e => setRoles({...roles, requireEmailVerification: e.target.checked})} />
                  <div>
                     <p className="font-bold text-on-surface group-hover:text-error transition-colors">Enforce Deep Verification</p>
                     <p className="text-sm text-on-surface-variant mt-1">Require cryptographic email ping verification before allowing user session initialization.</p>
                  </div>
               </label>

               <div className="pt-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-2 block">Maximum Concurrent Sessions per Profile</label>
                  <input type="number" min="1" max="10" className="bg-surface-container-low rounded-xl px-4 py-3 text-sm font-black w-32 border border-transparent focus:border-error outline-none" value={roles.maxConcurrentSessions} onChange={e => setRoles({...roles, maxConcurrentSessions: parseInt(e.target.value)})} />
               </div>
            </div>

            <div className="pt-6">
               <button disabled={submitting} type="submit" className="bg-black text-white px-8 py-4 rounded-xl font-bold flex items-center justify-center gap-3 shadow-2xl hover:opacity-80 transition-opacity disabled:opacity-50">
                  {submitting ? "Pushing configuration to edge runtime..." : "Commit Global Policy Changes"}
               </button>
            </div>
         </form>
      </div>
    </div>
  );
}
