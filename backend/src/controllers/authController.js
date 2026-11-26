const jwt = require("jsonwebtoken");
const { User } = require("../models");

function generateToken(user) {
  return jwt.sign({ id: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });
}

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: "name, email and password are required" });
    if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters" });
    if (await User.findOne({ where: { email } })) return res.status(409).json({ error: "Email already registered" });

    // Self-registration always creates a client. Staff accounts are created by an admin / seed script.
    const user = await User.create({ name, email, password_hash: password, role: "client", phone });
    res.status(201).json({ token: generateToken(user), user: publicUser(user) });
  } catch (err) { next(err); }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email: email || "" } });
    if (!user || !(await user.validPassword(password || ""))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    res.json({ token: generateToken(user), user: publicUser(user) });
  } catch (err) { next(err); }
};

exports.me = (req, res) => res.json(publicUser(req.user));

// Used by the "New Case" form dropdowns
exports.listUsers = async (req, res, next) => {
  try {
    const where = req.query.role ? { role: req.query.role } : {};
    const users = await User.findAll({ where, attributes: ["id", "name", "email", "role"], order: [["name", "ASC"]] });
    res.json(users);
  } catch (err) { next(err); }
};
