import { BookOpen, ArrowRight } from "lucide-react";
import { useState, FormEvent } from "react";
import { authAPI } from "../services/api";
import { authUtils } from "../utils/auth";

export default function Login({
  onLogin,
}: {
  onLogin: (role: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await authAPI.login(email, password);
      const { token, role, firstName, lastName } = response.data;

      // Save token and user info
      authUtils.login(token, {
        email,
        role: role.toLowerCase(),
        firstName,
        lastName,
      });

      // Set role and proceed to dashboard
      onLogin(role.toLowerCase());
    } catch (err: any) {
      setError(err.response?.data?.message || "Login failed. Please try again.");
      console.error("Login error:", err);
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-surface relative overflow-hidden p-6">
      {/* Atmospheric Background */}
      <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[120px]"></div>
      <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-primary-container/10 rounded-full blur-[120px]"></div>

      <div className="w-full max-w-md z-10">
        <div className="flex flex-col items-center mb-10">
          <div className="w-14 h-14 bg-primary-gradient rounded-2xl flex items-center justify-center shadow-xl shadow-primary/20 mb-6">
            <BookOpen className="text-white" size={32} />
          </div>
          <h1 className="font-headline text-4xl font-extrabold text-primary tracking-tight mb-2">
            Learnova
          </h1>
          <p className="text-on-surface-variant font-medium tracking-widest uppercase text-xs">
            Academic Atelier
          </p>
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.05)] border border-outline-variant/20">
          <div className="text-center mb-8">
            <h2 className="font-headline text-2xl font-bold text-on-surface mb-2">
              Welcome Back
            </h2>
            <p className="text-on-surface-variant text-sm">
              Log in to your account
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleLogin}>
            {error && (
              <div className="bg-error/10 border border-error rounded-lg p-4 text-error text-sm">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant ml-1">
                Email Address
              </label>
              <input
                type="email"
                placeholder="name@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                className="w-full bg-surface-container-low border-none border-b-2 border-transparent focus:border-primary focus:bg-white rounded-t-lg px-4 py-3 text-sm transition-all outline-none disabled:opacity-50"
              />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Password
                </label>
                <a
                  href="#"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Forgot password?
                </a>
              </div>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                className="w-full bg-surface-container-low border-none border-b-2 border-transparent focus:border-primary focus:bg-white rounded-t-lg px-4 py-3 text-sm transition-all outline-none disabled:opacity-50"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary-gradient text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary/20 hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Logging in..." : "Log In"}
              <ArrowRight size={20} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
