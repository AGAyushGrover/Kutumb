const mongoose=require("mongoose");

const listingSchema = new mongoose.Schema({
    kind: { type: String, enum: ["product", "service"], default: "product", required: true },
    title: { type: String, trim: true, required: true },
    category: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    price: { type: String, trim: true, default: "" },
    imageUrls: { type: [String], default: [] },
}, { timestamps: true });

const businessProfileSchema = new mongoose.Schema({
    businessName: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    businessType: { type: String, enum: ["products", "services", "both", ""], default: "" },
    registrationNo: { type: String, trim: true, default: "" },
    categories: { type: [String], default: [] },
    productCategories: { type: [String], default: [] },
    serviceCategories: { type: [String], default: [] },
    yearsOfExperience: { type: Number, min: 0, default: 0 },
    images: { type: [String], default: [] },
    listings: { type: [listingSchema], default: [] },
});

const customerProfileSchema = new mongoose.Schema({
    interests: { type: [String], default: [] },
}, { _id: false });

const favoriteListingSchema = new mongoose.Schema({
    ownerUserid: { type: String, required: true },
    listingId: { type: String, required: true },
    addedAt: { type: Date, default: Date.now },
}, { _id: false });

const schema=new mongoose.Schema({
    accountType: { type: String, enum: ["customer", "business"] },
    userid:{
        type: String,
        default: 'Not Specified'
        // required: true,
        // unique: true
    },
    password:{
        type: String,
        required: true
    },
    name:{
        type: String,
        default: 'Not Specified'
        // required: true
    },
    contact:{
        type: String,
        default: ""
    },
    email :{
        type:String,
         default: 'Not Specified',
        required: true
    },
    address: {                                      
        type: String,
        default: 'Not Specified',
        // required: true
   },
    years_of_experience :{
        type :Number,
        default: 0
    },
    projects_supplied :{
        type: Number,
        default: 0
    },
    customer_satisfaction :{
         type: Number,
        default: 0
    },
    registration_no :{
        type: String,
        default: 'Not Specified'
    },
    tags: {
        type: [String],
        default: []
    },
    user_image_url :{
        type: String,
        default: 'Not Specified'
    },
    work_images_urls :{
        type: [String],
        default: []
    },
    coordinates :{
        lat:{type: mongoose.Types.Decimal128, default: 0} ,
        lon:{type: mongoose.Types.Decimal128, default: 0}
    },
    register_as: {
        type: String,
        enum: ['consumer', 'Service-provider', 'Product-supplier','Open-to-all','Not Specified'],
        default: 'Not Specified'
        // required: true,
    },
    specification:{
        type: [String],
        set: arr => arr.slice(0, 3),
        default: []
        // required: true
    },
    customerProfile: { type: customerProfileSchema, default: () => ({}) },
    favoriteListings: { type: [favoriteListingSchema], default: [] },
    businessProfile: { type: businessProfileSchema, default: () => ({}) },
    
});

module.exports=mongoose.model("schema",schema);
