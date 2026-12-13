import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLocationDot } from '@fortawesome/free-solid-svg-icons';
import {faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { useState,useEffect } from 'react';
import { Link } from 'react-router-dom';
import defaultCompanyLogo from "../assets/defaultCompanyLogo.jpg";
import { categoryLabel } from "../constants/businessCategories.js";
import { readApiResponse } from "../utils/apiResponse.js";
import FavoriteButton from "./FavoriteButton.jsx";
import RatingControl from "./RatingControl.jsx";
import { apiUrl } from "../utils/apiUrl.js";

function ProductsType({ title = "Available Suppliers" }) {

  const [searchBarValue,setSearchBarValue]=useState("");
  const [searchParameter ,setSearchParameter]=useState("");
  const [currentLocation,setCurrentLocation]=useState([28.6139,77.2090]);
  
  const location=useLocation();
  const navigate=useNavigate();
  const pathName=location.pathname;
  const type=pathName.split("/")[1];
  const typeName=pathName.split("/")[2];
  const [products, setProducts] = useState([]);

  
  useEffect(()=>{

    const fetchData = async () => {
    try {
      const response = await fetch(
        apiUrl(`/listings/${type}/${typeName}`),
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        }
      );
      const val = await readApiResponse(response);
      if (!response.ok) throw new Error(val.message || "Could not load listings.");
      setProducts(val.listings || []);
    } catch (error) {
      console.error("Error fetching:", error);
    }
  };

  fetchData();
    navigator.geolocation.getCurrentPosition(
      (position)=>{
        const {latitude,longitude}=position.coords;
        setCurrentLocation([latitude,longitude]);
      },
      ()=>{
        console.warn('Geolocatoin not allowed.Using defalut.')
      }
    );
  },[type, typeName]);


 
 const filteredProducts = products.filter((listing) => {
  const address = listing.business?.address || "";
  return !searchParameter || address.toLowerCase().includes(searchParameter.trim().toLowerCase());
 });

  
  return (
    <div className='relative flex min-h-[75vh] flex-col'>
    <div className=' relative  h-full w-full flex flex-col overflow-x-clip '>
    <div className="fixed inset-0 -z-10 bg-cover bg-center "
  style={{ backgroundImage: `url("https://i.pinimg.com/736x/ec/f2/57/ecf257e24648362b25563186975e7764.jpg")` }}
></div>  
    <div className='relative z-10 flex w-full flex-col items-center justify-between gap-4 border-b border-white/20 bg-black/60 px-4 py-4 text-white backdrop-blur-md md:flex-row md:px-8'>
   <h1 className='text-2xl font-semibold md:text-3xl'>{title}</h1>
   <div className='flex h-12 w-full max-w-md flex-row overflow-hidden rounded-full border border-white bg-[#2f3144]'>



{/* --------------------SEARCH BAR-------------------------- */}

    <input
     className='min-w-0 flex-1 px-4 text-white outline-none '
     placeholder='Search by area...'
     value={searchBarValue}
     onChange={(e)=>(setSearchBarValue(e.target.value))}

     />

    <button onClick={()=>{
      setSearchParameter(searchBarValue);
    }} 


    className='py-1 px-2 bg-amber-500 cursor-pointer'><FontAwesomeIcon icon={faMagnifyingGlass} style={{ color: "white", fontSize: '35px' }} />

    </button>

     </div>
    </div>

      <div className='relative flex min-h-[70vh] w-full flex-col lg:flex-row'>
      {/* items Section */}
      
        <div className='relative flex w-full flex-col items-center gap-4 px-3 py-4 lg:w-1/2 ' >

               {/* bg-white/10 backdrop-blur-md border border-white/30 shadow-md text-center rounded-xl */}
        {filteredProducts.map((listing)=>(
         <article key={listing._id} role="link" tabIndex={0} onClick={() => navigate(`/listing/${listing.business.userid}/${listing._id}`)} onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); navigate(`/listing/${listing.business.userid}/${listing._id}`); } }} className='flex w-full cursor-pointer items-stretch overflow-hidden rounded-xl border border-white/20 bg-black/55 backdrop-blur-md sm:w-[90%]'>
          <div className='w-[34%] shrink-0 sm:w-[38%]'>
            <Link to={`/listing/${listing.business.userid}/${listing._id}`} aria-label={`Open ${listing.title} details`}><img className='h-full min-h-[170px] w-full object-cover' src={listing.imageUrls?.[0] || (listing.business?.user_image_url && listing.business.user_image_url !== "Not Specified" ? listing.business.user_image_url : defaultCompanyLogo)} alt={listing.title}/></Link>
          </div>
          <div className='flex min-w-0 flex-1 flex-col gap-2 p-4'>
            <div className='text-xs uppercase tracking-wide text-amber-400'>{categoryLabel(type, listing.category)}</div>
            <h2 className='text-xl font-semibold text-white'><Link to={`/listing/${listing.business.userid}/${listing._id}`} className="hover:text-amber-300 hover:underline">{listing.title}</Link></h2>
            <p className='line-clamp-3 text-sm text-neutral-300'>{listing.description}</p>
            {listing.price && <p className='font-semibold text-white'>{listing.price}</p>}
            <div className='flex flex-wrap items-center gap-2 text-sm text-neutral-300'>
              <FontAwesomeIcon icon={faLocationDot} style={{ color: "#f59e0b" }}/>
              <span>{listing.business?.address || "Location not listed"}</span>
            </div>
            <p className='text-sm text-neutral-400'>Posted by <Link onClick={(event) => event.stopPropagation()} to={`/profile/${listing.business.userid}`} title="Open public business profile" className="text-amber-200 hover:underline">{listing.business?.businessName || listing.business?.name}</Link></p>
            <RatingControl targetType="business" ownerUserid={listing.business.userid} summary={listing.business.ratingSummary} />
            <RatingControl targetType="listing" ownerUserid={listing.business.userid} targetId={listing._id} summary={listing.rating} />
            <FavoriteButton listing={listing} />
            <Link onClick={(event) => event.stopPropagation()} className='mt-1 w-fit rounded-sm bg-amber-500 px-3 py-1 text-sm text-black' to={`/profile/${listing.business?.userid}`}>Business profile</Link>
          </div>
         </article>
        ))}
       {filteredProducts.length === 0 && (
  <div className=' absolute top-12 w-full h-full flex flex-col items-center justify-center'>
    <div className='w-[200px] opacity-80'>
      <img
        src='https://i.pinimg.com/736x/3b/3a/a9/3b3aa9036c0e577520a3376b336856c9.jpg'
        alt="No Result"
        className='w-full h-auto object-contain rounded-lg shadow-lg'
      

      />
      <div className='text-center text-2xl mt-4 text-amber-500'>No results found for your search!!!</div>
    </div>
  </div>
)}
        
      
        </div>

        {/* graph section */}
        <div className='relative h-[50vh] w-full lg:sticky lg:top-4 lg:h-[calc(100vh-110px)] lg:w-1/2'>
          {/* <div className=" grayscale-10  w-full h-[60%] overflow-hidden  ">
  <iframe
    className="w-full h-full border-0"
    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3497.9820360197295!2d77.11751939999999!3d28.749953299999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390d0138a74f7da7%3A0xf09fad683c23bd5d!2sDelhi%20Technological%20University!5e0!3m2!1sen!2sin!4v1751857922021!5m2!1sen!2sin"
    style={{ border: 0 }}
    allowFullScreen={true}
    loading="lazy"
    referrerPolicy="no-referrer-when-downgrade"
  ></iframe>
      </div> */}
      <div className="text-white h-full w-full">
  <MapContainer center={currentLocation} zoom={10} className="h-full w-full">
    <TileLayer
      attribution='&copy; OpenStreetMap contributors'
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    />
    {filteredProducts.map((listing) => {
      const lat = Number.parseFloat(listing.business?.coordinates?.lat?.$numberDecimal ?? listing.business?.coordinates?.lat);
      const lon = Number.parseFloat(listing.business?.coordinates?.lon?.$numberDecimal ?? listing.business?.coordinates?.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      return <Marker key={listing._id} position={[lat, lon]}>
        <Popup>
          <strong>{listing.title}</strong><br />
          {listing.business?.businessName || listing.business?.name}<br />
          {listing.business?.address}
        </Popup>
      </Marker>;
    })}
  </MapContainer>
</div>

        </div>

      </div>
    </div>

    </div>
    
   

  )
}

export default ProductsType
