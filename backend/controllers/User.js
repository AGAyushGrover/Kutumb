const schema=require("../model/schema");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const EmailVerification = require("../model/EmailVerification");

const PRODUCT_CATEGORY_SLUGS = new Set(["plumber", "sanitary", "paint", "carpenter", "furniture", "construction", "electrical", "steel-works", "marble", "machinery"]);
const SERVICE_CATEGORY_SLUGS = new Set(["marble", "plumber", "painter", "carpenter", "interior-designer", "constructor", "electrician"]);

function getBusinessAccountType(kind) {
  return kind === "product" ? PRODUCT_CATEGORY_SLUGS : SERVICE_CATEGORY_SLUGS;
}

async function authenticatedUser(req) {
  if (!req.cookies.myCookie) return null;
  const decoded = jwt.verify(req.cookies.myCookie, process.env.SECRET_key);
  return schema.findOne({ email: decoded.email });
}

async function signBusinessImageUpload(req, res) {
  try {
    const user = await authenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Log in to upload listing photos." });
    if (accountTypeFor(user) !== "business") return res.status(403).json({ success: false, message: "Business accounts only." });

    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      return res.status(503).json({ success: false, message: "Photo uploads are not configured. Add Cloudinary credentials to the backend environment." });
    }
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = "kutumb/listings";
    const signature = crypto.createHash("sha1")
      .update(`folder=${folder}&timestamp=${timestamp}${CLOUDINARY_API_SECRET}`)
      .digest("hex");
    return res.json({ success: true, cloudName: CLOUDINARY_CLOUD_NAME, apiKey: CLOUDINARY_API_KEY, timestamp, folder, signature });
  } catch (error) {
    console.error("Could not sign image upload:", error);
    return res.status(error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" ? 401 : 500)
      .json({ success: false, message: "Could not prepare photo upload." });
  }
}

function publicListing(listing, business) {
  return {
    _id: listing._id,
    kind: listing.kind,
    category: listing.category,
    title: listing.title,
    description: listing.description,
    price: listing.price,
    imageUrls: listing.imageUrls || [],
    createdAt: listing.createdAt,
    business: {
      userid: business.userid,
      name: business.name,
      businessName: business.businessProfile?.businessName || business.name,
      address: business.address,
      user_image_url: business.user_image_url,
      coordinates: business.coordinates,
    },
  };
}

function accountTypeFor(user) {
  if (user.accountType) return user.accountType;
  return String(user.register_as || "").toLowerCase() === "consumer" ? "customer" : "business";
}





