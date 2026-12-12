const express=require("express");
const router =express.Router();



const {showUser,signUp, login,otpSender,verifyEmailOtp,isLoggedIn,logout,saveUser,filterData,getBusinessListings,createBusinessListing,deleteBusinessListing,getCategoryListings,signBusinessImageUpload}=require("../controllers/User");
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
router.get("/isLoggedIn",isLoggedIn);
router.post("/logout",logout);
router.get("/business/listings",getBusinessListings);
router.post("/business/listings/upload-signature",signBusinessImageUpload);
router.post("/business/listings",createBusinessListing);
router.delete("/business/listings/:listingId",deleteBusinessListing);
router.get("/listings/:kind",getCategoryListings);
router.get("/listings/:kind/:category",getCategoryListings);
router.patch("/profile/:userid/save-user", saveUser);
router.get("/filterdata/:type/:typeName" , filterData );

module.exports=router
