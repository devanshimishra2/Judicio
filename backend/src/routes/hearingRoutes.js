const router = require("express").Router();
const c = require("../controllers/hearingController");
const { authenticate, authorize } = require("../middleware/auth");
const caseAccess = require("../middleware/caseAccess");

const staff = authorize("admin", "partner", "lawyer", "paralegal");

router.use(authenticate);
router.post("/", staff, caseAccess, c.createHearing);
router.get("/upcoming", c.getUpcomingHearings);
router.get("/case/:caseId", caseAccess, c.getHearingsForCase);
router.put("/:id", staff, c.updateHearing);

module.exports = router;
