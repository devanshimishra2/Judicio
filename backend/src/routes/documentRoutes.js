const router = require("express").Router();
const c = require("../controllers/documentController");
const { authenticate, authorize } = require("../middleware/auth");
const caseAccess = require("../middleware/caseAccess");
const upload = require("../middleware/upload");

router.use(authenticate);
// multer must run first so case_id from the multipart body is available to caseAccess
router.post("/", authorize("admin", "partner", "lawyer", "paralegal"), upload.single("file"), caseAccess, c.uploadDocument);
router.get("/case/:caseId", caseAccess, c.getDocumentsForCase);
router.get("/:id/download", c.downloadDocument);

module.exports = router;
