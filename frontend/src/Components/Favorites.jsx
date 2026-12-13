import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import defaultCompanyLogo from "../assets/defaultCompanyLogo.jpg";
import { categoryLabel } from "../constants/businessCategories.js";
import { readApiResponse } from "../utils/apiResponse.js";
import FavoriteButton from "./FavoriteButton.jsx";
import RatingControl from "./RatingControl.jsx";
import { apiUrl } from "../utils/apiUrl.js";

export default function Favorites() {
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(apiUrl("/favorites"), { credentials: "include" })
      .then(readApiResponse)
      .then((data) => {
        if (!data.success) throw new Error(data.message || "Could not load your favorites.");
        if (active) setFavorites(data.favorites || []);
      })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <main className="min-h-[70vh] bg-neutral-950 px-4 py-10 text-white sm:px-8">
    <div className="mx-auto max-w-6xl">
      <p className="text-sm uppercase tracking-[0.2em] text-amber-400">Your saved listings</p>
      <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Favorites</h1>
      <p className="mt-2 text-neutral-400">Products and services you’ve saved for later.</p>
      {loading && <p className="mt-8 text-neutral-300">Loading your favorites…</p>}
      {!loading && error && <div role="alert" className="mt-8 rounded-xl border border-amber-800 bg-amber-950/40 p-5 text-amber-100">{error.includes("Log in") ? <>Please <Link to="/login" className="underline">log in</Link> to see your favorites.</> : error}</div>}
      {!loading && !error && favorites.length === 0 && <div className="mt-8 rounded-xl border border-dashed border-neutral-700 p-8 text-neutral-300">You haven’t saved any listings yet. Browse <Link to="/product" className="text-amber-300 underline">products</Link> or <Link to="/service" className="text-amber-300 underline">services</Link> and tap “Add to favorites”.</div>}
      {!loading && !error && favorites.length > 0 && <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {favorites.map((listing) => <article key={`${listing.business.userid}:${listing._id}`} role="link" tabIndex={0} onClick={() => navigate(`/listing/${listing.business.userid}/${listing._id}`)} onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); navigate(`/listing/${listing.business.userid}/${listing._id}`); } }} className="cursor-pointer overflow-hidden rounded-xl border border-white/15 bg-neutral-900 shadow-lg">
          <Link to={`/listing/${listing.business.userid}/${listing._id}`} aria-label={`Open ${listing.title} details`}><img src={listing.imageUrls?.[0] || (listing.business?.user_image_url && listing.business.user_image_url !== "Not Specified" ? listing.business.user_image_url : defaultCompanyLogo)} alt={listing.title} className="h-48 w-full object-cover" /></Link>
          <div className="space-y-3 p-5">
            <Link onClick={(event) => event.stopPropagation()} to={`/${listing.kind}/${listing.category}`} className="text-xs uppercase tracking-wide text-amber-400">{categoryLabel(listing.kind, listing.category)}</Link>
            <h2 className="text-xl font-semibold"><Link to={`/listing/${listing.business.userid}/${listing._id}`} className="hover:text-amber-300 hover:underline">{listing.title}</Link></h2>
            {listing.price && <p className="font-medium">{listing.price}</p>}
            <p className="line-clamp-3 text-sm text-neutral-300">{listing.description}</p>
            <p className="text-sm text-neutral-400">By <Link onClick={(event) => event.stopPropagation()} to={`/profile/${listing.business.userid}`} title="Open public business profile" className="text-amber-200 hover:underline">{listing.business?.businessName || listing.business?.name}</Link></p>
            <RatingControl targetType="business" ownerUserid={listing.business.userid} summary={listing.business.ratingSummary} />
            <RatingControl targetType="listing" ownerUserid={listing.business.userid} targetId={listing._id} summary={listing.rating} />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link onClick={(event) => event.stopPropagation()} to={`/${listing.kind}/${listing.category}`} className="text-sm text-amber-300 underline">Open category</Link>
              <FavoriteButton listing={listing} onChange={(isFavorite) => { if (!isFavorite) setFavorites((current) => current.filter((item) => !(item.business.userid === listing.business.userid && item._id === listing._id))); }} />
            </div>
          </div>
        </article>)}
      </div>}
    </div>
  </main>;
}
