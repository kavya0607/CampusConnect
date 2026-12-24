const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { CloudinaryStorage } = require("multer-storage-cloudinary-v2");

dotenv.config();

const app = express();
const PORT = 3000;

const Resource = require("./models/resource");
const User = require("./models/user");

app.use(cors());
app.use(express.json());

// CHECK REQUIRED SECRETS
if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing in .env");
    process.exit(1);
}

// CLOUDINARY CONFIGURATION
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// MONGODB CONNECTION
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB Connected Successfully!"))
    .catch(error => console.error("MongoDB Error:", error.message));


// JWT AUTHENTICATION MIDDLEWARE
function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Please login to perform this action!"
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.userId;
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired login session. Please login again!"
        });
    }
}


// CLOUDINARY PDF STORAGE
const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: "campusconnect",
        resource_type: "raw",
        allowed_formats: ["pdf"]
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        if (
            file.mimetype === "application/pdf" &&
            file.originalname.toLowerCase().endsWith(".pdf")
        ) {
            cb(null, true);
        } else {
            cb(new Error("Only PDF files are allowed!"));
        }
    }
});


// HOME ROUTE
app.get("/", (req, res) => {
    res.send("Welcome to CampusConnect Backend!");
});


// SIGNUP API
app.post("/api/auth/signup", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required!"
            });
        }

        if (typeof password !== "string" || password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters!"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered!"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const newUser = new User({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword
        });

        await newUser.save();

        const token = jwt.sign(
            { userId: newUser._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.status(201).json({
            message: "Account created successfully!",
            token,
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email
            }
        });

    } catch (error) {
        console.error("Signup Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email already registered!"
            });
        }

        res.status(500).json({
            message: "Signup failed!"
        });
    }
});


// LOGIN API
app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required!"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password!"
            });
        }

        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Invalid email or password!"
            });
        }

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.json({
            message: "Login successful!",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        res.status(500).json({
            message: "Login failed!"
        });
    }
});


// SUBJECT LIST
app.get("/api/resources", (req, res) => {
    res.json([
        "DBMS",
        "Operating Systems",
        "OOPs",
        "Discrete Mathematics"
    ]);
});


// UPLOAD PDF - LOGIN REQUIRED
app.post(
    "/api/upload",
    verifyToken,
    upload.single("pdf"),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    message: "Please select a PDF file!"
                });
            }

            const { subject } = req.body;

            if (!subject) {
                await cloudinary.uploader.destroy(
                    req.file.filename,
                    { resource_type: "raw" }
                );

                return res.status(400).json({
                    message: "Please select a subject!"
                });
            }

            const resource = new Resource({
                subject,
                fileName: req.file.originalname,
                filePath: req.file.path,
                cloudinaryPublicId: req.file.filename,
                uploadedBy: req.userId
            });

            await resource.save();

            const populatedResource = await Resource.findById(resource._id)
                .populate("uploadedBy", "name");

            res.status(201).json({
                message: "PDF uploaded successfully!",
                resource: populatedResource
            });

        } catch (error) {
            console.error("Upload Error:", error);

            if (req.file && req.file.filename) {
                await cloudinary.uploader.destroy(
                    req.file.filename,
                    { resource_type: "raw" }
                ).catch(console.error);
            }

            res.status(500).json({
                message: "PDF upload failed!"
            });
        }
    }
);


// GET SAVED RESOURCES - PUBLIC
app.get("/api/saved-resources", async (req, res) => {
    try {
        const resources = await Resource.find()
            .populate("uploadedBy", "name")
            .sort({ uploadedAt: -1 });

        res.json(resources);

    } catch (error) {
        console.error("Fetch Resources Error:", error);

        res.status(500).json({
            message: "Could not fetch resources"
        });
    }
});


// GET MY UPLOADS
app.get("/api/my-uploads", verifyToken, async (req, res) => {
    try {
        const resources = await Resource.find({
            uploadedBy: req.userId
        })
            .populate("uploadedBy", "name")
            .sort({ uploadedAt: -1 });

        res.json(resources);

    } catch (error) {
        console.error("My Uploads Error:", error);

        res.status(500).json({
            message: "Could not fetch your uploads"
        });
    }
});


