import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { categoryLabel, productCategories, serviceCategories } from "../constants/businessCategories.js";
import { readApiResponse } from "../utils/apiResponse.js";
import { apiUrl } from "../utils/apiUrl.js";

const inputClass = "w-full rounded-lg border border-neutral-600 bg-neutral-800 px-4 py-3 text-white outline-none focus:border-amber-500";
const emptyCategories = [];

export default function BusinessListings() {
  const [profile, setProfile] = useState(null);
  const [listings, setListings] = useState([]);
  const [kind, setKind] = useState("product");
  const [category, setCategory] = useState("");
  const [form, setForm] = useState({ title: "", description: "", price: "" });
  const [photos, setPhotos] = useState([]);
  const [photoPreviews, setPhotoPreviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const productSlugs = profile?.productCategories || emptyCategories;
  const serviceSlugs = profile?.serviceCategories || emptyCategories;
  const availableKinds = useMemo(() => [
    ...(productSlugs.length ? ["product"] : []),
    ...(serviceSlugs.length ? ["service"] : []),
  ], [productSlugs, serviceSlugs]);
  const categories = useMemo(() => kind === "product"
    ? productCategories.filter((item) => productSlugs.includes(item.slug))
    : serviceCategories.filter((item) => serviceSlugs.includes(item.slug)), [kind, productSlugs, serviceSlugs]);

  useEffect(() => {
    const previews = photos.map((photo) => URL.createObjectURL(photo));
    setPhotoPreviews(previews);
    return () => previews.forEach((preview) => URL.revokeObjectURL(preview));
  }, [photos]);

  const loadListings = async () => {
    const response = await fetch(apiUrl("/business/listings"), { credentials: "include" });
    const data = await readApiResponse(response);
    if (!response.ok) throw new Error(data.message || "Could not load listings.");
    setProfile(data.businessProfile);
    setListings(data.listings || []);
  };

  useEffect(() => {
    loadListings()
      .catch((loadError) => setError(loadError.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (availableKinds.length && !availableKinds.includes(kind)) setKind(availableKinds[0]);
  }, [availableKinds, kind]);

  useEffect(() => {
    if (categories.length && !categories.some((item) => item.slug === category)) setCategory(categories[0].slug);
    else if (!categories.length) setCategory("");
  }, [kind, categories, category]);

  const postListing = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      let imageUrls = [];
      if (photos.length) {
        const signatureResponse = await fetch(apiUrl("/business/listings/upload-signature"), {
          method: "POST", credentials: "include",
        });
        const signatureData = await readApiResponse(signatureResponse);
        if (!signatureResponse.ok) throw new Error(signatureData.message || "Could not prepare photo upload.");

        imageUrls = await Promise.all(photos.map(async (photo) => {
          const uploadForm = new FormData();
          uploadForm.append("file", photo);
          uploadForm.append("api_key", signatureData.apiKey);
          uploadForm.append("timestamp", signatureData.timestamp);
          uploadForm.append("folder", signatureData.folder);
          uploadForm.append("signature", signatureData.signature);
          const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${signatureData.cloudName}/image/upload`, {
            method: "POST", body: uploadForm,
          });
          const uploadData = await uploadResponse.json();
          if (!uploadResponse.ok) throw new Error(uploadData.error?.message || "A photo could not be uploaded.");
          return uploadData.secure_url;
        }));
      }
      const response = await fetch(apiUrl("/business/listings"), {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, category, title: form.title, description: form.description, price: form.price, imageUrls }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.message || "Could not post listing.");
      setListings((current) => [data.listing, ...current]);
      setForm({ title: "", description: "", price: "" });
      setPhotos([]);
    } catch (postError) { setError(postError.message); }
    finally { setSaving(false); }
  };

  const removeListing = async (listingId) => {
    setError("");
    try {
      const response = await fetch(apiUrl(`/business/listings/${listingId}`), { method: "DELETE", credentials: "include" });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.message || "Could not remove listing.");
      setListings((current) => current.filter((listing) => listing._id !== listingId));
    } catch (removeError) { setError(removeError.message); }
  };

  if (loading) return <div className="flex min-h-[70vh] items-center justify-center bg-neutral-950 text-amber-400">Loading your listings…</div>;
  if (!profile) {
    const isBusinessOnly = error.toLowerCase().includes("business accounts only");
    return <main className="flex min-h-[70vh] flex-col items-center justify-center gap-4 bg-neutral-950 px-5 text-center text-white"><h1 className="text-2xl font-semibold">Business listings</h1><p>{error || "This page is only available to business accounts."}</p><Link to={isBusinessOnly ? "/" : "/login"} className="rounded-full bg-amber-500 px-5 py-2 font-semibold text-black">{isBusinessOnly ? "Back to home" : "Log in"}</Link></main>;
  }

  return (
    <main className="min-h-[70vh] bg-neutral-950 px-4 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-sm uppercase tracking-[0.2em] text-amber-400">Business dashboard</p><h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Manage listings</h1><p className="mt-2 text-neutral-400">Post products or services into the categories selected on your business profile.</p></div>
          <Link to="/profile/me" className="rounded-lg border border-white/30 px-4 py-2 hover:border-amber-400 hover:text-amber-400">Business profile</Link>
        </div>

        {error && <p role="alert" className="mb-5 rounded-lg border border-red-800 bg-red-950/50 p-3 text-red-300">{error}</p>}
        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <form onSubmit={postListing} className="space-y-4 rounded-2xl border border-neutral-700 bg-neutral-900 p-5 sm:p-7">
            <h2 className="text-xl font-semibold text-amber-400">Post a listing</h2>
            {!availableKinds.length ? <div className="rounded-lg border border-amber-700/50 bg-amber-950/30 p-4 text-sm text-amber-100">Choose at least one product or service category in your <Link className="underline" to="/profile/me">business profile</Link> before posting.</div> : <>
              {availableKinds.length > 1 && <div><label className="mb-1 block text-sm text-neutral-300" htmlFor="kind">Listing type</label><select id="kind" className={inputClass} value={kind} onChange={(event) => setKind(event.target.value)}><option value="product">Product</option><option value="service">Service</option></select></div>}
              <div><label className="mb-1 block text-sm text-neutral-300" htmlFor="category">Category</label><select id="category" className={inputClass} required value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.label}</option>)}</select></div>
              <div><label className="mb-1 block text-sm text-neutral-300" htmlFor="title">Title</label><input id="title" className={inputClass} required maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Handmade teak dining table" /></div>
              <div><label className="mb-1 block text-sm text-neutral-300" htmlFor="description">Description</label><textarea id="description" rows={4} maxLength={2000} className={inputClass} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
              <div><label className="mb-1 block text-sm text-neutral-300" htmlFor="price">Price (optional)</label><input id="price" className={inputClass} value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="e.g. ₹12,000 or Contact for quote" /></div>
              <div>
                <label className="mb-1 block text-sm text-neutral-300" htmlFor="listingPhotos">Photos (up to 8, 5 MB each)</label>
                <input id="listingPhotos" className={inputClass} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={(event) => {
                  const selected = Array.from(event.target.files || []);
                  if (selected.length > 8) setError("Choose up to 8 photos.");
                  else if (selected.some((photo) => photo.size > 5 * 1024 * 1024)) setError("Each photo must be 5 MB or smaller.");
                  else { setError(""); setPhotos(selected); }
                  event.target.value = "";
                }} />
                <p className="mt-1 text-xs text-neutral-500">JPG, PNG, WebP, or GIF. Photos upload securely when you post.</p>
                {photoPreviews.length > 0 && <div className="mt-3 flex flex-wrap gap-3">{photoPreviews.map((preview, index) => <div key={preview} className="relative"><img src={preview} alt={`Selected listing photo ${index + 1}`} className="h-20 w-20 rounded-lg object-cover" /><button type="button" onClick={() => setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index))} aria-label={`Remove photo ${index + 1}`} className="absolute -right-2 -top-2 rounded-full bg-red-600 px-2 py-1 text-xs">×</button></div>)}</div>}
              </div>
              <button disabled={saving || !categories.length} className="w-full rounded-full bg-amber-500 py-3 font-semibold text-black disabled:opacity-60">{saving ? "Posting…" : "Post listing"}</button>
            </>}
          </form>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Your listings <span className="text-sm font-normal text-neutral-400">({listings.length})</span></h2>
            {listings.length ? listings.map((listing) => <article key={listing._id} className="flex gap-4 rounded-2xl border border-neutral-700 bg-neutral-900 p-4">
              {listing.imageUrls?.[0] && <img src={listing.imageUrls[0]} alt="" className="h-24 w-24 shrink-0 rounded-lg object-cover" />}
              <div className="min-w-0 flex-1"><p className="text-xs uppercase tracking-wide text-amber-400">{listing.kind} · {categoryLabel(listing.kind, listing.category)}</p><h3 className="mt-1 text-lg font-semibold">{listing.title}</h3><p className="mt-1 line-clamp-2 text-sm text-neutral-400">{listing.description}</p>{listing.price && <p className="mt-2 text-sm">{listing.price}</p>}</div>
              <button onClick={() => removeListing(listing._id)} className="self-start text-sm text-red-300 hover:text-red-200">Delete</button>
            </article>) : <p className="rounded-xl border border-dashed border-neutral-700 p-6 text-neutral-400">You haven’t posted any listings yet.</p>}
          </section>
        </div>
      </div>
    </main>
  );
}
