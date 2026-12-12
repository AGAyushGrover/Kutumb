import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import defaultCompanyLogo from "../assets/defaultCompanyLogo.jpg";
import { categoryLabel } from "../constants/businessCategories.js";
import { readApiResponse } from "../utils/apiResponse.js";

export default function BusinessListingFeed({ kind }) {
  const [listings, setListings] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`${import.meta.env.VITE_BACKEND_URL}/listings/${kind}`)
      .then(readApiResponse)
      .then((data) => { if (active) setListings(data.listings || []); })
      .catch((loadError) => { if (active) setError(loadError.message); });
    return () => { active = false; };
  }, [kind]);

  return (
    <section className="relative z-10 mx-auto w-full max-w-7xl px-5 py-14 text-white md:px-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-amber-400">From Kutumb businesses</p>
          <h2 className="mt-2 text-3xl font-serif md:text-4xl">{kind === "product" ? "Recently listed products" : "Recently listed services"}</h2>
        </div>
        <p className="text-sm text-neutral-300">Explore listings by category</p>
      </div>

      {error ? <p role="alert" className="rounded-xl border border-red-800 bg-black/60 p-4 text-red-200">{error}</p> : listings.length === 0 ? (
        <p className="rounded-xl border border-white/20 bg-black/50 p-6 text-neutral-300">No {kind} listings have been posted yet.</p>
      ) : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {listings.map((listing) => <article key={listing._id} className="overflow-hidden rounded-xl border border-white/20 bg-black/65 shadow-lg backdrop-blur-sm">
          <img src={listing.imageUrls?.[0] || (listing.business?.user_image_url && listing.business.user_image_url !== "Not Specified" ? listing.business.user_image_url : defaultCompanyLogo)} alt={listing.title} className="h-48 w-full object-cover" />
          <div className="p-5">
            <Link to={`/${kind}/${listing.category}`} className="text-xs uppercase tracking-wider text-amber-400 hover:text-amber-300">{categoryLabel(kind, listing.category)}</Link>
            <h3 className="mt-2 text-xl font-semibold">{listing.title}</h3>
            {listing.price && <p className="mt-1 font-medium text-white">{listing.price}</p>}
            <p className="mt-2 line-clamp-3 text-sm text-neutral-300">{listing.description}</p>
            <p className="mt-4 text-sm text-neutral-400">{listing.business?.businessName || listing.business?.name}</p>
            <Link to={`/${kind}/${listing.category}`} className="mt-4 inline-flex rounded-full border border-amber-400 px-4 py-2 text-sm text-amber-300 hover:bg-amber-500 hover:text-black">See this category</Link>
          </div>
        </article>)}
      </div>}
    </section>
  );
}
