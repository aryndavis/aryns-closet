import { Link, NavLink, Outlet } from 'react-router-dom'
import { useCloset } from '../state/ClosetContext'
import { DeskStrip, Icon, RansomText, Sparkle } from './scrapbook'

export default function Layout() {
  const { mode, outfits, items, canEdit } = useCloset()
  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to content
      </a>
      <p className="ticker" aria-hidden="true">
        <span>✦ free shipping on everything already in your closet ✦ no returns needed ✦ new arrivals every time you get dressed ✦</span>
      </p>
      {mode === 'demo' && (
        <p className="demo-banner">
          <strong>Demo mode:</strong> photos stay in this browser only. Add your Supabase settings to sync (see the README).
        </p>
      )}
      {/* The app sits on the pages of an open scrapbook lying on a desk. */}
      <DeskStrip position="top" />
      <div className="book">
        <div className="book-pages">
          <header className="site-header">
            <Link to="/" className="logo" aria-label="Aryn’s Closet, lookbook">
              <Icon name="crown" className="logo-crown" />
              <RansomText text="ARYN'S" className="logo-ransom" />
              <span className="logo-script" aria-hidden="true">
                Closet
              </span>
              <Sparkle className="logo-sparkle" />
            </Link>
            {/* Before the tabs, so keyboard focus follows the screen: on every width the button sits above the tabs. */}
            {canEdit ? (
              <Link to="/add" className="cta-button">
                + Add an outfit
              </Link>
            ) : (
              <Link to="/signin" className="sign-in-link">
                sign in ♡
              </Link>
            )}
            <nav className="main-nav" aria-label="Main">
              <NavLink to="/" end>
                Lookbook <span className="count">{outfits.length}</span>
              </NavLink>
              <NavLink to="/closet">
                Closet <span className="count">{items.length}</span>
              </NavLink>
              <NavLink to="/shuffle">Shuffle</NavLink>
              <NavLink to="/changelog">Changelog</NavLink>
              <NavLink to="/engineering-notes">Engineering notes</NavLink>
            </nav>
          </header>
          <main id="main" tabIndex={-1}>
            <Outlet />
          </main>
        </div>
      </div>
      <DeskStrip position="bottom" />
      <footer className="site-footer">
        <span>xoxo, aryn’s closet ♡ est. 2026</span>
      </footer>
    </>
  )
}
