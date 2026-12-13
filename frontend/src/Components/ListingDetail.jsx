import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import defaultCompanyLogo from "../assets/defaultCompanyLogo.jpg";
import { categoryLabel } from "../constants/businessCategories.js";
import { readApiResponse } from "../utils/apiResponse.js";
import FavoriteButton from "./FavoriteButton.jsx";
import RatingControl from "./RatingControl.jsx";
import { apiUrl } from "../utils/apiUrl.js";

export default function ListingDetail() {
  const { ownerUserid, listingId } = useParams();
  const [listing, setListing] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(apiUrl(`/listing/${encodeURIComponent(ownerUserid)}/${encodeURIComponent(listingId)}`), { credentials: "include" })
      .then(readApiResponse)
      .then((data) => {
        if (!data.success) throw new Error(data.message || "Could not load this listing.");
        if (active) { setListing(data.listing); setSelectedImage(0); }
      })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [ownerUserid, listingId]);

  if (loading) return <main className="flex min-h-[70vh] items-center justify-center bg-neutral-950 text-amber-300">Loading listing…</main>;
  if (error || !listing) return <main className="flex min-h-[70vh] flex-col items-center justify-center gap-4 bg-neutral-950 px-5 text-center text-white"><p role="alert">{error || "Listing not found."}</p><Link to="/product" className="text-amber-300 underline">Browse listings</Link></main>;

  const business = listing.business || {};
  const images = listing.imageUrls?.length ? listing.imageUrls : [business.user_image_url && business.user_image_url !== "Not Specified" ? business.user_image_url : defaultCompanyLogo];
  const phone = String(business.contact || "").replace(/[^\d+]/g, "");

  return <main className="min-h-[75vh] bg-neutral-950 px-4 py-10 text-white sm:px-8">
    <div className="mx-auto max-w-6xl">
      <Link to={`/${listing.kind}/${listing.category}`} className="text-sm text-amber-300 hover:underline">← {categoryLabel(listing.kind, listing.category)}</Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <section>
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-neutral-900">
            <img src={images[selectedImage] || images[0]} alt={listing.title} className="h-[320px] w-full object-cover sm:h-[480px]" />
          </div>
          {images.length > 1 && <div className="mt-3 flex gap-3 overflow-x-auto pb-2">{images.map((image, index) => <button key={`${image}-${index}`} type="button" onClick={() => setSelectedImage(index)} aria-label={`Show image ${index + 1}`} aria-pressed={selectedImage === index} className={`shrink-0 overflow-hidden rounded-lg border-2 ${selectedImage === index ? "border-amber-400" : "border-transparent"}`}><img src={image} alt={`${listing.title} photo ${index + 1}`} className="h-20 w-24 object-cover" /></button>)}</div>}
        </section>

        <section className="space-y-5">
          <p className="text-xs uppercase tracking-[0.18em] text-amber-400">{categoryLabel(listing.kind, listing.category)} · {listing.kind}</p>
          <h1 className="text-3xl font-semibold sm:text-4xl">{listing.title}</h1>
          {listing.price && <p className="text-2xl font-medium">{listing.price}</p>}
          <p className="whitespace-pre-wrap leading-relaxed text-neutral-300">{listing.description || "No description provided."}</p>
          <div className="space-y-3 rounded-xl border border-white/10 bg-neutral-900 p-4">
            <h2 className="font-semibold text-neutral-200">Rate this listing</h2>
            <RatingControl targetType="listing" ownerUserid={business.userid} targetId={listing._id} summary={listing.rating} />
            <FavoriteButton listing={listing} />
          </div>
          <section className="rounded-xl border border-amber-500/30 bg-neutral-900 p-5">
            <p className="mb-2 text-xs uppercase tracking-wider text-neutral-400">Listed by</p>
            <Link to={`/profile/${business.userid}`} title="Open public business profile" className="group inline-flex items-center gap-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400">
              <img src={business.user_image_url && business.user_image_url !== "Not Specified" ? business.user_image_url : defaultCompanyLogo} alt="" className="h-12 w-12 rounded-full object-cover" />
              <span><span className="block text-lg font-semibold text-amber-300 group-hover:underline">{business.businessName || business.name}</span><span className="text-xs text-neutral-400 group-hover:text-amber-200">View public profile →</span></span>
            </Link>
            <div className="mt-4 space-y-3 border-t border-neutral-700 pt-4">
              <RatingControl targetType="business" ownerUserid={business.userid} summary={business.ratingSummary} />
              {business.address && business.address !== "Not Specified" && <p className="text-sm text-neutral-300">{business.address}</p>}
              {business.description && <p className="text-sm text-neutral-300">{business.description}</p>}
              <div className="flex flex-wrap gap-3">
                {phone && <a href={`tel:${phone}`} className="rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-black hover:bg-amber-300">Call business</a>}
                {business.email && <a href={`mailto:${business.email}`} className="rounded-full border border-amber-400 px-4 py-2 text-sm text-amber-200 hover:bg-amber-500 hover:text-black">Email business</a>}
                <Link to={`/profile/${business.userid}`} className="rounded-full border border-white/30 px-4 py-2 text-sm hover:border-amber-400 hover:text-amber-300">Full business profile</Link>
              </div>
            </div>
          </section>
        </section>
      </div>

      {business.images?.length > 0 && <section className="mt-12"><h2 className="mb-4 text-2xl font-semibold">More from {business.businessName || business.name}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{business.images.map((image, index) => <img key={`${image}-${index}`} src={image} alt={`${business.businessName || business.name} work photo ${index + 1}`} className="h-48 w-full rounded-xl object-cover" loading="lazy" />)}</div></section>}
    </div>
  </main>;
}
