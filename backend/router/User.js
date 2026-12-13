const express=require("express");
const router =express.Router();



const {showUser,signUp,login,otpSender,verifyEmailOtp,sendPasswordResetOtp,verifyPasswordResetOtp,resetPassword,isLoggedIn,logout,saveUser,filterData,getBusinessListings,createBusinessListing,deleteBusinessListing,getCategoryListings,getListingDetails,signBusinessImageUpload,submitContactMessage,rateTarget,getFavorites,getFavoriteIds,addFavorite,removeFavorite}=require("../controllers/User");
const{auth}=require("../middlewares/authMiddlewares");

router.get("/test" ,auth ,(req,res)=>{
    res.status(200).json({
        success:true,
        message:"Entered test route successfully"

    })
})
// route.get("/student" ,auth ,isStudent,(req,res)=>{
//     res.status(200).json({
//         success:true,
//         message:"Entered student route successfully"

//     })
// })
// route.get("/admin" ,auth ,isAdmin,(req,res)=>{
//     res.status(200).json({
//         success:true,
//         message:"Entered admin route successfully"

//     })
// })


router.post("/login",login);
router.post("/signUp",signUp);
router.get("/profile/:userid", showUser);
router.post("/signUp/send-otp",otpSender);
router.post("/signUp/verify-otp",verifyEmailOtp);
router.post("/password/send-otp",sendPasswordResetOtp);
router.post("/password/verify-otp",verifyPasswordResetOtp);
router.post("/password/reset",resetPassword);
router.post("/ratings/business/:ownerUserid",(req,res)=>rateTarget(req,res,"business"));
router.post("/ratings/listing/:ownerUserid/:targetId",(req,res)=>rateTarget(req,res,"listing"));
router.get("/favorites",getFavorites);
router.get("/favorites/ids",getFavoriteIds);
router.post("/favorites",addFavorite);
router.delete("/favorites/:ownerUserid/:listingId",removeFavorite);
router.post("/contact",submitContactMessage);
router.get("/isLoggedIn",isLoggedIn);
router.post("/logout",logout);
router.get("/business/listings",getBusinessListings);
router.post("/business/listings/upload-signature",signBusinessImageUpload);
router.post("/uploads/signature",signBusinessImageUpload);
router.post("/business/listings",createBusinessListing);
router.delete("/business/listings/:listingId",deleteBusinessListing);
router.get("/listings/:kind",getCategoryListings);
router.get("/listings/:kind/:category",getCategoryListings);
router.get("/listing/:ownerUserid/:listingId",getListingDetails);
router.patch("/profile/:userid/save-user", saveUser);
router.get("/filterdata/:type/:typeName" , filterData );

module.exports=router
