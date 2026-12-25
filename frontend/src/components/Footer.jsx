import { Link } from "react-router-dom";
import Brand from "./ui/Brand";

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="footer-surface relative overflow-hidden border-t">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(95,216,196,0.16),transparent_65%)]"
      />
      <div className="container-page relative grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Brand inverted />
          <p className="footer-muted mt-5 max-w-sm text-sm leading-6">
            CareOS helps patients find specialists, book appointments online and
            consult by video — in one calm, simple place.
          </p>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-[rgb(var(--footer-muted))]">
            <span className="h-1.5 w-1.5 rounded-full bg-[rgb(var(--footer-accent))]" aria-hidden="true" />
            Care, simplified.
          </p>
        </div>

        <nav aria-labelledby="footer-company">
          <h2 id="footer-company" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[rgb(var(--footer-accent))]">Company</h2>
          <ul className="mt-4 space-y-3">
            <li><Link to="/" className="footer-link">Home</Link></li>
            <li><Link to="/about" className="footer-link">About CareOS</Link></li>
            <li><Link to="/doctors" className="footer-link">Find doctors</Link></li>
            <li><Link to="/careers" className="footer-link">Careers</Link></li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-services">
          <h2 id="footer-services" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[rgb(var(--footer-accent))]">Services</h2>
          <ul className="mt-4 space-y-3">
            <li><Link to="/doctors" className="footer-link">Doctor appointments</Link></li>
            <li><Link to="/my-appointments" className="footer-link">Video consultations</Link></li>
            <li><Link to="/doctors" className="footer-link">Patient reviews</Link></li>
            <li><Link to="/contact" className="footer-link">Patient support</Link></li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-support">
          <h2 id="footer-support" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[rgb(var(--footer-accent))]">Support</h2>
          <ul className="mt-4 space-y-3">
            <li><Link to="/contact" className="footer-link">Contact us</Link></li>
            <li><Link to="/privacy-policy" className="footer-link">Privacy policy</Link></li>
            <li><Link to="/terms" className="footer-link">Terms &amp; conditions</Link></li>
            <li>
              <a
                href="https://github.com/manoj-kunwar/CareOS"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
              >
                Source code
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <div className="relative border-t border-[rgb(var(--footer-line))]">
        <div className="container-page footer-muted flex flex-col items-center justify-between gap-2 py-5 text-center text-xs sm:flex-row sm:text-left">
          <p>© {year} CareOS. All rights reserved.</p>
          <p>Built to make booking healthcare simple.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
