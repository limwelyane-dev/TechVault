
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Product = require("../models/Product");
const Review = require("../models/Review");

const formatOrder = (order) => {
  if (!order) return null;

  return {
    id: order._id.toString(),
    user_id: order.userId?.toString(),
    status: order.status,
    created_at: order.createdAt,
  };
};

const createOrder = async (userId, items) => {
  if (!Array.isArray(items) || items.length === 0) {
    const error = new Error("Order must contain at least one item.");
    error.statusCode = 400;
    throw error;
  }

  for (const item of items) {
    if (!mongoose.isValidObjectId(item.productId)) {
      const error = new Error("Invalid product ID.");
      error.statusCode = 400;
      throw error;
    }

    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      const error = new Error("Quantity must be a positive integer.");
      error.statusCode = 400;
      throw error;
    }
  }

  const productIds = [
    ...new Set(items.map((item) => item.productId.toString())),
  ];

  const products = await Product.find({
    _id: { $in: productIds },
  }).select("_id price");

  const productMap = new Map(
    products.map((product) => [
      product._id.toString(),
      product,
    ])
  );

  const orderItems = items.map((item) => {
    const product = productMap.get(item.productId.toString());

    if (!product) {
      const error = new Error(
        `Product ${item.productId} does not exist.`
      );
      error.statusCode = 400;
      throw error;
    }

    return {
      productId: product._id,
      quantity: item.quantity,
      price: product.price,
    };
  });

  const order = await Order.create({
    userId,
    items: orderItems,
  });

  return formatOrder(order);
};

const getOrdersByUser = async (userId) => {
  const orders = await Order.find({ userId })
    .populate("items.productId", "name")
    .sort({ createdAt: -1 });

  if (orders.length === 0) return [];

  const orderIds = orders.map((order) => order._id);

  const reviews = await Review.find({
    userId,
    orderId: { $in: orderIds },
  }).select("orderId productId");

  const reviewedSet = new Set(
    reviews.map(
      (review) =>
        `${review.orderId.toString()}_${review.productId.toString()}`
    )
  );


  return orders.flatMap((order) =>
    order.items.map((item) => {
      const product = item.productId;

      return {
        order_id: order._id.toString(),
        created_at: order.createdAt,
        status: order.status,
        product_id: product?._id.toString() ?? null,
        product_name: product?.name ?? "Product unavailable",
        price: item.price,
        quantity: item.quantity,
        subtotal: item.price * item.quantity,
        has_reviewed: product
          ? reviewedSet.has(
              `${order._id.toString()}_${product._id.toString()}`
            )
          : false,
      };
    })
  );
};

const getOrderById = async (orderId, userId) => {
  if (!mongoose.isValidObjectId(orderId)) return [];

  const order = await Order.findOne({
    _id: orderId,
    userId,
  }).populate("items.productId", "name");

  if (!order) return [];

  return order.items.map((item) => {
    const product = item.productId;

    return {
      order_id: order._id.toString(),
      created_at: order.createdAt,
      product_id: product?._id.toString() ?? null,
      product_name: product?.name ?? "Product unavailable",
      price: item.price,
      quantity: item.quantity,
      subtotal: item.price * item.quantity,
    };
  });
};

const getAllOrders = async () => {
  const orders = await Order.find()
    .populate("userId", "name email")
    .populate("items.productId", "name")
    .sort({ createdAt: -1 });

  return orders.flatMap((order) =>
    order.items.map((item) => {
      const user = order.userId;
      const product = item.productId;

      return {
        order_id: order._id.toString(),
        created_at: order.createdAt,
        status: order.status,
        user_id: user?._id.toString() ?? null,
        customer_name: user?.name ?? "Unknown customer",
        customer_email: user?.email ?? "",
        product_id: product?._id.toString() ?? null,
        product_name: product?.name ?? "Product unavailable",
        quantity: item.quantity,
        price: item.price,
        subtotal: item.price * item.quantity,
      };
    })
  );
};

const updateOrderStatus = async (orderId, status) => {
  if (!mongoose.isValidObjectId(orderId)) return null;

  const order = await Order.findByIdAndUpdate(
    orderId,
    { status },
    {
      new: true,
      runValidators: true,
    }
  );

  return formatOrder(order);
};


const getOrderByIdForAdmin = async (orderId) => {
  if (!mongoose.isValidObjectId(orderId)) return null;

  const order = await Order.findById(orderId).select("_id status");

  if (!order) return null;

  return {
    id: order._id.toString(),
    status: order.status,
  };
};

const getRecentOrders = async () => {
  const orders = await Order.find()
    .populate("userId", "name")
    .sort({ createdAt: -1 })
    .limit(5);

  return orders.map((order) => {
    const total = order.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    return {
      order_id: order._id.toString(),
      created_at: order.createdAt,
      status: order.status,
      customer_name: order.userId?.name ?? "Unknown customer",
      total,
    };
  });
};

const deleteOrder = async (orderId, userId) => {
  if (!mongoose.isValidObjectId(orderId)) return null;

  const order = await Order.findOneAndDelete({
    _id: orderId,
    userId,
    status: { $in: ["delivered", "cancelled"] },
  });

  return formatOrder(order);
};

module.exports = {
  createOrder,
  getOrdersByUser,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  getOrderByIdForAdmin,
  getRecentOrders,
  deleteOrder,
};
