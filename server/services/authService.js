
const User = require("../models/User");
const bcrypt = require("bcrypt");

const createUser = async (name, email, password) => {
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  });

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
};

const findUserByEmail = async (email) => {
  return await User.findOne({
    email: email.toLowerCase().trim(),
  }).select("+password");
};

module.exports = {
  createUser,
  findUserByEmail,
};
