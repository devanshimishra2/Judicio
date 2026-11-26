const { Op } = require("sequelize");
const { Case, CaseParty, StatusLog, User, Hearing } = require("../models");
const { emitCaseUpdate } = require("../sockets");

const STATUSES = ["filed", "in_progress", "hearing_scheduled", "judgment_reserved", "disposed", "appealed", "closed"];
const userAttrs = ["id", "name", "email"];

exports.createCase = async (req, res, next) => {
  try {
    const { case_number, title, case_type, court, jurisdiction, description, filed_date, client_id, lead_lawyer_id } = req.body;
    if (!case_number || !title || !client_id || !lead_lawyer_id) {
      return res.status(400).json({ error: "case_number, title, client and lead lawyer are required" });
    }
    if (await Case.findOne({ where: { case_number } })) {
      return res.status(409).json({ error: "A case with this number already exists" });
    }
    const newCase = await Case.create({
      case_number, title, case_type, court, jurisdiction, description, filed_date,
      client_id, lead_lawyer_id, firm_id: req.user.firm_id
    });
    await StatusLog.create({ case_id: newCase.id, old_status: null, new_status: newCase.status, changed_by: req.user.id, note: "Case created" });
    res.status(201).json(newCase);
  } catch (err) { next(err); }
};

exports.getCases = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const where = {};
    if (req.user.role === "client") where.client_id = req.user.id;
    else if (req.user.role === "lawyer" || req.user.role === "paralegal") where.lead_lawyer_id = req.user.id;
    if (status) where.status = status;
    if (search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { case_number: { [Op.like]: `%${search}%` } }
      ];
    }
    const cases = await Case.findAll({
      where,
      include: [
        { model: User, as: "client", attributes: userAttrs },
        { model: User, as: "leadLawyer", attributes: userAttrs }
      ],
      order: [["created_at", "DESC"]]
    });
    res.json(cases);
  } catch (err) { next(err); }
};

exports.getCaseById = async (req, res, next) => {
  try {
    const c = await Case.findByPk(req.params.id, {
      include: [
        { model: User, as: "client", attributes: userAttrs },
        { model: User, as: "leadLawyer", attributes: userAttrs },
        { model: CaseParty, as: "parties" }
      ]
    });
    res.json(c);
  } catch (err) { next(err); }
};

exports.updateCaseStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    if (!STATUSES.includes(status)) return res.status(400).json({ error: "Invalid status value" });

    const c = req.case;
    const oldStatus = c.status;
    if (oldStatus === status) return res.json(c);
    c.status = status;
    await c.save();

    const log = await StatusLog.create({ case_id: c.id, old_status: oldStatus, new_status: status, changed_by: req.user.id, note });
    emitCaseUpdate(c.id, "status_updated", {
      case_id: c.id, old_status: oldStatus, new_status: status,
      changed_by: { id: req.user.id, name: req.user.name }, note, changed_at: log.created_at
    });
    res.json(c);
  } catch (err) { next(err); }
};

exports.addParty = async (req, res, next) => {
  try {
    const { party_name, role, contact_info } = req.body;
    if (!party_name) return res.status(400).json({ error: "party_name is required" });
    res.status(201).json(await CaseParty.create({ case_id: req.params.id, party_name, role, contact_info }));
  } catch (err) { next(err); }
};

exports.getStatusHistory = async (req, res, next) => {
  try {
    const logs = await StatusLog.findAll({
      where: { case_id: req.params.id },
      include: [{ model: User, as: "changedByUser", attributes: ["id", "name", "role"] }],
      order: [["created_at", "DESC"]]
    });
    res.json(logs);
  } catch (err) { next(err); }
};

exports.deleteCase = async (req, res, next) => {
  try {
    await req.case.destroy();
    res.status(204).send();
  } catch (err) { next(err); }
};

exports.STATUSES = STATUSES;
