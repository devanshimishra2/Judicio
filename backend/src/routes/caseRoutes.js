const router = require("express").Router();
const c = require("../controllers/caseController");
const { authenticate, authorize } = require("../middleware/auth");
const caseAccess = require("../middleware/caseAccess");

const staff = authorize("admin", "partner", "lawyer", "paralegal");

router.use(authenticate);
router.post("/", authorize("admin", "partner", "lawyer"), c.createCase);
router.get("/", c.getCases);
router.get("/:id", caseAccess, c.getCaseById);
router.patch("/:id/status", staff, caseAccess, c.updateCaseStatus);
router.get("/:id/status-history", caseAccess, c.getStatusHistory);
router.post("/:id/parties", staff, caseAccess, c.addParty);
router.delete("/:id", authorize("admin", "partner"), caseAccess, c.deleteCase);

module.exports = router;
