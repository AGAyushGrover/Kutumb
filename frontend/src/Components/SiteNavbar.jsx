import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import logo from "../assets/kutumb-logo.png";
import { apiUrl } from "../utils/apiUrl.js";

const links = [
  ["Home", "/"],
  ["Products", "/product"],
  ["Services", "/service"],
  ["About", "/aboutus"],
  ["Contact", "/contactus"],
];

export default function SiteNavbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [loggedIn, setLoggedIn] = useState(false);
  const [accountType, setAccountType] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(apiUrl("/isLoggedIn"), { credentials: "include" })
      .then((response) => response.ok ? response.json() : { loggedIn: false })
      .then((data) => {
        if (!active) return;
        setLoggedIn(Boolean(data.loggedIn));
        setAccountType(data.accountType || null);
      })
      .catch(() => { if (active) { setLoggedIn(false); setAccountType(null); } });
    return () => { active = false; };
  }, [location.pathname]);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const logout = async () => {
    try {
      const response = await fetch(apiUrl("/logout"), { method: "POST", credentials: "include" });
      if (!response.ok) throw new Error("Could not log out. Please try again.");
      setLoggedIn(false);
      setAccountType(null);
      setMenuOpen(false);
      navigate("/");
    } catch (error) {
      window.alert(error.message);
    }
  };

  const linkClass = (path) => `rounded-md px-2 py-2 transition hover:text-amber-400 ${location.pathname === path ? "text-amber-400" : "text-white"}`;

  return (
    <header className="sticky top-0 z-[100] w-full border-b border-white/10 bg-neutral-950/95 text-white shadow-lg shadow-black/20 backdrop-blur-md">
      <div className="mx-auto flex min-h-[76px] max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-7">
        <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Kutumb home">
          <img src={logo} alt="" className="h-12 w-12 object-contain sm:h-14 sm:w-14" />
          <span className="font-serif text-2xl tracking-wide text-amber-400 sm:text-3xl">KUTUMB</span>
        </Link>

        <nav className="hidden items-center gap-3 text-sm font-medium xl:flex xl:gap-5">
          {links.map(([label, path]) => <Link key={path} to={path} className={linkClass(path)}>{label}</Link>)}
        </nav>

        <div className="hidden items-center gap-2 xl:flex">
          {loggedIn ? <>
            <Link to="/favorites" className="rounded-full border border-rose-400/70 px-4 py-2 text-sm text-rose-200 transition hover:bg-rose-500 hover:text-black">Favorites</Link>
            {accountType === "business" && <Link to="/business/listings" className="rounded-full border border-amber-400/70 px-4 py-2 text-sm text-amber-300 transition hover:bg-amber-500 hover:text-black">Listings</Link>}
            <Link to="/profile/me" className="rounded-full border border-white/60 px-4 py-2 text-sm transition hover:border-amber-400 hover:text-amber-400">Profile</Link>
            <button onClick={logout} className="rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300">Log out</button>
          </> : <>
            <Link to="/login" className="rounded-full border border-white/60 px-4 py-2 text-sm transition hover:border-amber-400 hover:text-amber-400">Log in</Link>
            <Link to="/signup" className="rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-300">Sign up</Link>
          </>}
        </div>

        <button type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} className="rounded-md border border-white/40 p-2 text-white hover:border-amber-400 hover:text-amber-400 xl:hidden">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6"><path strokeLinecap="round" d={menuOpen ? "M6 6l12 12M18 6L6 18" : "M4 6h16M4 12h16M4 18h16"} /></svg>
        </button>
      </div>

      {menuOpen && <nav className="border-t border-white/10 bg-neutral-950 px-4 py-3 xl:hidden">
        <div className="mx-auto flex max-w-[1600px] flex-col">
          {links.map(([label, path]) => <Link key={path} to={path} className={linkClass(path)}>{label}</Link>)}
          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
            {loggedIn ? <><Link to="/favorites" className="rounded-full border border-rose-400/70 px-4 py-2 text-center text-rose-200">Favorites</Link>{accountType === "business" && <Link to="/business/listings" className="rounded-full border border-amber-400/70 px-4 py-2 text-center text-amber-300">Manage listings</Link>}<Link to="/profile/me" className="rounded-full border border-white/50 px-4 py-2 text-center">Profile</Link><button onClick={logout} className="rounded-full bg-amber-500 px-4 py-2 font-semibold text-black">Log out</button></> : <><Link to="/login" className="rounded-full border border-white/50 px-4 py-2 text-center">Log in</Link><Link to="/signup" className="rounded-full bg-amber-500 px-4 py-2 text-center font-semibold text-black">Sign up</Link></>}
          </div>
        </div>
      </nav>}
    </header>
  );
}
