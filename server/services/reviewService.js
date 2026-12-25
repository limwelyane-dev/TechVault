
const mongoose = require("mongoose");

const Review = require("../models/Review");
const Order = require("../models/Order");


const createReview = async ({
  userId,
  productId,
  orderId,
  rating,
  comment,
}) => {

  if (
    !mongoose.isValidObjectId(userId) ||
    !mongoose.isValidObjectId(productId) ||
    !mongoose.isValidObjectId(orderId)
  ) {
    const error = new Error("Invalid user, product, or order ID.");
    error.statusCode = 400;
    throw error;
  }

  const eligibleOrder = await Order.findOne({
    _id: orderId,
    userId,
    status: "delivered",
    "items.productId": productId,
  });

  if (!eligibleOrder) {
    const error = new Error(
      "You can review this product only after your order is delivered."
    );
    error.statusCode = 403;
    throw error;
  }

  return Review.create({
    userId,
    productId,
    orderId,
    rating,
    comment: comment || null,
  });
};

const getProductReviews = async (productId) => {
  if (!mongoose.isValidObjectId(productId)) {
    return [];
  }

  const reviews = await Review.find({ productId })
    .populate("userId", "name")
    .sort({ createdAt: -1 });

  return reviews.map((review) => ({
    id: review._id.toString(),
    rating: review.rating,
    comment: review.comment,
    created_at: review.createdAt,
    customer_name: review.userId?.name ?? "Unknown customer",
  }));
};

const getProductRatingSummary = async (productId) => {
  if (!mongoose.isValidObjectId(productId)) {
    return {
      average_rating: null,
      review_count: 0,
    };
  }

  const result = await Review.aggregate([
    {
      $match: {
        productId: new mongoose.Types.ObjectId(productId),
      },
    },
    {
      $group: {
        _id: null,
        average_rating: {
          $avg: "$rating",
        },
        review_count: {
          $sum: 1,
        },
      },
    },
    {
      $project: {
        _id: 0,
        average_rating: {
          $round: ["$average_rating", 1],
        },
        review_count: 1,
      },
    },
  ]);

  return result[0] || {
    average_rating: null,
    review_count: 0,
  };
};

module.exports = {
  createReview,
  getProductReviews,
  getProductRatingSummary,
};
