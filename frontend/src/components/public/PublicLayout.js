import { Outlet, Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { Shield, Menu, X, Phone, Mail, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/courses", label: "Courses" },
  { to: "/success-wall", label: "Success Wall" },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact" },
];

export default function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); window.scrollTo(0, 0); }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <div className="bg-navy-500 text-white/80 text-xs py-1.5 hidden md:block">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> +91 98765 43210</span>
            <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> info@lakshyadefence.com</span>
          </div>
          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> Jalgaon, Maharashtra</span>
        </div>
      </div>

      {/* Navbar */}
      <header className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? "bg-white/90 backdrop-blur-xl shadow-sm" : "bg-white"} border-b border-border`}>
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2.5" data-testid="public-logo">
            <div className="w-9 h-9 bg-accent rounded-sm flex items-center justify-center">
              <Shield className="w-5 h-5 text-accent-foreground" />
            </div>
            <div>
              <h1 className="font-heading text-base font-bold tracking-tight leading-none text-navy-500">LAKSHYA</h1>
              <p className="text-[9px] tracking-[0.2em] uppercase text-muted-foreground font-body">Defence Academy</p>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1" data-testid="public-nav">
            {NAV_LINKS.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  location.pathname === to ? "text-accent" : "text-foreground hover:text-accent"
                }`}
              >
                {label}
              </Link>
            ))}
            <Link to="/admin/login">
              <Button size="sm" className="ml-2 bg-accent text-accent-foreground hover:bg-accent/90 font-heading text-xs tracking-wider uppercase" data-testid="admin-login-link">
                Admin Login
              </Button>
            </Link>
            <Link to="/student/login">
              <Button size="sm" variant="outline" className="ml-1 font-heading text-xs tracking-wider uppercase" data-testid="student-portal-link">
                Student Portal
              </Button>
            </Link>
          </nav>

          {/* Mobile Menu Toggle */}
          <button className="md:hidden p-2" onClick={() => setMenuOpen(!menuOpen)} data-testid="mobile-nav-toggle">
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Nav */}
        {menuOpen && (
          <div className="md:hidden bg-card border-t border-border px-4 py-3 space-y-1">
            {NAV_LINKS.map(({ to, label }) => (
              <Link key={to} to={to} className="block px-3 py-2.5 text-sm font-medium rounded-md hover:bg-muted">
                {label}
              </Link>
            ))}
            <Link to="/admin/login" className="block px-3 py-2.5 text-sm font-medium text-accent">
              Admin Login
            </Link>
            <Link to="/student/login" className="block px-3 py-2.5 text-sm font-medium text-accent">
              Student Portal
            </Link>
          </div>
        )}
      </header>

      {/* Page Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-navy-500 text-white">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Brand */}
            <div className="md:col-span-1">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-9 h-9 bg-accent rounded-sm flex items-center justify-center">
                  <Shield className="w-5 h-5 text-accent-foreground" />
                </div>
                <div>
                  <h2 className="font-heading text-base font-bold tracking-tight leading-none">LAKSHYA</h2>
                  <p className="text-[9px] tracking-[0.2em] uppercase text-white/50">Defence Academy</p>
                </div>
              </div>
              <p className="text-sm text-white/60 font-body leading-relaxed">
                Maharashtra's premier defence & police pre-recruitment training institute.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="font-heading text-sm uppercase tracking-wider mb-4 text-accent">Quick Links</h3>
              <ul className="space-y-2">
                {NAV_LINKS.map(({ to, label }) => (
                  <li key={to}><Link to={to} className="text-sm text-white/60 hover:text-white transition-colors">{label}</Link></li>
                ))}
              </ul>
            </div>

            {/* Courses */}
            <div>
              <h3 className="font-heading text-sm uppercase tracking-wider mb-4 text-accent">Courses</h3>
              <ul className="space-y-2 text-sm text-white/60">
                <li>Army GD</li>
                <li>Navy SSR</li>
                <li>CISF / BSF / ITBP</li>
                <li>Maharashtra Police</li>
                <li>Air Force</li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h3 className="font-heading text-sm uppercase tracking-wider mb-4 text-accent">Contact</h3>
              <div className="space-y-3 text-sm text-white/60">
                <p className="flex items-start gap-2"><MapPin className="w-4 h-4 shrink-0 mt-0.5" /> Near Bus Stand, Station Road, Jalgaon, Maharashtra 425001</p>
                <p className="flex items-center gap-2"><Phone className="w-4 h-4" /> +91 98765 43210</p>
                <p className="flex items-center gap-2"><Mail className="w-4 h-4" /> info@lakshyadefence.com</p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 mt-8 pt-6 flex flex-col md:flex-row items-center justify-between gap-3">
            <p className="text-xs text-white/40">&copy; {new Date().getFullYear()} Lakshya Defence Academy. All rights reserved.</p>
            <p className="text-xs text-white/40">Jalgaon, Maharashtra, India</p>
          </div>
        </div>
      </footer>

      {/* WhatsApp Float */}
      <a
        href="https://wa.me/919876543210"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 w-14 h-14 bg-green-500 rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform z-40"
        data-testid="whatsapp-float"
      >
        <svg viewBox="0 0 24 24" fill="white" className="w-7 h-7">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
      </a>
    </div>
  );
}
