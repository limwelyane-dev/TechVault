
const Product = require("../models/Product");
const Order = require("../models/Order");
const User = require("../models/User");

const getDashboardStats = async () => {
  const [
    totalProducts,
    activeProducts,
    totalOrders,
    pendingOrders,
    totalCustomers,
    revenueResult,
  ] = await Promise.all([
    Product.countDocuments(),

    Product.countDocuments({ is_active: true }),

    Order.countDocuments(),

    Order.countDocuments({ status: "pending" }),

    User.countDocuments(),

    Order.aggregate([
      {
        $unwind: "$items",
      },
      {
        $group: {
          _id: null,
          total: {
            $sum: {
              $multiply: ["$items.price", "$items.quantity"],
            },
          },
        },
      },
    ]),
  ]);

  return {
    total_products: totalProducts,
    active_products: activeProducts,
    total_orders: totalOrders,
    pending_orders: pendingOrders,
    total_customers: totalCustomers,
    total_revenue: revenueResult[0]?.total ?? 0,
  };
};

module.exports = {
  getDashboardStats,
};
