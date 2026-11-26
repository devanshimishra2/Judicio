const router = require("express").Router();
const c = require("../controllers/authController");
const { authenticate, authorize } = require("../middleware/auth");

router.post("/register", c.register);
router.post("/login", c.login);
router.get("/me", authenticate, c.me);
router.get("/users", authenticate, authorize("admin", "partner", "lawyer"), c.listUsers);

module.exports = router;
