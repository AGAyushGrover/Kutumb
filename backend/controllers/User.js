const schema=require("../model/schema");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const EmailVerification = require("../model/EmailVerification");
const Rating = require("../model/Rating");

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
    if (!user) return res.status(401).json({ success: false, message: "Log in to upload photos." });

    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      return res.status(503).json({ success: false, message: "Photo uploads are not configured. Add Cloudinary credentials to the backend environment." });
    }
    const timestamp = Math.floor(Date.now() / 1000);
    const allowedFolders = new Set(["kutumb/listings", "kutumb/profiles", "kutumb/business"]);
    const folder = allowedFolders.has(req.body?.folder) ? req.body.folder : "kutumb/listings";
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

async function optionalAuthenticatedUser(req) {
  try { return await authenticatedUser(req); } catch { return null; }
}

async function ratingSummary(targetType, ownerUserid, targetId = "", req = null) {
  const match = { targetType, ownerUserid, targetId };
  const [summary] = await Rating.aggregate([
    { $match: match },
    { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  let userRating = 0;
  if (req) {
    const viewer = await optionalAuthenticatedUser(req);
    if (viewer) {
      const ownRating = await Rating.findOne({ ...match, userEmail: viewer.email }).select("rating").lean();
      userRating = ownRating?.rating || 0;
    }
  }
  return { average: summary ? Math.round(summary.average * 10) / 10 : 0, count: summary?.count || 0, userRating };
}

function favoriteKey(ownerUserid, listingId) {
  return `${ownerUserid}:${listingId}`;
}

async function findPublicListing(ownerUserid, listingId) {
  const business = await schema.findOne({ userid: ownerUserid }).select("userid name address user_image_url coordinates businessProfile");
  if (!business) return null;
  const listing = business.businessProfile?.listings?.id(listingId);
  return listing ? publicListing(listing, business) : null;
}

function accountTypeFor(user) {
  if (user.accountType) return user.accountType;
  return String(user.register_as || "").toLowerCase() === "consumer" ? "customer" : "business";
}

function findUserByEmail(email) {
  const escapedEmail = String(email).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return schema.findOne({ email: new RegExp(`^${escapedEmail}$`, "i") });
}

async function sendAppEmail({ to, from, subject, text, replyTo }) {
  if (!process.env.EMAIL || !process.env.EMAIL_PASS) {
    const error = new Error("Email sending is not configured on the server.");
    error.statusCode = 503;
    throw error;
  }
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL, pass: process.env.EMAIL_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  await transporter.sendMail({ from, to, subject, text, ...(replyTo ? { replyTo } : {}) });
}

function sendNotificationInBackground(emailOptions, label) {
  sendAppEmail(emailOptions).catch((error) => {
    console.error(`${label} notification could not be sent:`, error.code || "", error.message);
  });
}

function sendWelcomeEmail(user) {
  const isBusiness = accountTypeFor(user) === "business";
  const businessName = user.businessProfile?.businessName || user.name;
  const subject = isBusiness
    ? `Welcome to Kutumb, ${businessName} — let’s grow together!`
    : `Welcome to Kutumb, ${user.name} — your home journey starts here!`;
  const text = isBusiness
    ? `Hello ${user.name},\n\nA warm welcome to Kutumb! We’re excited to have ${businessName} with us. Your business profile is ready to introduce your work to customers looking for trusted local products and services.\n\nAdd your details and listings, share what makes your business special, and let new customers find you. We’re glad you’re here and can’t wait to see what you build.\n\nWarmly,\nThe Kutumb Team`
    : `Hello ${user.name},\n\nWelcome to Kutumb! We’re delighted you’ve joined our community. Whether you’re planning a home project, looking for a trusted professional, or searching for the right product, we’re here to help you find a good fit.\n\nTake a look around and make yourself at home. We’re happy to have you with us!\n\nWarmly,\nThe Kutumb Team`;
  sendNotificationInBackground({ to: user.email, from: process.env.EMAIL, subject, text }, "Welcome email");
}

function sendLoginAlert(user) {
  const loggedInAt = new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
  const text = `Hello ${user.name || "there"},\n\nA sign-in to your Kutumb account was completed on ${loggedInAt} IST.\n\nIf this was you, no action is needed. If you don’t recognize this activity, please change your password and contact the Kutumb team.\n\nStay safe,\nThe Kutumb Team`;
  sendNotificationInBackground({
    to: user.email,
    from: process.env.EMAIL,
    subject: "Kutumb account sign-in alert",
    text,
  }, "Login alert");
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

    const verification = await EmailVerification.findOne({ email, purpose: "signup", verifiedAt: { $ne: null }, expiresAt: { $gt: new Date() } });
    const submittedTokenHash = verificationToken ? crypto.createHash("sha256").update(String(verificationToken)).digest("hex") : "";
    const tokenMatches = Boolean(verification && verification.verificationTokenHash && verificationToken
      && crypto.timingSafeEqual(Buffer.from(submittedTokenHash), Buffer.from(verification.verificationTokenHash)));
    if (!tokenMatches) {
      return res.status(400).json({ success: false, message: "Verify this email with the OTP before creating an account." });
    }
    const checkDb = await findUserByEmail(email);
    const checkUserid = userid ? await schema.findOne({ userid: userid.trim() }) : null;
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
            email, password:hashPass, userid: userid?.trim(), name: name.trim(), contact: String(contact || "").trim(),
            address: normalizedAccountType === "business" ? profileData.address || "" : "",
            accountType: normalizedAccountType,
            register_as: normalizedAccountType === "customer" ? "consumer" : (profileData.businessType === "products" ? "Product-supplier" : profileData.businessType === "both" ? "Open-to-all" : "Service-provider"),
            tags: normalizedAccountType === "business" ? profileData.categories : [],
            specification: normalizedAccountType === "business" ? profileData.categories.slice(0, 3) : [],
            businessProfile: normalizedAccountType === "business" ? profileData : undefined,
        });
        await EmailVerification.deleteOne({ _id: verification._id });
        sendWelcomeEmail(user);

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
        const { password } = req.body;
        const email = String(req.body.email || "").trim().toLowerCase();

    if(!email || !password){
         return res.status(400).json({
            success:false,
            message:"Enter your email and password."
         })   
         }

  const user= await findUserByEmail(email);
  if(!user){
    return res.status(401).json({
        success:false,
        message:"Email or password is incorrect."
    })
  }
  const isOk=await bcrypt.compare(password,user.password)
  if( !isOk){
    return res.status(401).json({
        success:false,
        message:"Email or password is incorrect."
    })
  }

  const payload={ email:user.email, accountType:accountTypeFor(user) };
  const token =jwt.sign( payload , process.env.SECRET_key,   {expiresIn:"2h"});
  user.password=undefined;
  user.token=token;
  sendLoginAlert(user);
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
       console.error("Login failed:", error);
       return res.status(500).json({
            success: false,
            message:"Could not log in right now. Please try again."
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
    delete safeUser.favoriteListings;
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
        ratingSummary: await ratingSummary("business", safeUser.userid, "", req),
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
        if (await findUserByEmail(email)) return res.status(409).json({ success: false, message: "An account already exists with this email." });
        const now = new Date();
        const prior = await EmailVerification.findOne({ email, purpose: "signup" });
        if (prior && now - prior.lastSentAt < 60_000) return res.status(429).json({ success: false, message: "Please wait one minute before requesting another OTP." });

        const otp = crypto.randomInt(100000, 1000000).toString();
        await sendAppEmail({
          from: process.env.EMAIL,
          to: email,
          subject: "Verify Your Email",
          text: `Your Kutumb verification code is ${otp}. It expires in 5 minutes. If you did not request this, ignore this email.`,
        });

        await EmailVerification.findOneAndUpdate({ email }, {
          email,
          purpose: "signup",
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
        return res.status(err.statusCode || 502).json({ success: false, message: err.statusCode === 503 ? err.message : "Could not send the verification email. Check the email provider configuration and try again." });
    }
}

async function submitContactMessage(req, res) {
  const { name = "", email = "", subject = "", message = "" } = req.body || {};
  const safeName = String(name).trim();
  const safeEmail = String(email).trim();
  const safeSubject = String(subject).trim();
  const safeMessage = String(message).trim();
  if (!safeName || safeName.length > 120 || !/^\S+@\S+\.\S+$/.test(safeEmail) || safeEmail.length > 254
    || !safeSubject || safeSubject.length > 160 || !safeMessage || safeMessage.length > 5000) {
    return res.status(400).json({ success: false, message: "Please complete all fields with valid details. Messages must be under 5,000 characters." });
  }
  const recipient = process.env.CONTACT_TO || process.env.EMAIL;
  if (!recipient) return res.status(503).json({ success: false, message: "Contact messages are not configured on the server." });
  try {
    await sendAppEmail({
      from: process.env.EMAIL,
      to: recipient,
      replyTo: safeEmail,
      subject: `Kutumb contact: ${safeSubject}`,
      text: `From: ${safeName}\nEmail: ${safeEmail}\n\n${safeMessage}`,
    });
    return res.json({ success: true, message: "Thanks for contacting us. Your message has been sent." });
  } catch (error) {
    console.error("Contact message failed:", error);
    return res.status(error.statusCode || 502).json({ success: false, message: error.statusCode === 503 ? error.message : "Could not send your message right now. Please try again later." });
  }
}

async function verifyEmailOtp(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const otp = String(req.body.otp || "").trim();
  if (!email || !/^\d{6}$/.test(otp)) return res.status(400).json({ success: false, message: "Enter the six-digit code sent to your email." });
  try {
    const verification = await EmailVerification.findOne({ email, purpose: "signup", expiresAt: { $gt: new Date() } });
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

async function sendPasswordResetOtp(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ success: false, message: "Enter a valid email address." });
  try {
    const accountExists = await findUserByEmail(email);
    if (!accountExists) return res.json({ success: true, message: "If an account exists for this email, a verification code has been sent." });

    const prior = await EmailVerification.findOne({ email, purpose: "password_reset" });
    const now = new Date();
    if (prior && now - prior.lastSentAt < 60_000) {
      return res.status(429).json({ success: false, message: "Please wait one minute before requesting another code." });
    }
    const otp = crypto.randomInt(100000, 1000000).toString();
    await sendAppEmail({
      from: process.env.EMAIL,
      to: email,
      subject: "Reset your Kutumb password",
      text: `Your Kutumb password reset code is ${otp}. It expires in 5 minutes. If you did not request this, ignore this email.`,
    });
    await EmailVerification.findOneAndUpdate({ email }, {
      email,
      purpose: "password_reset",
      otpHash: await bcrypt.hash(otp, 10),
      verificationTokenHash: null,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      verifiedAt: null,
      attempts: 0,
      lastSentAt: now,
    }, { upsert: true, new: true, runValidators: true });
    return res.json({ success: true, message: "If an account exists for this email, a verification code has been sent." });
  } catch (error) {
    console.error("Password reset email failed:", error);
    return res.status(error.statusCode || 502).json({ success: false, message: "Could not send the password reset code. Please try again later." });
  }
}

async function verifyPasswordResetOtp(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const otp = String(req.body.otp || "").trim();
  if (!/^\S+@\S+\.\S+$/.test(email) || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({ success: false, message: "Enter your email and the six-digit code." });
  }
  try {
    const verification = await EmailVerification.findOne({ email, purpose: "password_reset", expiresAt: { $gt: new Date() } });
    if (!verification || !await findUserByEmail(email)) return res.status(400).json({ success: false, message: "That code is expired or invalid. Request a new one." });
    if (verification.attempts >= 5) return res.status(429).json({ success: false, message: "Too many incorrect attempts. Request a new code." });
    const matches = await bcrypt.compare(otp, verification.otpHash);
    if (!matches) {
      verification.attempts += 1;
      await verification.save();
      return res.status(400).json({ success: false, message: "The verification code is incorrect." });
    }
    const resetToken = crypto.randomBytes(32).toString("hex");
    verification.verifiedAt = new Date();
    verification.verificationTokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");
    await verification.save();
    return res.json({ success: true, resetToken, message: "Email verified. You can now set a new password." });
  } catch (error) {
    console.error("Password reset OTP verification failed:", error);
    return res.status(500).json({ success: false, message: "Could not verify the code. Please try again." });
  }
}

async function resetPassword(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const resetToken = String(req.body.resetToken || "");
  const password = String(req.body.password || "");
  if (!/^\S+@\S+\.\S+$/.test(email) || !resetToken || password.length < 8) {
    return res.status(400).json({ success: false, message: "Verify your email first and use a password with at least 8 characters." });
  }
  try {
    const verification = await EmailVerification.findOne({
      email,
      purpose: "password_reset",
      verifiedAt: { $ne: null },
      expiresAt: { $gt: new Date() },
    });
    const submittedHash = crypto.createHash("sha256").update(resetToken).digest("hex");
    const tokenMatches = Boolean(verification?.verificationTokenHash
      && crypto.timingSafeEqual(Buffer.from(submittedHash), Buffer.from(verification.verificationTokenHash)));
    if (!tokenMatches) return res.status(401).json({ success: false, message: "Verify your email with a new code before changing the password." });

    const user = await findUserByEmail(email);
    if (!user) return res.status(404).json({ success: false, message: "Account not found." });
    user.password = await bcrypt.hash(password, 10);
    await user.save();
    await EmailVerification.deleteOne({ _id: verification._id });
    return res.json({ success: true, message: "Password updated. Log in with your new password." });
  } catch (error) {
    console.error("Password reset failed:", error);
    return res.status(500).json({ success: false, message: "Could not update the password. Please try again." });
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
    if (contact !== undefined) updatedUser.contact = String(contact).trim();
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

    const ownerUserids = [...new Set(listings.map((listing) => listing.business.userid))];
    const targetIds = listings.map((listing) => String(listing._id));
    const listingRatingRows = ownerUserids.length ? await Rating.aggregate([
      { $match: { targetType: "listing", ownerUserid: { $in: ownerUserids }, targetId: { $in: targetIds } } },
      { $group: { _id: { ownerUserid: "$ownerUserid", targetId: "$targetId" }, average: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]) : [];
    const businessRatingRows = ownerUserids.length ? await Rating.aggregate([
      { $match: { targetType: "business", ownerUserid: { $in: ownerUserids }, targetId: "" } },
      { $group: { _id: "$ownerUserid", average: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]) : [];
    const viewer = await optionalAuthenticatedUser(req);
    const ownRatings = viewer && ownerUserids.length ? await Rating.find({
      userEmail: viewer.email,
      ownerUserid: { $in: ownerUserids },
      $or: [
        { targetType: "business", targetId: "" },
        { targetType: "listing", targetId: { $in: targetIds } },
      ],
    }).select("targetType ownerUserid targetId rating").lean() : [];
    const listingRatingMap = new Map(listingRatingRows.map((row) => [favoriteKey(row._id.ownerUserid, row._id.targetId), row]));
    const businessRatingMap = new Map(businessRatingRows.map((row) => [row._id, row]));
    const ownRatingMap = new Map(ownRatings.map((row) => [`${row.targetType}:${row.ownerUserid}:${row.targetId}`, row.rating]));
    for (const listing of listings) {
      const ownerUserid = listing.business.userid;
      const targetId = String(listing._id);
      const itemSummary = listingRatingMap.get(favoriteKey(ownerUserid, targetId));
      const businessSummary = businessRatingMap.get(ownerUserid);
      listing.rating = {
        average: itemSummary ? Math.round(itemSummary.average * 10) / 10 : 0,
        count: itemSummary?.count || 0,
        userRating: ownRatingMap.get(`listing:${ownerUserid}:${targetId}`) || 0,
      };
      listing.business.ratingSummary = {
        average: businessSummary ? Math.round(businessSummary.average * 10) / 10 : 0,
        count: businessSummary?.count || 0,
        userRating: ownRatingMap.get(`business:${ownerUserid}:`) || 0,
      };
    }
    return res.json({ success: true, listings });
  } catch (error) {
    console.error("Could not load category listings:", error);
    return res.status(500).json({ success: false, message: "Could not load this category." });
  }
}

async function getListingDetails(req, res) {
  const { ownerUserid, listingId } = req.params;
  if (!/^[a-f\d]{24}$/i.test(String(listingId || ""))) return res.status(400).json({ success: false, message: "Invalid listing." });
  try {
    const business = await schema.findOne({ userid: ownerUserid }).select("userid name email contact address user_image_url coordinates businessProfile register_as accountType");
    const listing = business?.businessProfile?.listings?.id(listingId);
    if (!business || !listing || accountTypeFor(business) !== "business") return res.status(404).json({ success: false, message: "Listing not found." });
    const result = publicListing(listing, business);
    const listingIdString = String(listing._id);
    result.rating = await ratingSummary("listing", ownerUserid, listingIdString, req);
    result.business.ratingSummary = await ratingSummary("business", ownerUserid, "", req);
    result.business.email = business.email;
    result.business.contact = business.contact && Number(business.contact) !== 0 ? String(business.contact) : "";
    result.business.description = business.businessProfile?.description || "";
    result.business.businessType = business.businessProfile?.businessType || "";
    result.business.yearsOfExperience = business.businessProfile?.yearsOfExperience || 0;
    result.business.categories = business.businessProfile?.categories || [];
    result.business.images = business.businessProfile?.images || [];
    return res.json({ success: true, listing: result });
  } catch (error) {
    console.error("Could not load listing details:", error);
    return res.status(500).json({ success: false, message: "Could not load this listing." });
  }
}

async function rateTarget(req, res, targetType) {
  const { ownerUserid } = req.params;
  targetType = targetType || req.params.targetType;
  const targetId = targetType === "business" ? "" : String(req.params.targetId || "");
  const rating = Number(req.body.rating);
  if (!new Set(["business", "listing"]).has(targetType) || !ownerUserid || (targetType === "listing" && !targetId)
    || (targetType === "listing" && !/^[a-f\d]{24}$/i.test(targetId))
    || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ success: false, message: "Choose a rating from 1 to 5." });
  }
  try {
    const user = await authenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Log in to rate businesses and listings." });
    if (user.userid === ownerUserid) return res.status(403).json({ success: false, message: "You cannot rate your own business or listing." });
    const business = await schema.findOne({ userid: ownerUserid }).select("userid accountType businessProfile");
    if (!business || accountTypeFor(business) !== "business") return res.status(404).json({ success: false, message: "Business not found." });
    if (targetType === "listing" && !business.businessProfile?.listings?.id(targetId)) {
      return res.status(404).json({ success: false, message: "Listing not found." });
    }
    await Rating.findOneAndUpdate(
      { userEmail: user.email, targetType, ownerUserid, targetId },
      { $set: { rating } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );
    return res.json({ success: true, rating: await ratingSummary(targetType, ownerUserid, targetId, req) });
  } catch (error) {
    console.error("Could not save rating:", error);
    return res.status(error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" ? 401 : 500)
      .json({ success: false, message: "Could not save your rating. Please try again." });
  }
}

async function getFavorites(req, res) {
  try {
    const user = await authenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Log in to view your favorites." });
    const favorites = await Promise.all((user.favoriteListings || []).map(async (favorite) => {
      const listing = await findPublicListing(favorite.ownerUserid, favorite.listingId);
      if (!listing) return null;
      listing.rating = await ratingSummary("listing", favorite.ownerUserid, favorite.listingId, req);
      listing.business.ratingSummary = await ratingSummary("business", favorite.ownerUserid, "", req);
      return { ...listing, favoritedAt: favorite.addedAt };
    }));
    return res.json({ success: true, favorites: favorites.filter(Boolean) });
  } catch (error) {
    console.error("Could not load favorites:", error);
    return res.status(error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" ? 401 : 500)
      .json({ success: false, message: "Could not load your favorites." });
  }
}

async function getFavoriteIds(req, res) {
  try {
    const user = await authenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Log in to view your favorites." });
    return res.json({ success: true, keys: (user.favoriteListings || []).map((favorite) => favoriteKey(favorite.ownerUserid, favorite.listingId)) });
  } catch (error) {
    return res.status(error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" ? 401 : 500)
      .json({ success: false, message: "Could not load your favorites." });
  }
}

async function addFavorite(req, res) {
  const { ownerUserid, listingId } = req.body || {};
  if (!ownerUserid || !listingId || !/^[a-f\d]{24}$/i.test(String(listingId))) return res.status(400).json({ success: false, message: "Choose a valid listing to save." });
  try {
    const user = await authenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Log in to save favorites." });
    if (!await findPublicListing(ownerUserid, listingId)) return res.status(404).json({ success: false, message: "Listing not found." });
    const exists = (user.favoriteListings || []).some((favorite) => favoriteKey(favorite.ownerUserid, favorite.listingId) === favoriteKey(ownerUserid, listingId));
    if (!exists) {
      if (user.favoriteListings.length >= 100) return res.status(400).json({ success: false, message: "Your favorites list can hold up to 100 listings." });
      user.favoriteListings.push({ ownerUserid, listingId, addedAt: new Date() });
      await user.save();
    }
    return res.json({ success: true, message: "Added to favorites." });
  } catch (error) {
    console.error("Could not add favorite:", error);
    return res.status(error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" ? 401 : 500)
      .json({ success: false, message: "Could not save this favorite." });
  }
}

async function removeFavorite(req, res) {
  const { ownerUserid, listingId } = req.params;
  try {
    const user = await authenticatedUser(req);
    if (!user) return res.status(401).json({ success: false, message: "Log in to manage favorites." });
    user.favoriteListings = (user.favoriteListings || []).filter((favorite) => favoriteKey(favorite.ownerUserid, favorite.listingId) !== favoriteKey(ownerUserid, listingId));
    await user.save();
    return res.json({ success: true, message: "Removed from favorites." });
  } catch (error) {
    console.error("Could not remove favorite:", error);
    return res.status(error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" ? 401 : 500)
      .json({ success: false, message: "Could not remove this favorite." });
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
    sendPasswordResetOtp,
    verifyPasswordResetOtp,
    resetPassword,
    logout,
    isLoggedIn,
    saveUser,
    getBusinessListings,
    createBusinessListing,
    deleteBusinessListing,
    getCategoryListings,
    getListingDetails,
    signBusinessImageUpload,
    submitContactMessage,
    rateTarget,
    getFavorites,
    getFavoriteIds,
    addFavorite,
    removeFavorite,
    filterData
};

