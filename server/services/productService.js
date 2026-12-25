
const mongoose = require("mongoose");

const Product = require("../models/Product");

const getAllProducts = async () => {
  return Product.aggregate([
    {
      $match: {
        is_active: true,
      },
    },
    {
      $lookup: {
        from: "reviews",
        localField: "_id",
        foreignField: "productId",
        as: "reviews",
      },
    },
    {
      $addFields: {
        id: { $toString: "$_id" },
        average_rating: {
          $ifNull: [
            { $round: [{ $avg: "$reviews.rating" }, 1] },
            0,
          ],
        },
        review_count: {
          $size: "$reviews",
        },
      },
    },
    {
      $project: {
        reviews: 0,
      },
    },
    {
      $sort: {
        createdAt: -1,
      },
    },
  ]);
};

const getAllProductsForAdmin = async () => {
  return Product.find().sort({ createdAt: -1 });
};

const createProduct = async (name, price, category, image_url) => {
  return Product.create({
    name,
    price,
    category,
    image_url,
  });
};

const updateProduct = async (id, name, price, category) => {
  if (!mongoose.isValidObjectId(id)) return null;

  return Product.findByIdAndUpdate(
    id,
    {
      name,
      price,
      category,
    },
    {
      new: true,
      runValidators: true,
    }
  );
};

const deleteProduct = async (id) => {
  if (!mongoose.isValidObjectId(id)) return null;

  return Product.findByIdAndUpdate(
    id,
    { is_active: false },
    {
      new: true,
      runValidators: true,
    }
  );
};

const restoreProduct = async (id) => {
  if (!mongoose.isValidObjectId(id)) return null;

  return Product.findByIdAndUpdate(
    id,
    { is_active: true },
    {
      new: true,
      runValidators: true,
    }
  );
};

module.exports = {
  getAllProducts,
  getAllProductsForAdmin,
  createProduct,
  updateProduct,
  deleteProduct,
  restoreProduct,
};