async function signUp(req,res){

   try{
    const { password, userid, name, contact, accountType, verificationToken } = req.body;
    const email = String(req.body.email || "").trim().toLowerCase();
    const normalizedAccountType = accountType === "business" ? "business" : accountType === "customer" ? "customer" : null;
    if (!email || !/^\S+@\S+\.\S+$/.test(email) || !password || password.length < 8 || !normalizedAccountType || !name?.trim() || !userid?.trim() || (normalizedAccountType === "business" && !req.body.businessProfile?.businessName?.trim())) {
      return res.status(400).json({ success: false, message: "Provide a valid email, a password with at least 8 characters, your name, and an account type." });
    }
    const inputBusinessProfile = normalizedAccountType === "business" ? (req.body.businessProfile || {}) : {};
    const productCategories = [...new Set((Array.isArray(inputBusinessProfile.productCategories) ? inputBusinessProfile.productCategories : []).filter((category) => PRODUCT_CATEGORY_SLUGS.has(category)))];
    const serviceCategories = [...new Set((Array.isArray(inputBusinessProfile.serviceCategories) ? inputBusinessProfile.serviceCategories : []).filter((category) => SERVICE_CATEGORY_SLUGS.has(category)))];
    if (normalizedAccountType === "business" && (
      (inputBusinessProfile.businessType === "products" && !productCategories.length)
      || (inputBusinessProfile.businessType === "services" && !serviceCategories.length)
      || (inputBusinessProfile.businessType === "both" && !productCategories.length && !serviceCategories.length)
    )) {
      return res.status(400).json({ success: false, message: "Choose at least one category for the products or services you offer." });
    }

    const verification = await EmailVerification.findOne({ email, verifiedAt: { $ne: null }, expiresAt: { $gt: new Date() } });
    const submittedTokenHash = verificationToken ? crypto.createHash("sha256").update(String(verificationToken)).digest("hex") : "";
    const tokenMatches = Boolean(verification && verification.verificationTokenHash && verificationToken
      && crypto.timingSafeEqual(Buffer.from(submittedTokenHash), Buffer.from(verification.verificationTokenHash)));
    if (!tokenMatches) {
      return res.status(400).json({ success: false, message: "Verify this email with the OTP before creating an account." });
    }
    const checkDb = await schema.findOne({email});
    const checkUserid = userid ? await schema.findOne({userid}) : null;
    if(checkDb){ 
        return res.status(400).json({
            success:false,
            message:"User already exists with this email"
        }
          
        )
    }
    if(checkUserid){
        return res.status(400).json({
            success:false,
            message:"User already exists with this user ID"
        });
    }
//   console.log("ok1");
    // secure password
    let hashPass;
    try{
        hashPass=await bcrypt.hash(password,10);
    }
    catch(err){
        return res.status(500).json({
            success:false,
            message:"ERROR in hashing pass"
        }); 
         
    }
    // console.log("ok2");

   
        const profileData = normalizedAccountType === "business" ? {
          ...inputBusinessProfile,
          productCategories,
          serviceCategories,
          categories: [...new Set([...productCategories, ...serviceCategories])],
        } : {};
        const user=await schema.create({
            email, password:hashPass, userid: userid?.trim(), name: name.trim(), contact,
            address: normalizedAccountType === "business" ? profileData.address || "" : "",
            accountType: normalizedAccountType,
            register_as: normalizedAccountType === "customer" ? "consumer" : (profileData.businessType === "products" ? "Product-supplier" : profileData.businessType === "both" ? "Open-to-all" : "Service-provider"),
            tags: normalizedAccountType === "business" ? profileData.categories : [],
            specification: normalizedAccountType === "business" ? profileData.categories.slice(0, 3) : [],
            businessProfile: normalizedAccountType === "business" ? profileData : undefined,
        });
        await EmailVerification.deleteOne({ _id: verification._id });

 const payload={ email:user.email, accountType:accountTypeFor(user) };
  const token =jwt.sign( payload , process.env.SECRET_key,   {expiresIn:"2h"});
  // user.password=undefined;
  // user.token=token;
  return res.cookie("myCookie", token, {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge:  2 * 60 * 60 * 1000
  }).status(200).json({
    success:true,
    message:"Entered successfully",
  })

    }

    catch(error){
        console.error(error);
        return res.status(500).json({
        success:false,
        message:"User cannot be registered. Please try again later."
       })
    }

}
                    //   login section
async function login(req,res){
    try{
        const {email,password}=req.body;

    if(!email || !password){
         return res.status(404).json({
            success:false,
            message:"Fill neccessary details"
         })   
         }

         const user= await schema.findOne({email});
  if(!user){
    return res.status(404).json({
        success:false,
        message:"User not registerd SignUp first!!!"
    })
  }
  const isOk=await bcrypt.compare(password,user.password)
  if( !isOk){
    return res.status(404).json({
        success:false,
        message:"Password is not correct"
    })
  }

  const payload={ email:user.email, accountType:accountTypeFor(user) };
  const token =jwt.sign( payload , process.env.SECRET_key,   {expiresIn:"2h"});
  user.password=undefined;
  user.token=token;
  return res.cookie("myCookie", token, {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 200 * 60 * 1000 // 200 minutes
  }).status(200).json({
    success:true,
    message:"Loggged successfully"
  })



    }
    catch(error){
       return res.status(404).json({
            message:"some error occured"
        })
    }
    


}

