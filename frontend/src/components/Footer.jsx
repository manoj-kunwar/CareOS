import { Link } from "react-router-dom";
import { assets } from "../assets/assets";

const linkClass = "text-sm text-slate-300 transition-colors hover:text-white";

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-ink text-white">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link to="/" aria-label="CareOS home" className="inline-block rounded-lg">
            <img src={assets.logo} alt="CareOS" width="206" height="200" className="h-12 w-auto rounded-lg bg-white/95 px-2 py-1" />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300">
            CareOS helps patients find specialists, book appointments online and
            consult by video — in one calm, simple place.
          </p>
        </div>

        <nav aria-labelledby="footer-company">
          <h2 id="footer-company" className="text-sm font-semibold uppercase tracking-wider text-white">Company</h2>
          <ul className="mt-4 space-y-2.5">
            <li><Link to="/" className={linkClass}>Home</Link></li>
            <li><Link to="/about" className={linkClass}>About CareOS</Link></li>
            <li><Link to="/doctors" className={linkClass}>Find doctors</Link></li>
            <li><Link to="/careers" className={linkClass}>Careers</Link></li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-services">
          <h2 id="footer-services" className="text-sm font-semibold uppercase tracking-wider text-white">Services</h2>
          <ul className="mt-4 space-y-2.5">
            <li><Link to="/doctors" className={linkClass}>Doctor appointments</Link></li>
            <li><Link to="/my-appointments" className={linkClass}>Video consultations</Link></li>
            <li><Link to="/doctors" className={linkClass}>Patient reviews</Link></li>
            <li><Link to="/contact" className={linkClass}>Patient support</Link></li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-support">
          <h2 id="footer-support" className="text-sm font-semibold uppercase tracking-wider text-white">Support</h2>
          <ul className="mt-4 space-y-2.5">
            <li><Link to="/contact" className={linkClass}>Contact us</Link></li>
            <li><Link to="/privacy-policy" className={linkClass}>Privacy policy</Link></li>
            <li><Link to="/terms" className={linkClass}>Terms &amp; conditions</Link></li>
            <li>
              <a
                href="https://github.com/manoj-kunwar/CareOS"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                Source code
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-center text-xs text-slate-400 sm:flex-row sm:text-left">
          <p>© {year} CareOS. All rights reserved.</p>
          <p>Built to make booking healthcare simple.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
