import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import LanguageSelector from './LanguageSelector';
import { SUPPORTED_LANGUAGES } from '../config/languages';

const NAV_LINKS = [
  { to: '/', label: 'Dashboard' },
  { to: '/lessons', label: 'Lessons' },
  { to: '/vocabulary', label: 'Vocabulary' },
  { to: '/progress', label: 'Progress' },
] as const;

export default function NavBar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const { activeLanguage, setActiveLanguage } = useLanguage();

  const isActive = (to: string) =>
    to === '/' ? pathname === '/' : pathname.startsWith(to);

  const brandLabel = `${activeLanguage.flag ?? ''} ${activeLanguage.displayName} Learning`.trim();

  return (
    <nav className="navbar" aria-label="Main navigation">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" onClick={() => setOpen(false)}>
          {brandLabel}
        </Link>

        <LanguageSelector
          languages={SUPPORTED_LANGUAGES}
          activeLanguage={activeLanguage}
          onSelect={setActiveLanguage}
        />

        <button
          className="navbar-toggle"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="navbar-links"
          onClick={() => setOpen((prev) => !prev)}
        >
          {open ? '✕' : '☰'}
        </button>

        <ul
          id="navbar-links"
          className={`navbar-links${open ? ' open' : ''}`}
          role="list"
        >
          {NAV_LINKS.map(({ to, label }) => (
            <li key={to}>
              <Link
                to={to}
                className={isActive(to) ? 'active' : undefined}
                aria-current={isActive(to) ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
