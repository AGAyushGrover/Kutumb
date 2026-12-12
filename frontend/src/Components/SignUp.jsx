import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import signupBackground from "../assets/background.jpg";
import CategoryCheckboxes from "./CategoryCheckboxes.jsx";
import { productCategories, serviceCategories } from "../constants/businessCategories.js";
import { readApiResponse } from "../utils/apiResponse.js";

const inputClass = "w-full rounded-lg border border-neutral-600 bg-neutral-800 px-4 py-3 text-white outline-none focus:border-amber-500";
const labelClass = "mb-1 block text-sm text-amber-400";

export default function SignUp() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [accountType, setAccountType] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "", userid: "", contact: "", password: "", confirmPassword: "",
    businessName: "", businessType: "products", description: "", productCategories: [], serviceCategories: [], address: "",
  });

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const updateBusinessType = (businessType) => setForm((current) => ({
    ...current,
    businessType,
    productCategories: businessType === "services" ? [] : current.productCategories,
    serviceCategories: businessType === "products" ? [] : current.serviceCategories,
  }));
  const toggleCategory = (field, slug) => setForm((current) => ({
    ...current,
    [field]: current[field].includes(slug) ? current[field].filter((value) => value !== slug) : [...current[field], slug],
  }));
  const request = async (path, body) => {
    const backendUrl = import.meta.env.VITE_BACKEND_URL?.replace(/\/+$/, "");
    if (!backendUrl) throw new Error("The backend URL is not configured. Set VITE_BACKEND_URL in Vercel to your Render backend URL, then redeploy the frontend.");
    const response = await fetch(`${backendUrl}${path}`, {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const data = await readApiResponse(response);
    if (!response.ok || !data.success) throw new Error(data.message || "Request failed. Please try again.");
    return data;
  };

  const sendOtp = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await request("/signUp/send-otp", { email });
      setStep(3);
      alert("Verification code sent. Check your inbox and spam folder.");
    } catch (error) { alert(error.message); }
    finally { setBusy(false); }
  };

  const verifyOtp = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await request("/signUp/verify-otp", { email, otp });
      setVerificationToken(data.verificationToken);
      setStep(4);
    } catch (error) { alert(error.message); }
    finally { setBusy(false); }
  };

  const createAccount = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) return alert("Passwords do not match.");
    if (accountType === "business" && !form.businessName.trim()) return alert("Enter your business name.");
    if (accountType === "business" && form.businessType === "products" && !form.productCategories.length) return alert("Choose at least one product category.");
    if (accountType === "business" && form.businessType === "services" && !form.serviceCategories.length) return alert("Choose at least one service category.");
    if (accountType === "business" && form.businessType === "both" && !form.productCategories.length && !form.serviceCategories.length) return alert("Choose at least one product or service category.");
    setBusy(true);
    try {
      await request("/signUp", {
        email, verificationToken, accountType, name: form.name, userid: form.userid, contact: form.contact,
        password: form.password,
        businessProfile: accountType === "business" ? {
          businessName: form.businessName,
          businessType: form.businessType,
          description: form.description,
          productCategories: form.productCategories,
          serviceCategories: form.serviceCategories,
          address: form.address,
        } : undefined,
      });
      navigate("/");
    } catch (error) { alert(error.message); }
    finally { setBusy(false); }
  };

  const stepNames = ["Account type", "Email", "Verify", "Profile"];

  return (
    <main className="relative isolate flex min-h-[78vh] items-center justify-center overflow-hidden bg-neutral-950 px-4 py-10 text-white">
      <div className="absolute inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: `url(${signupBackground})` }} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/65 to-black/80" />
      <section className="w-full max-w-xl rounded-2xl border border-white/20 bg-black/55 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-9">
        <div className="mb-8 flex justify-between gap-2 text-xs sm:text-sm">
          {stepNames.map((name, index) => <div key={name} className={step === index + 1 ? "text-amber-400" : "text-neutral-500"}>{index + 1}. {name}</div>)}
        </div>
        {step === 1 && <>
          <h1 className="mb-2 text-center font-serif text-3xl">Join Kutumb</h1>
          <p className="mb-7 text-center text-neutral-400">Choose how you want to use Kutumb.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {[{ type: "customer", title: "Customer", text: "Find products and trusted service providers." }, { type: "business", title: "Business", text: "Showcase your business, products, or services." }].map((option) => (
              <button key={option.type} type="button" onClick={() => { setAccountType(option.type); setStep(2); }} className="rounded-xl border border-neutral-600 p-5 text-left transition hover:border-amber-500 hover:bg-neutral-800">
                <span className="block text-xl font-semibold text-amber-400">{option.title}</span><span className="mt-2 block text-sm text-neutral-300">{option.text}</span>
              </button>
            ))}
          </div>
        </>}
        {step === 2 && <form onSubmit={sendOtp} className="space-y-5">
          <h1 className="text-center font-serif text-3xl">Verify your email</h1>
          <p className="text-center text-neutral-400">We’ll send a one-time code to this address.</p>
          <div><label className={labelClass} htmlFor="email">Email address</label><input className={inputClass} id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <button disabled={busy} className="w-full rounded-full bg-amber-500 py-3 font-semibold text-black disabled:opacity-60">{busy ? "Sending…" : "Send verification code"}</button>
          <button type="button" onClick={() => setStep(1)} className="w-full text-sm text-neutral-400">Back</button>
        </form>}
        {step === 3 && <form onSubmit={verifyOtp} className="space-y-5">
          <h1 className="text-center font-serif text-3xl">Enter your code</h1>
          <p className="text-center text-neutral-400">Sent to {email}. The code expires in five minutes.</p>
          <input className={`${inputClass} text-center text-2xl tracking-[0.4em]`} aria-label="Verification code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} />
          <button disabled={busy} className="w-full rounded-full bg-amber-500 py-3 font-semibold text-black disabled:opacity-60">{busy ? "Checking…" : "Verify email"}</button>
          <button type="button" onClick={() => setStep(2)} className="w-full text-sm text-neutral-400">Change email</button>
        </form>}
        {step === 4 && <form onSubmit={createAccount} className="space-y-4">
          <h1 className="mb-5 text-center font-serif text-3xl">{accountType === "business" ? "Create your business account" : "Create your customer account"}</h1>
          <div><label className={labelClass} htmlFor="name">{accountType === "business" ? "Your name" : "Full name"}</label><input className={inputClass} id="name" name="name" required value={form.name} onChange={update} /></div>
          <div><label className={labelClass} htmlFor="userid">Username</label><input className={inputClass} id="userid" name="userid" required value={form.userid} onChange={update} /></div>
          <div><label className={labelClass} htmlFor="contact">Phone number</label><input className={inputClass} id="contact" name="contact" type="tel" value={form.contact} onChange={update} /></div>
          {accountType === "business" && <div className="space-y-4 rounded-xl border border-neutral-700 p-4">
            <h2 className="font-semibold text-amber-400">Business profile</h2>
            <div><label className={labelClass} htmlFor="businessName">Business name</label><input className={inputClass} id="businessName" name="businessName" required value={form.businessName} onChange={update} /></div>
            <div><label className={labelClass} htmlFor="businessType">What do you offer?</label><select className={inputClass} id="businessType" name="businessType" value={form.businessType} onChange={(event) => updateBusinessType(event.target.value)}><option value="products">Products</option><option value="services">Services</option><option value="both">Products and services</option></select></div>
            <div><label className={labelClass} htmlFor="description">About the business</label><textarea className={inputClass} id="description" name="description" rows={3} value={form.description} onChange={update} /></div>
            {(form.businessType === "products" || form.businessType === "both") && <CategoryCheckboxes title="Product categories" options={productCategories} selected={form.productCategories} onChange={(slug) => toggleCategory("productCategories", slug)} />}
            {(form.businessType === "services" || form.businessType === "both") && <CategoryCheckboxes title="Service categories" options={serviceCategories} selected={form.serviceCategories} onChange={(slug) => toggleCategory("serviceCategories", slug)} />}
            <div><label className={labelClass} htmlFor="address">Business address or service area</label><input className={inputClass} id="address" name="address" value={form.address} onChange={update} /></div>
          </div>}
          <div><label className={labelClass} htmlFor="password">Password (at least 8 characters)</label><input className={inputClass} id="password" name="password" type="password" autoComplete="new-password" minLength={8} required value={form.password} onChange={update} /></div>
          <div><label className={labelClass} htmlFor="confirmPassword">Confirm password</label><input className={inputClass} id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required value={form.confirmPassword} onChange={update} /></div>
          <button disabled={busy} className="w-full rounded-full bg-amber-500 py-3 font-semibold text-black disabled:opacity-60">{busy ? "Creating account…" : "Create account"}</button>
        </form>}
        <p className="mt-7 text-center text-sm text-neutral-400">Already have an account? <Link to="/login" className="text-amber-400 underline">Log in</Link></p>
      </section>
    </main>
  );
}
