import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import lansaLogo from "@/assets/lansa-logo-blue.png";

type LandingNavbarProps = { /** "light" = dark ink over a light hero (home). Default keeps the original over-dark treatment. */
  tone?: "dark" | "light";
};

export const LandingNavbar = ({ tone = "dark" }: LandingNavbarProps = {}) => {
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const ink = scrolled || tone === "light";
  const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-transparent rounded-md";

  const links = [
    { label: "How It Works", href: "#how-lansa-works" },
    { label: "Pricing", href: "/pricing" },
    { label: "For Business", href: "/for-business" },
  ];

  // The section lives on the home page: scroll there, or go home first and scroll once it has rendered.
  const scrollToSection = (id: string) => {
    let tries = 0;
    const attempt = () => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      else if (tries++ < 40) window.setTimeout(attempt, 50);
    };
    attempt();
  };

  useEffect(() => {
    if (pathname === "/" && hash.length > 1) scrollToSection(decodeURIComponent(hash.slice(1)));
  }, [pathname, hash]);

  const scrollOrNavigate = (href: string) => {
    setMobileOpen(false);
    if (!href.startsWith("#")) return navigate(href);
    if (pathname === "/") scrollToSection(href.slice(1));
    else navigate(`/${href}`);
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-background/80 backdrop-blur-lg border-b border-border/50"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="mx-auto max-w-[1440px] flex items-center justify-between px-[5%] py-3">
        <button onClick={() => navigate("/")} className={`flex items-center gap-2 ${focus}`}
          aria-label="Lansa home">
          <img
            src={lansaLogo}
            alt="Lansa"
            className={`h-7 transition-all duration-300 ${ink ? "" : "brightness-0 invert"}`}
          />
        </button>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-8">
          {links.map((l) => (
            <button
              key={l.label}
              onClick={() => scrollOrNavigate(l.href)}
              className={`text-sm font-public-sans transition-colors duration-300 ${focus} ${
                ink ? "text-foreground/70 hover:text-foreground" : "text-action-paper/80 hover:text-action-paper"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* Desktop actions */}
        <div className="hidden md:flex items-center gap-3">
          <Button
            variant="pill-white"
            onClick={() => navigate("/login")}
            className="min-w-[96px]"
          >
            Sign In
          </Button>
          <Button variant="primary" onClick={() => navigate("/signup")} className="min-w-[124px]">
            Get Started
          </Button>
        </div>

        {/* Mobile hamburger */}
        <button
          className={`md:hidden p-2 transition-colors duration-300 ${focus} ${ink ? "text-foreground" : "text-action-paper"}`}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="md:hidden overflow-hidden bg-background border-b border-border"
          >
            <div className="flex flex-col gap-3 px-[5%] py-4">
              {links.map((l) => (
                <button
                  key={l.label}
                  onClick={() => scrollOrNavigate(l.href)}
                  className="text-left text-sm font-public-sans text-foreground/70 py-2"
                >
                  {l.label}
                </button>
              ))}
              <hr className="border-border" />
              <Button variant="pill-white" onClick={() => { setMobileOpen(false); navigate("/login"); }} className="min-h-11">
                Sign In
              </Button>
              <Button variant="primary" onClick={() => { setMobileOpen(false); navigate("/signup"); }} className="min-h-11">
                Get Started
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};
