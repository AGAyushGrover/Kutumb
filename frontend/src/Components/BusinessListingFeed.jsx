import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import defaultCompanyLogo from "../assets/defaultCompanyLogo.jpg";
import { categoryLabel } from "../constants/businessCategories.js";
import { readApiResponse } from "../utils/apiResponse.js";
import FavoriteButton from "./FavoriteButton.jsx";
import RatingControl from "./RatingControl.jsx";
import { apiUrl } from "../utils/apiUrl.js";

export default function BusinessListingFeed({ kind }) {
  const navigate = useNavigate();
  const [listings, setListings] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(apiUrl(`/listings/${kind}`))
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
        {listings.map((listing) => <article key={listing._id} role="link" tabIndex={0} onClick={() => navigate(`/listing/${listing.business.userid}/${listing._id}`)} onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); navigate(`/listing/${listing.business.userid}/${listing._id}`); } }} className="cursor-pointer overflow-hidden rounded-xl border border-white/20 bg-black/65 shadow-lg backdrop-blur-sm">
          <Link to={`/listing/${listing.business.userid}/${listing._id}`} aria-label={`Open ${listing.title} details`}><img src={listing.imageUrls?.[0] || (listing.business?.user_image_url && listing.business.user_image_url !== "Not Specified" ? listing.business.user_image_url : defaultCompanyLogo)} alt={listing.title} className="h-48 w-full object-cover transition hover:scale-[1.02]" /></Link>
          <div className="p-5">
            <Link onClick={(event) => event.stopPropagation()} to={`/${kind}/${listing.category}`} className="text-xs uppercase tracking-wider text-amber-400 hover:text-amber-300">{categoryLabel(kind, listing.category)}</Link>
            <h3 className="mt-2 text-xl font-semibold"><Link to={`/listing/${listing.business.userid}/${listing._id}`} className="hover:text-amber-300 hover:underline">{listing.title}</Link></h3>
            {listing.price && <p className="mt-1 font-medium text-white">{listing.price}</p>}
            <p className="mt-2 line-clamp-3 text-sm text-neutral-300">{listing.description}</p>
            <p className="mt-4 text-sm text-neutral-400">By <Link onClick={(event) => event.stopPropagation()} to={`/profile/${listing.business.userid}`} title="Open public business profile" className="text-amber-200 hover:underline">{listing.business?.businessName || listing.business?.name}</Link></p>
            <RatingControl targetType="business" ownerUserid={listing.business.userid} summary={listing.business.ratingSummary} />
            <RatingControl targetType="listing" ownerUserid={listing.business.userid} targetId={listing._id} summary={listing.rating} />
            <FavoriteButton listing={listing} />
            <Link onClick={(event) => event.stopPropagation()} to={`/listing/${listing.business.userid}/${listing._id}`} className="mt-4 inline-flex rounded-full border border-amber-400 px-4 py-2 text-sm text-amber-300 hover:bg-amber-500 hover:text-black">View listing details</Link>
          </div>
        </article>)}
      </div>}
    </section>
  );
}
