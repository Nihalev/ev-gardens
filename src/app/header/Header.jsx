import "./header.css";
import { HeaderSearch } from "../components/Search.jsx";

export default function Header() {
  return (
    <header className="verdant-header">
      <nav class="navbar">
        <div class="announcement-bar" aria-label="Store announcements">
          <Marquee />
        </div>

        <div class="container-fluid header-inner">
          <div class="header-brand-group">
            <a
              href="#"
              class="navbar-brand"
              aria-label="Verdant Market home"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
              <span>Verdant Market</span>
            </a>
            <span class="brand-tagline">Indoor plants, thoughtfully curated</span>
          </div>

          <HeaderSearch />

          <div class="header-nav" aria-label="Primary">
            <button type="button" class="nav-link active" aria-current="page">
              Home
            </button>
            <button type="button" class="nav-link">Shop</button>
            <button type="button" class="nav-link">
              Bag <span className="header-bag-count">0</span>
            </button>
            <button type="button" class="nav-link">Contact</button>
          </div>

          <div class="header-auth-group">
            <button
              type="button"
              className="btn header-auth"
              aria-label="Sign out"
            >
              Sign out
            </button>
            <button
              type="button"
              className="btn header-cta"
              aria-label="Sign in"
            >
              Sign in
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
}