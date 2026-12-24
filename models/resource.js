
const mongoose = require("mongoose");

const resourceSchema = new mongoose.Schema({
    subject: {
        type: String,
        required: true
    },

    fileName: {
        type: String,
        required: true
    },

    filePath: {
        type: String,
        required: true
    },

    cloudinaryPublicId: {
        type: String,
        required: true
    },

    uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    uploadedAt: {
        type: Date,
        default: Date.now
    },

    // STAR RATINGS
    ratings: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5
        }
    }],

    // COMMENTS AND REVIEWS
    reviews: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        comment: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },

        createdAt: {
            type: Date,
            default: Date.now
        },

        updatedAt: {
            type: Date,
            default: Date.now
        }
    }]
});


// AVERAGE RATING
resourceSchema.virtual("averageRating").get(function () {
    if (!this.ratings || this.ratings.length === 0) {
        return 0;
    }

    const total = this.ratings.reduce(
        (sum, item) => sum + item.rating,
        0
    );

    return Number((total / this.ratings.length).toFixed(1));
});


const Resource = mongoose.model("Resource", resourceSchema);

module.exports = Resource;
