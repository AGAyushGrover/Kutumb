const mongoose =require("mongoose");
require("dotenv").config();

exports.connect = async () => {
    const uri = process.env.MONGODB_URL;
    if (!uri) {
        throw new Error("MONGODB_URL is missing. Set it in backend/.env.");
    }

    try {
        await mongoose.connect(uri);
        console.log("Database connected successfully.");
    } catch (error) {
        const reason = error.code === "ENOTFOUND" || error.code === "ECONNREFUSED"
            ? `Could not resolve or reach the MongoDB host (${error.hostname || "check MONGODB_URL"}). Verify the Atlas connection string and DNS/network access.`
            : error.message;
        throw new Error(`Database connection failed: ${reason}`, { cause: error });
    }
};