async function showUser(req,res){
  try {
    let user;
    if (req.params.userid === "me") {
      if (!req.cookies.myCookie) return res.status(401).json({ success: false, message: "Please log in to view your profile." });
      const decoded = jwt.verify(req.cookies.myCookie, process.env.SECRET_key);
      user = await schema.findOne({ email: decoded.email });
    } else {
      user = await schema.findOne({ userid: req.params.userid });
    }
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    const safeUser = user.toObject();
    delete safeUser.password;
    delete safeUser.__v;
    safeUser.accountType = accountTypeFor(safeUser);
    if (safeUser.accountType === "customer" && req.params.userid !== "me") return res.status(404).json({ success: false, message: "Customer profiles are private." });
    if (safeUser.accountType === "business") {
      const legacyBusinessType = String(safeUser.register_as || "").toLowerCase();
      safeUser.businessProfile = {
        ...(safeUser.businessProfile || {}),
        businessName: safeUser.businessProfile?.businessName || safeUser.name || "",
        businessType: safeUser.businessProfile?.businessType || (legacyBusinessType.includes("product") ? "products" : legacyBusinessType.includes("open") ? "both" : "services"),
        registrationNo: safeUser.businessProfile?.registrationNo || safeUser.registration_no || "",
        categories: safeUser.businessProfile?.categories?.length ? safeUser.businessProfile.categories : safeUser.tags?.length ? safeUser.tags : safeUser.specification || [],
        yearsOfExperience: safeUser.businessProfile?.yearsOfExperience || safeUser.years_of_experience || 0,
        images: safeUser.businessProfile?.images?.length ? safeUser.businessProfile.images : safeUser.work_images_urls || [],
        listings: safeUser.businessProfile?.listings || [],
      };
    }
    return res.status(200).json({ success: true, user: safeUser });
  } catch (error) {
    return res.status(error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" ? 401 : 500)
      .json({ success: false, message: error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" ? "Your session has expired. Please log in again." : "Error fetching user." });
  }
}

async function otpSender(req, res) {
  try {
        const email = String(req.body.email || "").trim().toLowerCase();
        if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ success: false, message: "Enter a valid email address." });
        if (!process.env.EMAIL || !process.env.EMAIL_PASS) return res.status(503).json({ success: false, message: "Email sending is not configured on the server." });
        if (await schema.exists({ email })) return res.status(409).json({ success: false, message: "An account already exists with this email." });
        const now = new Date();
        const prior = await EmailVerification.findOne({ email });
        if (prior && now - prior.lastSentAt < 60_000) return res.status(429).json({ success: false, message: "Please wait one minute before requesting another OTP." });

        const otp = crypto.randomInt(100000, 1000000).toString();
        const transporter = nodemailer.createTransport({
            service: "gmail",
            auth: { user: process.env.EMAIL, pass: process.env.EMAIL_PASS }
        });

        await transporter.sendMail({
            from: process.env.EMAIL,
            to: email,
            subject: "Verify Your Email",
            text: `Your Kutumb verification code is ${otp}. It expires in 5 minutes. If you did not request this, ignore this email.`
        });

        await EmailVerification.findOneAndUpdate({ email }, {
          email,
          otpHash: await bcrypt.hash(otp, 10),
          verificationTokenHash: null,
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
          verifiedAt: null,
          attempts: 0,
          lastSentAt: now,
        }, { upsert: true, new: true, runValidators: true });
        return res.json({ success: true, message: "OTP sent to your email." });
    } catch (err) {
        console.error("OTP email failed:", err);
        return res.status(500).json({ success: false, message: "Could not send the verification email. Check the server email configuration and try again." });
    }
}

async function verifyEmailOtp(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const otp = String(req.body.otp || "").trim();
  if (!email || !/^\d{6}$/.test(otp)) return res.status(400).json({ success: false, message: "Enter the six-digit code sent to your email." });
  try {
    const verification = await EmailVerification.findOne({ email, expiresAt: { $gt: new Date() } });
    if (!verification) return res.status(400).json({ success: false, message: "That code is expired or missing. Request a new one." });
    if (verification.verifiedAt) return res.status(400).json({ success: false, message: "This email was already verified. Continue signup or request a new code." });
    if (verification.attempts >= 5) return res.status(429).json({ success: false, message: "Too many incorrect attempts. Request a new code." });
    const matches = await bcrypt.compare(otp, verification.otpHash);
    if (!matches) {
      verification.attempts += 1;
      await verification.save();
      return res.status(400).json({ success: false, message: "The verification code is incorrect." });
    }
    verification.verifiedAt = new Date();
    const verificationToken = crypto.randomBytes(32).toString("hex");
    verification.verificationTokenHash = crypto.createHash("sha256").update(verificationToken).digest("hex");
    await verification.save();
    return res.json({ success: true, message: "Email verified.", verificationToken });
  } catch (error) {
    console.error("OTP verification failed:", error);
    return res.status(500).json({ success: false, message: "Could not verify the code. Please try again." });
  }
}

async function isLoggedIn(req, res){
  const token = req.cookies.myCookie;

  if (!token) {
    return res.status(401).json({ loggedIn: false, message: "No token" });
  }

  try {
 
    const user = jwt.verify(token, process.env.SECRET_key);

    const account = await schema.findOne({ email: user.email }).select("accountType register_as");
    return res.json({ loggedIn: true, accountType: account ? accountTypeFor(account) : user.accountType || "customer" });
  } catch (err) {
    return res.status(401).json({ loggedIn: false, message: "Invalid token" });
  }
}

function logout(req, res) {
  return res.clearCookie("myCookie", {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production",
  }).json({ success: true, message: "Logged out." });
}

async function saveUser(req, res) {
  try {
    const token = req.cookies.myCookie;
    if (!token) return res.status(401).json({ success: false, message: "Please log in to edit your profile." });
    const decoded = jwt.verify(token, process.env.SECRET_key);
    const updatedUser = await schema.findOne({ email: decoded.email });
    if (!updatedUser || (req.params.userid !== "me" && req.params.userid !== updatedUser.userid)) return res.status(403).json({ success: false, message: "You can only edit your own profile." });

    const { name, contact, address, user_image_url, customerProfile, businessProfile } = req.body;
    if (name !== undefined) updatedUser.name = String(name).trim();
    if (contact !== undefined) updatedUser.contact = contact;
    if (address !== undefined) updatedUser.address = address;
    if (user_image_url !== undefined) updatedUser.user_image_url = user_image_url;
    const accountType = accountTypeFor(updatedUser);
    if (accountType === "customer" && customerProfile) updatedUser.customerProfile = { interests: customerProfile.interests || [] };
    if (accountType === "business" && businessProfile) {
      const oldProfile = updatedUser.businessProfile?.toObject?.() || updatedUser.businessProfile || {};
      const productCategories = businessProfile.productCategories === undefined
        ? oldProfile.productCategories || []
        : [...new Set((Array.isArray(businessProfile.productCategories) ? businessProfile.productCategories : []).filter((category) => PRODUCT_CATEGORY_SLUGS.has(category)))];
      const serviceCategories = businessProfile.serviceCategories === undefined
        ? oldProfile.serviceCategories || []
        : [...new Set((Array.isArray(businessProfile.serviceCategories) ? businessProfile.serviceCategories : []).filter((category) => SERVICE_CATEGORY_SLUGS.has(category)))];
      const selectedCategories = [...new Set([...productCategories, ...serviceCategories])];
      const businessType = businessProfile.businessType || oldProfile.businessType;
      const imageUrls = businessProfile.images === undefined ? oldProfile.images || [] : businessProfile.images;
      updatedUser.businessProfile = {
        ...oldProfile,
        businessName: businessProfile.businessName === undefined ? oldProfile.businessName : String(businessProfile.businessName).trim(),
        description: businessProfile.description === undefined ? oldProfile.description : String(businessProfile.description).trim(),
        businessType,
        registrationNo: businessProfile.registrationNo === undefined ? oldProfile.registrationNo : String(businessProfile.registrationNo).trim(),
        categories: selectedCategories,
        productCategories,
        serviceCategories,
        yearsOfExperience: businessProfile.yearsOfExperience === undefined ? oldProfile.yearsOfExperience : Number(businessProfile.yearsOfExperience),
        images: imageUrls,
        listings: oldProfile.listings || [],
      };
      updatedUser.tags = selectedCategories;
      updatedUser.specification = selectedCategories.slice(0, 3);
      if (businessProfile.businessType === "products") updatedUser.register_as = "Product-supplier";
      else if (businessProfile.businessType === "services") updatedUser.register_as = "Service-provider";
      else if (businessProfile.businessType === "both") updatedUser.register_as = "Open-to-all";
      if (businessProfile.yearsOfExperience !== undefined) updatedUser.years_of_experience = businessProfile.yearsOfExperience;
      if (businessProfile.registrationNo !== undefined) updatedUser.registration_no = businessProfile.registrationNo;
      if (businessProfile.images) updatedUser.work_images_urls = businessProfile.images;
    }
    await updatedUser.save();
    const safeUser = updatedUser.toObject();
    delete safeUser.password;
    return res.status(200).json({ success: true, user: safeUser });
  } catch (error) {
    console.error("Error updating user:", error);
    return res.status(error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" ? 401 : 500).json({ success: false, message: "Error updating user" });
  }
}

async function getBusinessListings(req, res) {
  try {
    const user = await authenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Please log in to manage business listings." });
    if (accountTypeFor(user) !== "business") return res.status(403).json({ success: false, message: "Business accounts only." });
    return res.json({
      success: true,
      businessProfile: user.businessProfile,
      listings: (user.businessProfile?.listings || []).map((listing) => publicListing(listing, user)),
    });
  } catch (error) {
    return res.status(error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" ? 401 : 500)
      .json({ success: false, message: "Could not load business listings." });
  }
}

async function createBusinessListing(req, res) {
  try {
    const user = await authenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Please log in to manage business listings." });
    if (accountTypeFor(user) !== "business") return res.status(403).json({ success: false, message: "Business accounts only." });

    const { kind, category, title, description = "", price = "", imageUrls = [] } = req.body;
    if (kind !== "product" && kind !== "service") return res.status(400).json({ success: false, message: "Choose either a product or a service." });
    if (!getBusinessAccountType(kind).has(category)) return res.status(400).json({ success: false, message: "Choose a valid product or service category." });
    const selectedCategories = kind === "product" ? user.businessProfile.productCategories || [] : user.businessProfile.serviceCategories || [];
    if (!selectedCategories.includes(category)) return res.status(403).json({ success: false, message: "Select this category in your business profile before posting in it." });
    if (!String(title || "").trim()) return res.status(400).json({ success: false, message: "A listing title is required." });
    if (String(title).trim().length > 120 || String(description).length > 2000 || String(price).length > 100) {
      return res.status(400).json({ success: false, message: "Keep the title under 120 characters, description under 2,000, and price under 100." });
    }
    if (!Array.isArray(imageUrls) || imageUrls.length > 8 || imageUrls.some((url) => typeof url !== "string" || !/^(https?:\/\/|\/)/i.test(url.trim()))) {
      return res.status(400).json({ success: false, message: "Use up to eight valid image URLs." });
    }
    if (user.businessProfile.listings.length >= 50) return res.status(400).json({ success: false, message: "A business account can have up to 50 listings." });

    user.businessProfile.listings.push({
      kind,
      category,
      title: String(title).trim(),
      description: String(description).trim(),
      price: String(price).trim(),
      imageUrls: imageUrls.map((url) => url.trim()),
    });
    await user.save();
    const created = user.businessProfile.listings[user.businessProfile.listings.length - 1];
    return res.status(201).json({ success: true, listing: publicListing(created, user) });
  } catch (error) {
    console.error("Could not create business listing:", error);
    return res.status(error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" ? 401 : 500)
      .json({ success: false, message: "Could not post this listing." });
  }
}

async function deleteBusinessListing(req, res) {
  try {
    const user = await authenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Please log in to manage business listings." });
    if (accountTypeFor(user) !== "business") return res.status(403).json({ success: false, message: "Business accounts only." });
    const listing = user.businessProfile.listings.id(req.params.listingId);
    if (!listing) return res.status(404).json({ success: false, message: "Listing not found." });
    listing.deleteOne();
    await user.save();
    return res.json({ success: true, message: "Listing removed." });
  } catch (error) {
    console.error("Could not delete business listing:", error);
    return res.status(error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" ? 401 : 500)
      .json({ success: false, message: "Could not remove this listing." });
  }
}

async function getCategoryListings(req, res) {
  try {
    const { kind } = req.params;
    const category = req.params.category || req.query.category;
    if (kind !== "product" && kind !== "service") return res.status(400).json({ success: false, message: "Unknown listing type." });
    if (category && !getBusinessAccountType(kind).has(category)) return res.status(400).json({ success: false, message: "Unknown listing category." });
    const businesses = await schema.find({
      accountType: { $ne: "customer" },
      "businessProfile.listings": { $elemMatch: category ? { kind, category } : { kind } },
    }).select("userid name address user_image_url coordinates businessProfile");
    const listings = businesses.flatMap((business) => business.businessProfile.listings
      .filter((listing) => listing.kind === kind && (!category || listing.category === category))
      .map((listing) => publicListing(listing, business)));
    listings.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return res.json({ success: true, listings });
  } catch (error) {
    console.error("Could not load category listings:", error);
    return res.status(500).json({ success: false, message: "Could not load this category." });
  }
}

async function filterData(req, res) {
  try {
    const { type, typeName } = req.params;
    const query = { $and: [] };
    const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (type) {
      const typeRegex = new RegExp(escapeRegex(type.trim()), "i");
      query.$and.push({ $or: [
        { register_as: typeRegex },
        { "businessProfile.businessType": "both" },
        { "businessProfile.businessType": typeRegex },
      ] });
    }
    if (typeName) {
      const categoryRegex = new RegExp(escapeRegex(typeName.trim()), "i");
      query.$and.push({ $or: [
        { specification: categoryRegex },
        { "businessProfile.categories": categoryRegex },
      ] });
    }
    if (!query.$and.length) delete query.$and;

    const data = await schema.find(query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("Error fetching filtered data:", error);
    res.status(500).json({ success: false, message: "Error fetching filtered data" });
  }
}



  module.exports = {
    signUp,
    login,
    showUser,
    otpSender,
    verifyEmailOtp,
    logout,
    isLoggedIn,
    saveUser,
    getBusinessListings,
    createBusinessListing,
    deleteBusinessListing,
    getCategoryListings,
    signBusinessImageUpload,
    filterData
};

