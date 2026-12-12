import React from "react";
import { Link, useLocation } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFacebookF, faInstagram, faXTwitter, faYoutube } from "@fortawesome/free-brands-svg-icons";
import logo from "../assets/kutumb-logo.png";

const Footer = () => {
  const { pathname } = useLocation();
  const hasCommerceBackground = pathname.startsWith("/service") || pathname.startsWith("/product");

  return (
  <footer className={`relative z-10 mt-auto w-full shrink-0 border-t border-white/10 text-white ${hasCommerceBackground ? "bg-black/55 backdrop-blur-sm" : "bg-neutral-950"}`}>
    <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
      <div>
        <Link to="/" className="mb-3 flex w-fit items-center gap-2">
          <img className="h-14 w-14 object-contain" src={logo} alt="" />
          <span className="font-serif text-2xl text-amber-400">KUTUMB</span>
        </Link>
        <p className="max-w-xs text-sm leading-6 text-neutral-400">Helping you build your dream home with trusted services, skilled professionals, and quality products.</p>
      </div>

      <div>
        <h2 className="mb-3 font-semibold text-amber-400">Explore</h2>
        <nav className="flex flex-col items-start gap-2 text-sm text-neutral-300">
          <Link className="hover:text-amber-300" to="/aboutus">About Kutumb</Link>
          <Link className="hover:text-amber-300" to="/product">Products</Link>
          <Link className="hover:text-amber-300" to="/service">Services</Link>
          <Link className="hover:text-amber-300" to="/contactus">Contact us</Link>
        </nav>
      </div>

      <div>
        <h2 className="mb-3 font-semibold text-amber-400">Your account</h2>
        <nav className="flex flex-col items-start gap-2 text-sm text-neutral-300">
          <Link className="hover:text-amber-300" to="/login">Log in</Link>
          <Link className="hover:text-amber-300" to="/signup">Create an account</Link>
        </nav>
      </div>

      <div>
        <h2 className="mb-3 font-semibold text-amber-400">Get in touch</h2>
        <p className="text-sm leading-6 text-neutral-300">9876543210<br />support@kutumbhomes.com</p>
        <div className="mt-4 flex items-center gap-4 text-amber-400" aria-label="Social media">
          {[faInstagram, faFacebookF, faYoutube, faXTwitter].map((icon, index) => <FontAwesomeIcon key={index} icon={icon} className="text-lg" />)}
        </div>
      </div>
    </div>

    <div className="border-t border-white/10 px-5 py-4 text-center text-xs text-neutral-500">
      © {new Date().getFullYear()} Kutumb. All rights reserved.
    </div>
  </footer>
  );
};

export default Footer;
