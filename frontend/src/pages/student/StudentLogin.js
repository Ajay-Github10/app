import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import api, { formatApiError } from "@/lib/api";
import { Shield, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function StudentLogin() {
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { checkAuth } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/student-portal/login", { email: mobile, password });
      if (data.data?.access_token) {
        api.defaults.headers.common["Authorization"] = `Bearer ${data.data.access_token}`;
      }
      await checkAuth();
      navigate("/student");
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail) || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" data-testid="student-login-page">
      <div className="hidden lg:flex lg:w-1/2 bg-navy-500 relative items-center justify-center">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1759872139708-621b09991ab4?w=1200')] bg-cover bg-center opacity-20" />
        <div className="relative z-10 text-center px-12">
          <div className="w-20 h-20 bg-accent rounded-sm mx-auto mb-6 flex items-center justify-center">
            <Shield className="w-10 h-10 text-accent-foreground" />
          </div>
          <h1 className="font-heading text-4xl font-black tracking-tighter text-white leading-none mb-3">
            STUDENT PORTAL
          </h1>
          <p className="text-white/60 text-sm font-body">विद्यार्थी पोर्टल</p>
          <p className="text-white/40 text-xs font-body mt-4 max-w-sm mx-auto">
            Access your attendance, exam results, fee receipts, and daily practice sessions.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 bg-background">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-accent rounded-sm flex items-center justify-center">
              <Shield className="w-5 h-5 text-accent-foreground" />
            </div>
            <div>
              <h2 className="font-heading text-xl font-bold tracking-tight leading-none">LAKSHYA</h2>
              <p className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Student Portal</p>
            </div>
          </div>

          <div className="mb-6">
            <p className="text-xs tracking-[0.2em] uppercase text-accent font-medium mb-1">STUDENT PORTAL</p>
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">Sign In / साइन इन</h2>
            <p className="text-xs text-muted-foreground mt-1">Login with your mobile number</p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-md text-sm text-destructive" data-testid="student-login-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" data-testid="student-login-form">
            <div>
              <Label className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Mobile Number / मोबाईल नंबर</Label>
              <Input id="mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="9876543210" required className="mt-1.5" data-testid="student-mobile-input" />
            </div>
            <div>
              <Label className="text-xs font-medium tracking-wide uppercase text-muted-foreground">Password / पासवर्ड</Label>
              <div className="relative mt-1.5">
                <Input type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" required className="pr-10" data-testid="student-password-input" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Default password is your mobile number</p>
            </div>
            <Button type="submit" disabled={loading} className="w-full bg-accent text-accent-foreground hover:bg-accent/90 font-heading text-sm tracking-wider uppercase" data-testid="student-login-btn">
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <div className="mt-4 text-center">
            <Link to="/" className="text-xs text-muted-foreground hover:text-accent">Back to Home</Link>
            <span className="mx-2 text-muted-foreground">|</span>
            <Link to="/admin/login" className="text-xs text-muted-foreground hover:text-accent">Admin Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