// ADD / REMOVE BOOKMARK
app.post("/api/bookmarks/:id", verifyToken, async (req, res) => {
    try {
        const resource = await Resource.findById(req.params.id);

        if (!resource) {
            return res.status(404).json({
                message: "PDF not found!"
            });
        }

        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found!"
            });
        }

        const bookmarkIndex = user.bookmarks.findIndex(
            id => id.toString() === req.params.id
        );

        let bookmarked;

        if (bookmarkIndex === -1) {
            user.bookmarks.push(resource._id);
            bookmarked = true;
        } else {
            user.bookmarks.splice(bookmarkIndex, 1);
            bookmarked = false;
        }

        await user.save();

        res.json({
            message: bookmarked
                ? "PDF bookmarked successfully!"
                : "Bookmark removed successfully!",
            bookmarked
        });

    } catch (error) {
        console.error("Bookmark Error:", error);

        res.status(500).json({
            message: "Could not update bookmark!"
        });
    }
});


// GET MY BOOKMARKS
app.get("/api/bookmarks", verifyToken, async (req, res) => {
    try {
        const user = await User.findById(req.userId)
            .populate({
                path: "bookmarks",
                populate: {
                    path: "uploadedBy",
                    select: "name"
                }
            });

        if (!user) {
            return res.status(404).json({
                message: "User not found!"
            });
        }

        res.json(user.bookmarks);

    } catch (error) {
        console.error("Fetch Bookmarks Error:", error);

        res.status(500).json({
            message: "Could not fetch bookmarks!"
        });
    }
});
// SUBMIT OR UPDATE PDF RATING
app.post(
    "/api/resources/:id/rate",
    verifyToken,
    async (req, res) => {
        try {
            const { rating } = req.body;
            const numericRating = Number(rating);

            if (
                !Number.isInteger(numericRating) ||
                numericRating < 1 ||
                numericRating > 5
            ) {
                return res.status(400).json({
                    message: "Rating must be a whole number from 1 to 5!"
                });
            }

            const resource = await Resource.findById(req.params.id);

            if (!resource) {
                return res.status(404).json({
                    message: "PDF not found!"
                });
            }

            const existingRating = resource.ratings.find(
                item => item.user.toString() === req.userId
            );

            if (existingRating) {
                existingRating.rating = numericRating;
            } else {
                resource.ratings.push({
                    user: req.userId,
                    rating: numericRating
                });
            }

            await resource.save();

            const totalRatings = resource.ratings.length;

            const averageRating = totalRatings
                ? Number((
                    resource.ratings.reduce(
                        (sum, item) => sum + item.rating,
                        0
                    ) / totalRatings
                ).toFixed(1))
                : 0;

            res.json({
                message: "Rating submitted successfully!",
                averageRating,
                totalRatings,
                yourRating: numericRating
            });

        } catch (error) {
            console.error("Rating Error:", error);

            res.status(500).json({
                message: "Could not submit rating!"
            });
        }
    }
);


// GET PDF RATINGS
app.get("/api/resources/:id/ratings", async (req, res) => {
    try {
        const resource = await Resource.findById(req.params.id);

        if (!resource) {
            return res.status(404).json({
                message: "PDF not found!"
            });
        }

        const totalRatings = resource.ratings.length;

        const averageRating = totalRatings
            ? Number((
                resource.ratings.reduce(
                    (sum, item) => sum + item.rating,
                    0
                ) / totalRatings
            ).toFixed(1))
            : 0;

        let yourRating = 0;
        const authHeader = req.headers.authorization;

        if (authHeader && authHeader.startsWith("Bearer ")) {
            try {
                const decoded = jwt.verify(
                    authHeader.split(" ")[1],
                    process.env.JWT_SECRET
                );

                const existingRating = resource.ratings.find(
                    item => item.user.toString() === decoded.userId
                );

                if (existingRating) {
                    yourRating = existingRating.rating;
                }
            } catch (error) {
                // Public rating information remains available.
            }
        }

        res.json({
            averageRating,
            totalRatings,
            yourRating
        });

    } catch (error) {
        console.error("Fetch Rating Error:", error);

        res.status(500).json({
            message: "Could not fetch ratings!"
        });
    }
});


