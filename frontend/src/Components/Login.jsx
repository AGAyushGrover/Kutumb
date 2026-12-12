import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import loginBackground from "../assets/background.jpg";

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/login`, {
        method: 'POST',
        credentials: "include",
        headers: { 
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: formData.email, password: formData.password }),
      });
      const data = await response.json();
      if(data.success===false){

        alert(data.message);
        return;
      }
    // ✅ Send login request to backend
    console.log("Logging in:", formData);
    // Simulate login success:
    navigate("/"); // Or "/home", or any route after login
  };

  return (
    <main className="relative isolate flex min-h-[78vh] items-center justify-center overflow-hidden bg-neutral-950 px-4 py-10 text-white">
      <div className="absolute inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: `url(${loginBackground})` }} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/65 to-black/80" />
      <div className="w-full max-w-md rounded-2xl border border-white/20 bg-black/55 p-7 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-9">
        <form onSubmit={handleSubmit} className="space-y-6">
          <h2 className="text-3xl md:text-4xl font-serif mb-6 text-center">
            Login to Kutumb
          </h2>
          <input
            type="text"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
            required
            className="w-full rounded-lg border border-neutral-600 bg-neutral-800/80 px-4 py-3 outline-none focus:border-amber-500"
          />
          <input
            type="password"
            name="password"
            placeholder="Password"
            value={formData.password}
            onChange={handleChange}
            required
            className="w-full rounded-lg border border-neutral-600 bg-neutral-800/80 px-4 py-3 outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            className="w-full rounded-full bg-amber-500 py-3 font-semibold text-black transition hover:bg-amber-300"
          >
            Login
          </button>
        </form>
        <p className="mt-7 text-center text-sm text-neutral-400">
          Don't have an account?{" "}
          <Link
            to="/signup"
            className="text-amber-400 underline hover:text-amber-300"
          >
            Sign Up here
          </Link>
        </p>
      </div>
    </main>
  );
};

export default Login;
