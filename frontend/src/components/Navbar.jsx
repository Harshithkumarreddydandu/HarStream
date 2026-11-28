import { useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { FaBars, FaRegBookmark, FaUser } from "react-icons/fa";
import { useAuth } from "../hooks/useAuth";

const mainLinks = [
  ["/movies", "Browse"],
  ["/watch-window", "Watch Window"],
  ["/ai", "HarAI"],
];

function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { pathname } = useLocation();
  const menu = useRef(null);
  const closeMenu = () => {
    if (menu.current) menu.current.open = false;
  };

  return (
    <header className="screen-header">
      <nav className="screen-bar" aria-label="Main navigation">
        <Link to="/" aria-label="HarStream home" className="screen-brand">
          <img className="screen-brand__mark" src={`${import.meta.env.BASE_URL}harstream-mark.svg`} width="34" height="34" alt="" />
          <span>HarStream</span>
        </Link>
        <div className="screen-bar__links">
          {mainLinks.map(([href, name]) => <NavLink to={href} key={href}>{name}</NavLink>)}
        </div>
        <div className="screen-bar__right">
          {isAuthenticated && <NavLink to="/my-list" className="screen-bar__saved"><FaRegBookmark aria-hidden="true" /> My List</NavLink>}
          {!isAuthenticated && <Link to="/login" state={{ returnTo: pathname }} className="screen-bar__signin">Sign in</Link>}
          <details ref={menu} className="screen-nav-menu" key={pathname}>
            <summary aria-label={isAuthenticated ? "Account and navigation" : "More navigation"}>
              {isAuthenticated
                ? <span className="screen-avatar">{(user?.name || user?.email || "U").slice(0, 1).toUpperCase()}</span>
                : <FaBars aria-hidden="true" />}
            </summary>
            <div className="screen-nav-menu__panel">
              {mainLinks.map(([href, name]) => <NavLink className="screen-nav-menu__mobile" key={href} to={href} onClick={closeMenu}>{name}</NavLink>)}
              <NavLink to="/intro" onClick={closeMenu}>Logo reveal</NavLink>
              <NavLink to="/demo" onClick={closeMenu}>Interactive demo</NavLink>
              {isAuthenticated && <>
                <NavLink to="/watch-party" onClick={closeMenu}>Watch Party</NavLink>
                <NavLink to="/my-list" className="screen-nav-menu__mobile" onClick={closeMenu}>My List</NavLink>
                <NavLink to="/history" onClick={closeMenu}>Watch history</NavLink>
                <NavLink to="/profile" onClick={closeMenu}><FaUser aria-hidden="true" /> Profile</NavLink>
                <NavLink to="/settings" onClick={closeMenu}>Settings</NavLink>
                {isAdmin && <NavLink to="/admin" onClick={closeMenu}>Admin studio</NavLink>}
                <button type="button" onClick={() => { closeMenu(); logout(); }}>Sign out</button>
              </>}
            </div>
          </details>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
