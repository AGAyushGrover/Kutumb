import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import loginBackground from "../assets/background.jpg";
import { readApiResponse } from "../utils/apiResponse.js";
import { apiUrl } from "../utils/apiUrl.js";

const inputClass = "w-full rounded-lg border border-neutral-600 bg-neutral-800/80 px-4 py-3 text-white outline-none focus:border-amber-500";

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [mode, setMode] = useState("login");
  const [resetStep, setResetStep] = useState(1);
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const updateEmail = (event) => setFormData((current) => ({ ...current, email: event.target.value }));
  const apiRequest = async (path, body) => {
    const response = await fetch(apiUrl(path), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await readApiResponse(response);
    if (!response.ok || !data.success) throw new Error(data.message || "Request failed. Please try again.");
    return data;
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiRequest("/login", { email: formData.email, password: formData.password });
      navigate("/");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const sendResetOtp = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await apiRequest("/password/send-otp", { email: formData.email });
      setNotice(data.message);
      setResetStep(2);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const verifyResetOtp = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await apiRequest("/password/verify-otp", { email: formData.email, otp });
      setResetToken(data.resetToken);
      setNotice("Email verified. Choose a new password.");
      setResetStep(3);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const saveNewPassword = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await apiRequest("/password/reset", { email: formData.email, resetToken, password: newPassword });
      setMode("login");
      setResetStep(1);
      setFormData((current) => ({ ...current, password: "" }));
      setOtp("");
      setResetToken("");
      setNewPassword("");
      setConfirmPassword("");
      setNotice(data.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const startReset = () => {
    setMode("reset");
    setResetStep(1);
    setError("");
    setNotice("");
  };
  const cancelReset = () => {
    setMode("login");
    setResetStep(1);
    setError("");
    setNotice("");
    setOtp("");
    setResetToken("");
  };

  return (
    <main className="relative isolate flex min-h-[78vh] items-center justify-center overflow-hidden bg-neutral-950 px-4 py-10 text-white">
      <div className="absolute inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: `url(${loginBackground})` }} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/65 to-black/80" />
      <div className="w-full max-w-md rounded-2xl border border-white/20 bg-black/55 p-7 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-9">
        {error && <p role="alert" className="mb-5 rounded-lg border border-red-800 bg-red-950/60 p-3 text-sm text-red-200">{error}</p>}
        {notice && <p role="status" className="mb-5 rounded-lg border border-green-800 bg-green-950/60 p-3 text-sm text-green-200">{notice}</p>}

        {mode === "login" ? <form onSubmit={handleLogin} className="space-y-6">
          <h1 className="mb-6 text-center font-serif text-3xl md:text-4xl">Login to Kutumb</h1>
          <input type="email" name="email" placeholder="Email" autoComplete="email" value={formData.email} onChange={updateEmail} required className={inputClass} />
          <input type="password" name="password" placeholder="Password" autoComplete="current-password" value={formData.password} onChange={(event) => setFormData((current) => ({ ...current, password: event.target.value }))} required className={inputClass} />
          <div className="text-right"><button type="button" onClick={startReset} className="text-sm text-amber-300 underline hover:text-amber-200">Forgot or change password?</button></div>
          <button type="submit" disabled={busy} className="w-full rounded-full bg-amber-500 py-3 font-semibold text-black transition hover:bg-amber-300 disabled:opacity-60">{busy ? "Logging in…" : "Login"}</button>
        </form> : <>
          <h1 className="mb-2 text-center font-serif text-3xl">Reset your password</h1>
          <p className="mb-6 text-center text-sm text-neutral-300">Step {resetStep} of 3 · Verify your email before choosing a new password.</p>
          {resetStep === 1 && <form onSubmit={sendResetOtp} className="space-y-5">
            <label className="block text-sm text-amber-300" htmlFor="resetEmail">Account email</label>
            <input id="resetEmail" type="email" autoComplete="email" value={formData.email} onChange={updateEmail} required className={inputClass} />
            <button disabled={busy} className="w-full rounded-full bg-amber-500 py-3 font-semibold text-black disabled:opacity-60">{busy ? "Sending code…" : "Send verification code"}</button>
          </form>}
          {resetStep === 2 && <form onSubmit={verifyResetOtp} className="space-y-5">
            <p className="text-sm text-neutral-300">Enter the six-digit code sent to {formData.email}.</p>
            <input type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))} required className={`${inputClass} text-center text-2xl tracking-[0.4em]`} aria-label="Verification code" />
            <button disabled={busy} className="w-full rounded-full bg-amber-500 py-3 font-semibold text-black disabled:opacity-60">{busy ? "Verifying…" : "Verify code"}</button>
            <button type="button" onClick={() => setResetStep(1)} className="w-full text-sm text-neutral-300 underline">Use a different email</button>
          </form>}
          {resetStep === 3 && <form onSubmit={saveNewPassword} className="space-y-5">
            <input type="password" autoComplete="new-password" minLength={8} placeholder="New password (at least 8 characters)" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required className={inputClass} />
            <input type="password" autoComplete="new-password" minLength={8} placeholder="Confirm new password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required className={inputClass} />
            <button disabled={busy} className="w-full rounded-full bg-amber-500 py-3 font-semibold text-black disabled:opacity-60">{busy ? "Updating password…" : "Save new password"}</button>
          </form>}
          <button type="button" onClick={cancelReset} className="mt-4 w-full text-sm text-neutral-300 underline">Back to login</button>
        </>}

        <p className="mt-7 text-center text-sm text-neutral-400">Don’t have an account? <Link to="/signup" className="text-amber-400 underline hover:text-amber-300">Sign up</Link></p>
      </div>
    </main>
  );
};

export default Login;
