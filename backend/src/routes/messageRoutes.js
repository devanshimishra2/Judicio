const router = require("express").Router();
const c = require("../controllers/messageController");
const { authenticate } = require("../middleware/auth");
const caseAccess = require("../middleware/caseAccess");

router.use(authenticate);
router.post("/", caseAccess, c.sendMessage);
router.get("/case/:caseId", caseAccess, c.getMessagesForCase);
router.patch("/case/:caseId/read", caseAccess, c.markAsRead);

module.exports = router;
