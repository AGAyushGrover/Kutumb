import React, { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from "framer-motion";
import logo from "../assets/kutumb-logo.png";
import heroImage from "../assets/background.jpg";
import luxury1 from "../assets/luxury1.jpg";
import luxury2 from "../assets/luxury2.jpg";
import luxury3 from "../assets/luxury3.jpg";
import { apiUrl } from "../utils/apiUrl.js";

const HomePage = () => {
  const [showSidebar, setShowSidebar] = useState(false);
  const [showSecondSection, setShowSecondSection] = useState(false);
  const aboutRef = useRef(null);

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [accountType, setAccountType] = useState(null);

  useEffect(() => {
    async function checkLogin() {
      try {
        const response = await fetch(apiUrl("/isLoggedIn"), {
          method: "GET",
          credentials: "include",
        });
        if (!response.ok) {
          setIsLoggedIn(false);
          setAccountType(null);
          return;
        }
        const data = await response.json();
        setIsLoggedIn(Boolean(data.loggedIn));
        setAccountType(data.accountType || null);
      } catch (error) {
        console.error("Login check failed", error);
        setIsLoggedIn(false);
        setAccountType(null);
      }
    }
    checkLogin();
  }, []);

  // Keep the original homepage scroll interaction: reveal the side menu
  // after a short scroll, then show the story overlay after the hero.
  useEffect(() => {
    const handleScroll = () => {
      if (showSecondSection) return;
      if (window.scrollY > window.innerHeight) {
        setShowSidebar(false);
        setShowSecondSection(true);
      } else if (window.scrollY > 100) {
        setShowSidebar(true);
      } else {
        setShowSidebar(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [showSecondSection]);

  const handleLogoClick = () => {
    window.location.href = "/";
  };

  const handleLogout = async () => {
    try {
      const response = await fetch(apiUrl("/logout"), {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Could not log out. Please try again.");
      setIsLoggedIn(false);
      setAccountType(null);
    } catch (error) {
      console.error("Logout failed:", error);
      window.alert(error.message);
    }
  };

  const toggleSidebar = () => setShowSidebar((open) => !open);

  // ✅ Only About scroll: close when scrolled to bottom
  useEffect(() => {
    if (!showSecondSection) return;

    const el = aboutRef.current;
    if (!el) return;

    const handleAboutScroll = () => {
      if (el.scrollHeight - el.scrollTop <= el.clientHeight + 1) {
        setShowSecondSection(false);
        window.scrollTo({ top: 0, behavior: "smooth" }); // optional: reset scroll
      }
    };

    el.addEventListener("scroll", handleAboutScroll);
    return () => el.removeEventListener("scroll", handleAboutScroll);
  }, [showSecondSection]);

  const slides = [
    {
      image: luxury1,
      title: "Bespoke Design",
      text: "We blend tradition & modernity, ensuring your space feels elegant and truly yours."
    },
    {
      image: luxury2,
      title: "Premium Materials",
      text: "From marble to teak, we help you source the best — ensuring every detail feels premium."
    },
    {
      image: luxury3,
      title: "Authentic Craftsmanship",
      text: "Kutumb connects you to artisans & skilled workers who bring timeless designs alive with precision."
    }
  ];

  return (
    <div className="relative w-screen overflow-x-hidden">
      {/* Hero background */}
      <div
        className="fixed inset-0 bg-cover bg-center z-0"
        style={{ backgroundImage: `url(${heroImage})` }}
      />
      <div className="fixed inset-0 bg-black/40 z-0" />

      {/* Homepage navigation retains its original layout and menu interaction. */}
      <motion.header
        initial={{ y: -50 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.8 }}
        className="fixed top-0 left-0 z-50 flex w-full items-center justify-between bg-black/30 px-5 py-4 text-white backdrop-blur-md sm:px-8 sm:py-6"
      >
        <button onClick={handleLogoClick} className="flex items-center gap-3" aria-label="Kutumb home">
          <img src={logo} alt="Kutumb Logo" className="h-14 w-auto sm:h-20" />
          <span className="font-serif text-3xl sm:text-5xl">KUTUMB</span>
        </button>
        <div className="flex items-center gap-2 font-serif sm:gap-6">
          {isLoggedIn ? <>
            {accountType === "business" && <Link to="/business/listings" className="hidden rounded-full border border-amber-400 px-3 py-2 text-amber-300 transition hover:bg-amber-500 hover:text-black md:inline-flex">My listings</Link>}
            <Link to="/favorites" className="hidden rounded-full border border-rose-400 px-3 py-2 text-rose-200 transition hover:bg-rose-500 hover:text-black md:inline-flex">Favorites</Link>
            <Link to="/profile/me" className="rounded-md border-2 border-white px-2 py-1">PROFILE</Link>
            <button onClick={handleLogout} className="rounded-full border border-white px-3 py-2 transition hover:bg-white hover:text-black">Log out</button>
          </> : <>
            <Link to="/login" className="rounded-full border border-white px-3 py-2 transition hover:bg-white hover:text-black">Log in</Link>
            <Link to="/signup" className="rounded-full border border-white px-3 py-2 transition hover:bg-white hover:text-black">Sign up</Link>
          </>}
          <button onClick={toggleSidebar} aria-label="Toggle navigation menu" aria-expanded={showSidebar} className="rounded-full border border-white p-2 transition hover:bg-white hover:text-black">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </motion.header>

      {/* Scroll Container */}
      <div className="relative z-20 h-[400vh]">
        <motion.div
          className="fixed inset-0 z-10 flex flex-col items-end justify-end px-8 pb-16 md:px-20"
          animate={{ marginRight: showSidebar ? "25%" : "0%" }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
        >
          <h1 className="text-white text-8xl md:text-8xl lg:text-[12rem] font-serif tracking-tight text-right">
            KUTUMB
          </h1>
          <div className="max-w-md text-right text-white mt-4">
            <h2 className="text-lg md:text-2xl font-serif">
              Build smart. Find trusted workers, dealers & materials — all in one place.
            </h2>
            <p className="text-sm md:text-base leading-relaxed">
              Welcome to Kutumb, where design, sustainability and cultural depth
              create your dream home.
            </p>
            <p className="text-sm mt-6">SCROLL</p>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {showSidebar && !showSecondSection && <motion.aside
          key="homepage-sidebar"
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="fixed right-0 top-0 z-40 flex h-full w-1/4 min-w-[220px] flex-col items-center justify-center bg-black/60 backdrop-blur-md"
        >
          <nav className="space-y-4 text-lg text-white">
            <Link to="/" className="block hover:underline">Home</Link>
            <Link to="/aboutus" className="block hover:underline">About Us</Link>
            <Link to="/product" className="block hover:underline">Products</Link>
            <Link to="/service" className="block hover:underline">Services</Link>
            <Link to="/contactus" className="block hover:underline">Contact</Link>
            {isLoggedIn && accountType === "business" && <Link to="/business/listings" className="block text-amber-300 hover:underline">Manage listings</Link>}
            {isLoggedIn && <Link to="/favorites" className="block text-rose-200 hover:underline">Favorites</Link>}
          </nav>
        </motion.aside>}
      </AnimatePresence>

      {/* About Section */}
      <AnimatePresence>
        {showSecondSection && (
          <motion.div
            ref={aboutRef}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1 }}
            className="fixed inset-0 overflow-y-scroll bg-black z-30 pt-40 pb-20"
          >
            <motion.div
  initial={{ opacity: 0, y: 50 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 1.2, ease: "easeOut" }}
  className="text-lg md:text-xl text-gray-300 max-w-4xl mx-auto text-center"
>
            <div className="px-8 md:px-32 text-white font-serif text-center mb-32">
        <h2 className="text-4xl md:text-6xl mb-3">Welcome to Kutumb</h2>
        <h2 className="text-4xl md:text-3xl mb-6">Your Trusted Home Companion</h2>
        <p className="text-lg md:text-xl text-gray-300 max-w-4xl mx-auto">
          Finding skilled workers 👷‍♂, reliable dealers 🧱, and top-quality materials 🪵 for your dream home 🏠 shouldn’t be a hassle.  
Kutumb brings everything you need under one roof 🏡 — connecting you with trusted professionals 🤝 and premium products ✨,  
so you can build and renovate with confidence and ease.
        </p>
      </div>
      </motion.div>
            <div className="flex flex-col space-y-32 px-8 md:px-32">
              {slides.map((slide, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 100 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1 }}
                  className={`flex flex-col md:flex-row ${index % 2 !== 0 ? 'md:flex-row-reverse' : ''} items-center gap-12`}
                >
                  <img
                    src={slide.image}
                    alt={slide.title}
                    className="w-full md:w-1/2 rounded-lg shadow-2xl"
                  />
                  <div className="text-white font-serif md:w-1/2">
                    <h2 className="text-4xl md:text-5xl font-serif mb-4">{slide.title}</h2>
                    <p className="text-lg text-gray-300">{slide.text}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HomePage;
