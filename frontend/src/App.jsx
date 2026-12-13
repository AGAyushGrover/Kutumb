// src/App.jsx
import 'leaflet/dist/leaflet.css';
import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import HomePage from './Components/Homepage.jsx';
import Services from './Components/Services.jsx';
import  Contact  from './Components/Contact.jsx';
import Products from './Components/Product.jsx';
import AboutUs from './Components/AboutUs'; 
import ProductsType  from './Components/ProductsType.jsx';
import UserProfile from './Components/UserProfile.jsx';
import Login from './Components/Login.jsx';
import SignUp from './Components/SignUp.jsx';
import BusinessListings from './Components/BusinessListings.jsx';
import SiteNavbar from './Components/SiteNavbar.jsx';
import Footer from './Components/Footer.jsx';
import Favorites from './Components/Favorites.jsx';
import { FavoritesProvider } from './Components/FavoritesContext.jsx';
import ListingDetail from './Components/ListingDetail.jsx';

function SiteLayout() {
  const location = useLocation();
  const showHomeNavbar = location.pathname === "/";

  return (
    <FavoritesProvider><div className="flex min-h-screen flex-col bg-black">
      {!showHomeNavbar && <SiteNavbar />}
      <main className="relative z-10 flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/product/:typeName" element={<ProductsType/>}/>
          <Route path="/login" element={<Login/>} />
          <Route path="/signup" element={<SignUp/>}/>
          <Route path="/profile/:typeName" element={<UserProfile/>}/>
          <Route path="/business/listings" element={<BusinessListings/>}/>
          <Route path="/favorites" element={<Favorites/>}/>
          <Route path="/listing/:ownerUserid/:listingId" element={<ListingDetail/>}/>
          <Route path="/service" element={<Services />} />
          <Route path="/service/:typeName" element={<ProductsType title="Available Service Providers" />} />
          <Route path="/product" element={<Products />} />
          <Route path="/contactus" element={<Contact />} />
          <Route path="/aboutus" element={<AboutUs/>} />
        </Routes>
      </main>
      <Footer />
    </div></FavoritesProvider>
  );
}

function App() {
  return <Router><SiteLayout /></Router>;
}

export default App;
