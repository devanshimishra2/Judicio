const fs = require("fs");
const { Document, Case, User } = require("../models");
const { emitCaseUpdate } = require("../sockets");

exports.uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    const { title, doc_type, access_level } = req.body;
    if (!title) return res.status(400).json({ error: "title is required" });

    // Version control: same title within a case -> version + 1
    const latest = await Document.findOne({ where: { case_id: req.case.id, title }, order: [["version", "DESC"]] });
    const doc = await Document.create({
      case_id: req.case.id, title, doc_type, original_name: req.file.originalname,
      version: latest ? latest.version + 1 : 1,
      file_path: req.file.path, file_size: req.file.size, mime_type: req.file.mimetype,
      access_level: access_level === "internal" ? "internal" : "client_visible",
      uploaded_by: req.user.id
    });
    // Internal documents are never broadcast to the case room (clients are in it)
    if (doc.access_level === "client_visible") emitCaseUpdate(req.case.id, "document_uploaded", doc);
    res.status(201).json(doc);
  } catch (err) { next(err); }
};

exports.getDocumentsForCase = async (req, res, next) => {
  try {
    const where = { case_id: req.params.caseId };
    if (req.user.role === "client") where.access_level = "client_visible";
    res.json(await Document.findAll({
      where,
      include: [{ model: User, as: "uploader", attributes: ["id", "name"] }],
      order: [["created_at", "DESC"]]
    }));
  } catch (err) { next(err); }
};

exports.downloadDocument = async (req, res, next) => {
  try {
    const doc = await Document.findByPk(req.params.id);
    if (!doc) return res.status(404).json({ error: "Document not found" });

    const c = await Case.findByPk(doc.case_id);
    const { id, role } = req.user;
    const allowed = role === "admin" || role === "partner" || c.client_id === id || c.lead_lawyer_id === id;
    if (!allowed) return res.status(403).json({ error: "Access denied" });
    if (role === "client" && doc.access_level !== "client_visible") return res.status(403).json({ error: "Access denied" });
    if (!fs.existsSync(doc.file_path)) return res.status(404).json({ error: "File missing on server" });

    res.download(doc.file_path, doc.original_name || doc.title);
  } catch (err) { next(err); }
};