// ADD A REVIEW
app.post(
    "/api/resources/:id/reviews",
    verifyToken,
    async (req, res) => {
        try {
            const comment = req.body.comment;

            if (typeof comment !== "string" || !comment.trim()) {
                return res.status(400).json({
                    message: "Please write a review!"
                });
            }

            if (comment.trim().length > 500) {
                return res.status(400).json({
                    message: "Review cannot exceed 500 characters!"
                });
            }

            const resource = await Resource.findById(req.params.id);

            if (!resource) {
                return res.status(404).json({
                    message: "PDF not found!"
                });
            }

            resource.reviews.push({
                user: req.userId,
                comment: comment.trim()
            });

            await resource.save();

            // FIX: Populate reviews from the parent document
            await resource.populate("reviews.user", "name");

            const savedReview =
                resource.reviews[resource.reviews.length - 1];

            res.status(201).json({
                message: "Review added successfully!",
                review: savedReview
            });

        } catch (error) {
            console.error("Add Review Error:", error);

            res.status(500).json({
                message: "Could not add review!"
            });
        }
    }
);


// GET ALL REVIEWS FOR A PDF
app.get(
    "/api/resources/:id/reviews",
    async (req, res) => {
        try {
            const resource = await Resource.findById(req.params.id)
                .populate("reviews.user", "name");

            if (!resource) {
                return res.status(404).json({
                    message: "PDF not found!"
                });
            }

            const reviews = resource.reviews
                .slice()
                .sort((a, b) =>
                    new Date(b.createdAt) - new Date(a.createdAt)
                );

            res.json(reviews);

        } catch (error) {
            console.error("Fetch Reviews Error:", error);

            res.status(500).json({
                message: "Could not fetch reviews!"
            });
        }
    }
);


// EDIT YOUR OWN REVIEW
app.put(
    "/api/resources/:id/reviews/:reviewId",
    verifyToken,
    async (req, res) => {
        try {
            const comment = req.body.comment;

            if (typeof comment !== "string" || !comment.trim()) {
                return res.status(400).json({
                    message: "Please write a review!"
                });
            }

            if (comment.trim().length > 500) {
                return res.status(400).json({
                    message: "Review cannot exceed 500 characters!"
                });
            }

            const resource = await Resource.findById(req.params.id);

            if (!resource) {
                return res.status(404).json({
                    message: "PDF not found!"
                });
            }

            const review = resource.reviews.id(req.params.reviewId);

            if (!review) {
                return res.status(404).json({
                    message: "Review not found!"
                });
            }

            if (review.user.toString() !== req.userId) {
                return res.status(403).json({
                    message: "You can only edit your own review!"
                });
            }

            review.comment = comment.trim();
            review.updatedAt = new Date();

            await resource.save();

            await resource.populate("reviews.user", "name");

            const updatedReview =
                resource.reviews.id(req.params.reviewId);

            res.json({
                message: "Review updated successfully!",
                review: updatedReview
            });

        } catch (error) {
            console.error("Edit Review Error:", error);

            res.status(500).json({
                message: "Could not update review!"
            });
        }
    }
);


// DELETE YOUR OWN REVIEW
app.delete(
    "/api/resources/:id/reviews/:reviewId",
    verifyToken,
    async (req, res) => {
        try {
            const resource = await Resource.findById(req.params.id);

            if (!resource) {
                return res.status(404).json({
                    message: "PDF not found!"
                });
            }

            const review = resource.reviews.id(req.params.reviewId);

            if (!review) {
                return res.status(404).json({
                    message: "Review not found!"
                });
            }

            if (review.user.toString() !== req.userId) {
                return res.status(403).json({
                    message: "You can only delete your own review!"
                });
            }

            review.deleteOne();
            await resource.save();

            res.json({
                message: "Review deleted successfully!"
            });

        } catch (error) {
            console.error("Delete Review Error:", error);

            res.status(500).json({
                message: "Could not delete review!"
            });
        }
    }
);


// DELETE PDF - ONLY OWNER CAN DELETE
app.delete("/api/resources/:id", verifyToken, async (req, res) => {
    try {
        const resource = await Resource.findById(req.params.id);

        if (!resource) {
            return res.status(404).json({
                message: "Resource not found"
            });
        }

        if (
            !resource.uploadedBy ||
            resource.uploadedBy.toString() !== req.userId
        ) {
            return res.status(403).json({
                message: "You can only delete PDFs uploaded by you!"
            });
        }

        if (resource.cloudinaryPublicId) {
            await cloudinary.uploader.destroy(
                resource.cloudinaryPublicId,
                { resource_type: "raw" }
            );
        }

        await User.updateMany(
            { bookmarks: resource._id },
            { $pull: { bookmarks: resource._id } }
        );

        await resource.deleteOne();

        res.json({
            message: "PDF deleted successfully!"
        });

    } catch (error) {
        console.error("Delete Error:", error);

        res.status(500).json({
            message: "Could not delete PDF"
        });
    }
});


// START SERVER
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});