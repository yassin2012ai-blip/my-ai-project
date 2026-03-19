import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Code2, Sparkles, Users, Zap } from "lucide-react";
import { useAuthStore } from "../store/use-auth-store";

export default function SignInPage() {
  const { signIn, isSignedIn } = useAuthStore();
  const [, setLocation] = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isSignedIn) setLocation("/dashboard");
  }, [isSignedIn, setLocation]);

  if (isSignedIn) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError("Please fill in all fields.");
      return;
    }
    if (!email.includes("@")) {
      setError("Please enter a valid email.");
      return;
    }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 400));
    signIn(name.trim(), email.trim());
    setLocation("/dashboard");
  };

  return (
    <div className="min-h-screen bg-[#1a1a2e] flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 items-center">
        {/* Left: Branding */}
        <div className="hidden md:flex flex-col gap-8 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#007acc] rounded-lg flex items-center justify-center">
              <Code2 className="w-6 h-6" />
            </div>
            <span className="text-xl font-bold">AI Website Builder</span>
          </div>
          <div>
            <h1 className="text-4xl font-bold leading-tight mb-4">
              Build websites <br />
              <span className="text-[#007acc]">10x faster</span> with AI
            </h1>
            <p className="text-gray-400 text-lg">
              Write code, fix bugs, and launch beautiful websites with your AI
              assistant right inside the editor.
            </p>
          </div>
          <div className="flex flex-col gap-4">
            {[
              { icon: Sparkles, text: "AI writes and edits code for you" },
              { icon: Zap, text: "Live preview as you type" },
              { icon: Users, text: "Collaborate with your team" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-gray-300">
                <div className="w-8 h-8 rounded-md bg-[#007acc]/20 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-[#007acc]" />
                </div>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Sign In Form */}
        <div className="bg-[#252526] rounded-2xl p-8 shadow-2xl border border-[#3e3e42]">
          <div className="flex items-center gap-3 mb-8 md:hidden">
            <div className="w-9 h-9 bg-[#007acc] rounded-lg flex items-center justify-center">
              <Code2 className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-white">AI Website Builder</span>
          </div>

          <h2 className="text-2xl font-bold text-white mb-1">Welcome back</h2>
          <p className="text-gray-400 mb-6 text-sm">Sign in to your workspace</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Your Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(""); }}
                placeholder="John Doe"
                autoFocus
                className="w-full bg-[#1e1e1e] border border-[#3e3e42] text-white rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[#007acc] focus:ring-1 focus:ring-[#007acc] placeholder-gray-500 transition"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(""); }}
                placeholder="you@example.com"
                className="w-full bg-[#1e1e1e] border border-[#3e3e42] text-white rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[#007acc] focus:ring-1 focus:ring-[#007acc] placeholder-gray-500 transition"
              />
            </div>

            {error && (
              <p className="text-red-400 text-sm bg-red-400/10 border border-red-400/20 px-3 py-2 rounded-lg">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#007acc] hover:bg-[#005fa3] text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed mt-1 text-sm"
            >
              {loading ? "Signing in…" : "Sign In / Create Account"}
            </button>
          </form>

          <p className="text-gray-500 text-xs text-center mt-6">
            No password needed — just enter your name and email to get started.
          </p>
        </div>
      </div>
    </div>
  );
}
