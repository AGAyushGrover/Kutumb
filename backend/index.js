require("dotenv").config();

const express= require("express");
const app =express();
const User=require("./router/User")
const cors = require("cors");



// app.use(cors({
//   origin: allowedOrigins,
//   methods: ["GET", "POST"],
//   credentials: true // if you're using cookies or sessions
// }));

// const allowedOrigins = ['http://localhost:5173']; // your frontend origin

// app.use(cors({
//   origin: function(origin, callback) {
//     if (!origin) return callback(null, true); // allow Postman or curl requests without origin
//     if (allowedOrigins.indexOf(origin) === -1) {
//       return callback(new Error('Not allowed by CORS'), false);
//     }
//     return callback(null, true);
//   },
//   credentials: true
// }));
const allowedOrigins = ["http://localhost:5173", "https://kutumb-ruddy.vercel.app", ...(process.env.FRONTEND_URL || "").split(",").map((origin) => origin.trim()).filter(Boolean)];

app.use(cors({
  origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)),
  credentials: true
}));

const connect=require("./config/database");
const PORT=process.env.PORT || process.env.port || 4000;



const cookieParser = require('cookie-parser');
app.use(express.json());
app.use(cookieParser());



app.use("/",User);
app.get("/",(req,res)=>{
    return res.json({
        success:true,
        message:"Your server is up and running..."
    });
});

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `API route ${req.method} ${req.originalUrl} was not found. Restart the backend to load the latest routes.`,
    });
});

async function start() {
    try {
        await connect.connect();
        app.listen(PORT, () => {
            console.log(`App is running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}

start();

