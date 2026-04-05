import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { formatApiError } from "@/lib/api";
import { Shield, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/admin/dashboard");
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail) || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" data-testid="admin-login-page">
      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-navy-500 relative items-center justify-center">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1600534446672-97febfec521e?w=1200')] bg-cover bg-center opacity-20" />
        <div className="relative z-10 text-center px-12">
          <div className="w-20 h-20 bg-accent rounded-sm mx-auto mb-6 flex items-center justify-center">
            <Shield className="w-10 h-10 text-accent-foreground" />
          </div>
          <h1 className="font-heading text-4xl font-black tracking-tighter text-white leading-none mb-3">
            LAKSHYA DEFENCE<br />ACADEMY
          </h1>
          <p className="text-white/60 text-sm font-body tracking-wide">
            Admin Control Panel
          </p>
          <div className="mt-8 flex items-center justify-center gap-6 text-white/40 text-xs tracking-[0.15em] uppercase font-body">
            <span>Jalgaon</span>
            <span className="w-1 h-1 rounded-full bg-accent" />
            <span>Maharashtra</span>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 bg-background">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-accent rounded-sm flex items-center justify-center">
              <Shield className="w-5 h-5 text-accent-foreground" />
            </div>
            <div>
              <h2 className="font-heading text-xl font-bold tracking-tight leading-none">LAKSHYA</h2>
              <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Defence Academy</p>
            </div>
          </div>

          <div className="mb-6">
            <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium mb-1">ADMIN PANEL</p>
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">Sign In</h2>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-md text-sm text-destructive" data-testid="login-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" data-testid="login-form">
            <div>
              <Label htmlFor="email" className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@lda.com"
                required
                className="mt-1.5"
                data-testid="login-email-input"
              />
            </div>
            <div>
              <Label htmlFor="password" className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Password</Label>
              <div className="relative mt-1.5">
                <Input
                  id="password"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="pr-10"
                  data-testid="login-password-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-accent text-accent-foreground hover:bg-accent/90 font-heading text-sm tracking-wider uppercase"
              data-testid="login-submit-btn"
            >
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground font-body">
            Lakshya Defence Academy &copy; {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </div>
  );
}
