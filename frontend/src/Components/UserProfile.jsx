import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import CategoryCheckboxes from "./CategoryCheckboxes.jsx";
import { categoryLabel, productCategories, serviceCategories } from "../constants/businessCategories.js";
import { uploadImage } from "../utils/cloudinaryUpload.js";
import RatingControl from "./RatingControl.jsx";
import { apiUrl } from "../utils/apiUrl.js";

const inputClass = "w-full rounded-lg border border-neutral-600 bg-neutral-800 px-3 py-2 text-white outline-none focus:border-amber-500";
const labelClass = "mb-1 block text-sm text-amber-400";
const emptyBusinessProfile = { businessName: "", description: "", businessType: "", registrationNo: "", categories: [], productCategories: [], serviceCategories: [], yearsOfExperience: 0, images: [], listings: [] };

function UserProfile() {
  const navigate = useNavigate();
  const location = useLocation();
  const userid = location.pathname.split("/")[2];
  const isOwnProfile = userid === "me";
  const [user, setUser] = useState(null);
  const [draft, setDraft] = useState(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profilePhotoUploading, setProfilePhotoUploading] = useState(false);
  const [workPhotosUploading, setWorkPhotosUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(apiUrl(`/profile/${userid}`), { credentials: "include" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not load this profile.");
        const loaded = {
          ...data.user,
          accountType: data.user.accountType || (data.user.register_as === "consumer" ? "customer" : "business"),
          businessProfile: { ...emptyBusinessProfile, ...(data.user.businessProfile || {}) },
          customerProfile: { interests: [], ...(data.user.customerProfile || {}) },
        };
        if (active) { setUser(loaded); setDraft(loaded); }
      })
      .catch((fetchError) => { if (active) setError(fetchError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [userid]);

  const setField = (field, value) => setDraft((current) => ({ ...current, [field]: value }));
  const setBusinessField = (field, value) => setDraft((current) => ({ ...current, businessProfile: { ...current.businessProfile, [field]: value } }));
  const handleProfilePhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setProfilePhotoUploading(true);
    setError("");
    try {
      const url = await uploadImage(file, "kutumb/profiles");
      setField("user_image_url", url);
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setProfilePhotoUploading(false);
    }
  };
  const handleBusinessPhotos = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    const currentImages = Array.isArray(draft.businessProfile.images) ? draft.businessProfile.images : [];
    if (files.length + currentImages.length > 8) {
      setError("Business profiles can have up to 8 work photos.");
      return;
    }
    setWorkPhotosUploading(true);
    setError("");
    try {
      const urls = await Promise.all(files.map((file) => uploadImage(file, "kutumb/business")));
      setBusinessField("images", [...currentImages, ...urls]);
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setWorkPhotosUploading(false);
    }
  };
  const changeBusinessType = (businessType) => setDraft((current) => ({
    ...current,
    businessProfile: {
      ...current.businessProfile,
      businessType,
      productCategories: businessType === "services" ? [] : current.businessProfile.productCategories || [],
      serviceCategories: businessType === "products" ? [] : current.businessProfile.serviceCategories || [],
    },
  }));
  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const editableBusinessProfile = { ...draft.businessProfile };
    delete editableBusinessProfile.listings;
    const businessProfile = draft.accountType === "business" ? {
      ...editableBusinessProfile,
      categories: [...new Set([...(draft.businessProfile.productCategories || []), ...(draft.businessProfile.serviceCategories || [])])],
      images: typeof draft.businessProfile.images === "string" ? draft.businessProfile.images.split(",").map((url) => url.trim()).filter(Boolean) : draft.businessProfile.images,
      yearsOfExperience: Number(draft.businessProfile.yearsOfExperience || 0),
    } : undefined;
    try {
      const response = await fetch(apiUrl(`/profile/${userid}/save-user`), {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: draft.name, contact: draft.contact, address: draft.address, user_image_url: draft.user_image_url, businessProfile,
          customerProfile: draft.accountType === "customer" ? draft.customerProfile : undefined }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save the profile.");
      const updated = { ...draft, ...data.user, businessProfile: { ...emptyBusinessProfile, ...(data.user.businessProfile || {}) } };
      setUser(updated); setDraft(updated); setEditing(false);
    } catch (saveError) { setError(saveError.message); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="flex min-h-[70vh] items-center justify-center bg-black text-amber-400">Loading profile…</div>;
  if (!user) return <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 bg-black p-6 text-white"><p>{error || "Profile not found."}</p><button onClick={() => navigate(-1)} className="rounded-lg bg-amber-500 px-4 py-2 text-black">Go back</button></div>;

  const isBusiness = user.accountType === "business";
  const profile = user.businessProfile || emptyBusinessProfile;
  const imageList = (value) => Array.isArray(value) ? value : String(value || "").split(",").map((item) => item.trim()).filter(Boolean);
  const contactPhone = String(user.contact || "").replace(/[^\d+]/g, "");
  const profileImage = editing ? draft.user_image_url : user.user_image_url;
  const displayImage = profileImage && profileImage !== "Not Specified" ? profileImage : "https://placehold.co/160x160/171717/F59E0B?text=Kutumb";

  return (
    <main className="min-h-[70vh] bg-black px-4 py-10 text-white">
      <div className="mx-auto max-w-5xl">
        <button onClick={() => navigate(-1)} className="mb-5 text-amber-400 hover:text-amber-300">← Back</button>
        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          <aside className="h-fit rounded-2xl border border-neutral-700 bg-neutral-900 p-7 text-center">
            <img src={displayImage} alt="Profile" className="mx-auto h-36 w-36 rounded-full border-4 border-amber-500 object-cover" />
            <h1 className="mt-4 text-2xl font-semibold text-amber-400">{isBusiness ? profile.businessName || user.name : user.name}</h1>
            <p className="mt-1 capitalize text-neutral-400">{user.accountType} account</p>
            {isBusiness && <p className="mt-2 text-sm text-neutral-300">{profile.businessType || "Business profile"}</p>}
            {isBusiness && !isOwnProfile && <div className="mt-4"><RatingControl targetType="business" ownerUserid={user.userid} summary={profile.ratingSummary} /></div>}
            {isOwnProfile && <button onClick={() => { setDraft(user); setEditing((value) => !value); setError(""); }} className="mt-6 w-full rounded-lg bg-amber-500 px-4 py-2 font-semibold text-black">{editing ? "Cancel editing" : "Edit profile"}</button>}
          </aside>

          <section className="rounded-2xl border border-neutral-700 bg-neutral-900 p-6 md:p-8">
            {error && <p role="alert" className="mb-5 rounded-lg border border-red-800 bg-red-950/50 p-3 text-red-300">{error}</p>}
            {editing ? <form onSubmit={saveProfile} className="space-y-6">
              <h2 className="text-2xl font-semibold text-amber-400">Edit {isBusiness ? "business" : "customer"} profile</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className={labelClass} htmlFor="name">{isBusiness ? "Account holder name" : "Full name"}</label><input id="name" className={inputClass} value={draft.name || ""} onChange={(e) => setField("name", e.target.value)} /></div>
                <div><label className={labelClass} htmlFor="contact">Phone</label><input id="contact" className={inputClass} value={draft.contact || ""} onChange={(e) => setField("contact", e.target.value)} /></div>
                <div><label className={labelClass} htmlFor="address">{isBusiness ? "Business address / service area" : "Address"}</label><input id="address" className={inputClass} value={draft.address || ""} onChange={(e) => setField("address", e.target.value)} /></div>
                <div className="sm:col-span-2 rounded-xl border border-neutral-700 bg-neutral-800/60 p-4">
                  <label className={labelClass} htmlFor="profilePhoto">Profile picture</label>
                  <div className="flex flex-wrap items-center gap-4">
                    <img src={displayImage} alt="Profile picture preview" className="h-20 w-20 rounded-full border-2 border-amber-500 object-cover" />
                    <div className="min-w-0 flex-1">
                      <input id="profilePhoto" className={inputClass} type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={profilePhotoUploading} onChange={handleProfilePhoto} />
                      <p className="mt-1 text-xs text-neutral-400">JPG, PNG, WebP, or GIF · 5 MB max. Your picture uploads now and is saved when you save your profile.</p>
                    </div>
                  </div>
                  {profilePhotoUploading && <p className="mt-2 text-sm text-amber-300">Uploading profile picture…</p>}
                </div>
              </div>
              {isBusiness ? <div className="space-y-4 border-t border-neutral-700 pt-5">
                <h3 className="text-xl font-semibold text-amber-400">Business details</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><label className={labelClass} htmlFor="businessName">Business name</label><input id="businessName" className={inputClass} value={draft.businessProfile.businessName || ""} onChange={(e) => setBusinessField("businessName", e.target.value)} /></div>
                  <div><label className={labelClass} htmlFor="businessType">Offer type</label><select id="businessType" className={inputClass} value={draft.businessProfile.businessType || ""} onChange={(e) => changeBusinessType(e.target.value)}><option value="">Choose</option><option value="products">Products</option><option value="services">Services</option><option value="both">Products and services</option></select></div>
                  <div><label className={labelClass} htmlFor="registrationNo">Registration number</label><input id="registrationNo" className={inputClass} value={draft.businessProfile.registrationNo || ""} onChange={(e) => setBusinessField("registrationNo", e.target.value)} /></div>
                  <div><label className={labelClass} htmlFor="yearsOfExperience">Years in business</label><input id="yearsOfExperience" type="number" min="0" className={inputClass} value={draft.businessProfile.yearsOfExperience || 0} onChange={(e) => setBusinessField("yearsOfExperience", e.target.value)} /></div>
                  <div className="sm:col-span-2 rounded-xl border border-neutral-700 bg-neutral-800/60 p-4">
                    <label className={labelClass} htmlFor="businessImages">Business and work photos (up to 8)</label>
                    <input id="businessImages" className={inputClass} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple disabled={workPhotosUploading} onChange={handleBusinessPhotos} />
                    <p className="mt-1 text-xs text-neutral-400">JPG, PNG, WebP, or GIF · 5 MB each. Photos upload now and save with your profile.</p>
                    {workPhotosUploading && <p className="mt-2 text-sm text-amber-300">Uploading work photos…</p>}
                    {Array.isArray(draft.businessProfile.images) && draft.businessProfile.images.length > 0 && <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{draft.businessProfile.images.map((url, index) => <div key={`${url}-${index}`} className="relative"><img src={url} alt={`Business work photo ${index + 1}`} className="h-28 w-full rounded-lg object-cover" /><button type="button" onClick={() => setBusinessField("images", draft.businessProfile.images.filter((_, photoIndex) => photoIndex !== index))} aria-label={`Remove business photo ${index + 1}`} className="absolute right-1 top-1 rounded-full bg-red-700 px-2 py-1 text-xs text-white">×</button></div>)}</div>}
                  </div>
                </div>
                {(draft.businessProfile.businessType === "products" || draft.businessProfile.businessType === "both") && <CategoryCheckboxes title="Product categories" options={productCategories} selected={draft.businessProfile.productCategories || []} onChange={(slug) => setBusinessField("productCategories", (draft.businessProfile.productCategories || []).includes(slug) ? draft.businessProfile.productCategories.filter((value) => value !== slug) : [...(draft.businessProfile.productCategories || []), slug])} />}
                {(draft.businessProfile.businessType === "services" || draft.businessProfile.businessType === "both") && <CategoryCheckboxes title="Service categories" options={serviceCategories} selected={draft.businessProfile.serviceCategories || []} onChange={(slug) => setBusinessField("serviceCategories", (draft.businessProfile.serviceCategories || []).includes(slug) ? draft.businessProfile.serviceCategories.filter((value) => value !== slug) : [...(draft.businessProfile.serviceCategories || []), slug])} />}
                <div><label className={labelClass} htmlFor="description">About the business</label><textarea id="description" rows="4" className={inputClass} value={draft.businessProfile.description || ""} onChange={(e) => setBusinessField("description", e.target.value)} /></div>
                <div className="rounded-xl border border-neutral-700 p-4">
                  <h4 className="font-semibold">Products and services</h4>
                  <p className="mt-1 text-sm text-neutral-400">Manage listings separately from your business profile.</p>
                  <Link to="/business/listings" className="mt-3 inline-flex rounded-lg bg-amber-500 px-4 py-2 font-semibold text-black">Manage listings</Link>
                </div>
              </div> : <div className="border-t border-neutral-700 pt-5">
                <label className={labelClass} htmlFor="interests">Interests (comma separated)</label>
                <input id="interests" className={inputClass} value={Array.isArray(draft.customerProfile.interests) ? draft.customerProfile.interests.join(", ") : draft.customerProfile.interests || ""} onChange={(e) => setDraft({ ...draft, customerProfile: { ...draft.customerProfile, interests: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) } })} />
              </div>}
              <button disabled={saving || profilePhotoUploading || workPhotosUploading} className="rounded-lg bg-amber-500 px-6 py-3 font-semibold text-black disabled:opacity-60">{saving ? "Saving…" : profilePhotoUploading || workPhotosUploading ? "Uploading photos…" : "Save profile"}</button>
            </form> : <>
              <h2 className="mb-6 text-2xl font-semibold text-amber-400">{isBusiness ? "Business profile" : "Customer profile"}</h2>
              <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                <ProfileValue label={isBusiness ? "Account holder" : "Name"} value={user.name} />
                <ProfileValue label="Email" value={user.email} />
                <ProfileValue label="Phone" value={user.contact} />
                <ProfileValue label={isBusiness ? "Business address / service area" : "Address"} value={user.address} />
                {isBusiness ? <>
                  <ProfileValue label="Business name" value={profile.businessName} />
                  <ProfileValue label="Offers" value={profile.businessType} />
                  <ProfileValue label="Product categories" value={(profile.productCategories || []).map((slug) => categoryLabel("product", slug)).join(", ")} />
                  <ProfileValue label="Service categories" value={(profile.serviceCategories || []).map((slug) => categoryLabel("service", slug)).join(", ")} />
                  <ProfileValue label="Years in business" value={profile.yearsOfExperience} />
                  <ProfileValue label="Registration number" value={profile.registrationNo} />
                  <div className="sm:col-span-2"><ProfileValue label="About" value={profile.description} /></div>
                </> : <ProfileValue label="Interests" value={imageList(user.customerProfile?.interests).join(", ")} />}
              </div>
              {isBusiness && <section className="mt-7 rounded-xl border border-amber-500/30 bg-black/30 p-5">
                <h3 className="text-lg font-semibold text-amber-300">Contact this business</h3>
                <p className="mt-1 text-sm text-neutral-400">Get in touch directly about a product, quote, or service.</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {contactPhone && <a href={`tel:${contactPhone}`} className="rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-black hover:bg-amber-300">Call {user.contact}</a>}
                  {user.email && <a href={`mailto:${user.email}`} className="rounded-full border border-amber-400 px-4 py-2 text-sm text-amber-200 hover:bg-amber-500 hover:text-black">Email business</a>}
                  {!contactPhone && !user.email && <p className="text-sm text-neutral-400">No public contact details have been added.</p>}
                </div>
              </section>}
              {isBusiness && <>
                {imageList(profile.images).length > 0 && <div className="mt-8"><h3 className="mb-3 text-lg font-semibold text-amber-400">Business and work photos</h3><div className="grid gap-3 sm:grid-cols-2">{imageList(profile.images).map((url, index) => <img key={`${url}-${index}`} src={url} alt={`Business work ${index + 1}`} className="h-48 w-full rounded-xl object-cover" loading="lazy" />)}</div></div>}
                <div className="mt-8"><h3 className="mb-3 text-lg font-semibold text-amber-400">Products and services</h3>{profile.listings?.length ? <div className="grid gap-4 sm:grid-cols-2">{profile.listings.map((listing, index) => <article key={listing._id || index} className="overflow-hidden rounded-xl border border-neutral-700 bg-neutral-800">{listing.imageUrls?.[0] && <img src={listing.imageUrls[0]} alt={listing.title} className="h-44 w-full object-cover" loading="lazy" />}<div className="p-4"><h4 className="text-lg font-semibold">{listing.title}</h4><p className="text-sm text-amber-400">{listing.category}{listing.price ? ` · ${listing.price}` : ""}</p><p className="mt-2 text-sm text-neutral-300">{listing.description}</p>{listing.imageUrls?.length > 1 && <div className="mt-3 flex gap-2 overflow-x-auto">{listing.imageUrls.slice(1).map((url, imageIndex) => <img key={`${url}-${imageIndex}`} src={url} alt={`${listing.title} ${imageIndex + 2}`} className="h-16 w-16 rounded object-cover" loading="lazy" />)}</div>}</div></article>)}</div> : <p className="text-neutral-400">No listings yet.</p>}</div>
              </>}
            </>}
          </section>
        </div>
      </div>
    </main>
  );
}

function ProfileValue({ label, value }) {
  return <div><div className="text-sm text-neutral-400">{label}</div><div className="mt-1 whitespace-pre-wrap break-words">{value || "Not added yet"}</div></div>;
}

export default UserProfile;
