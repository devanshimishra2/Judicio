const { Op } = require("sequelize");
const { Hearing, Case, StatusLog } = require("../models");
const { emitCaseUpdate } = require("../sockets");

exports.createHearing = async (req, res, next) => {
  try {
    const { hearing_date, hearing_time, court_room, judge_name, purpose } = req.body;
    if (!hearing_date) return res.status(400).json({ error: "hearing_date is required" });

    const c = req.case;
    const hearing = await Hearing.create({
      case_id: c.id, hearing_date, hearing_time, court_room, judge_name, purpose, created_by: req.user.id
    });
    emitCaseUpdate(c.id, "hearing_created", hearing);

    // Scheduling a hearing automatically advances the case and logs it
    if (c.status === "filed" || c.status === "in_progress") {
      const old = c.status;
      c.status = "hearing_scheduled";
      await c.save();
      const log = await StatusLog.create({
        case_id: c.id, old_status: old, new_status: c.status, changed_by: req.user.id, note: "Hearing scheduled"
      });
      emitCaseUpdate(c.id, "status_updated", {
        case_id: c.id, old_status: old, new_status: c.status,
        changed_by: { id: req.user.id, name: req.user.name }, note: "Hearing scheduled", changed_at: log.created_at
      });
    }
    res.status(201).json(hearing);
  } catch (err) { next(err); }
};

exports.getHearingsForCase = async (req, res, next) => {
  try {
    res.json(await Hearing.findAll({ where: { case_id: req.params.caseId }, order: [["hearing_date", "DESC"]] }));
  } catch (err) { next(err); }
};

exports.getUpcomingHearings = async (req, res, next) => {
  try {
    const caseWhere = {};
    if (req.user.role === "client") caseWhere.client_id = req.user.id;
    else if (req.user.role === "lawyer" || req.user.role === "paralegal") caseWhere.lead_lawyer_id = req.user.id;

    const today = new Date().toISOString().slice(0, 10);
    const hearings = await Hearing.findAll({
      where: { hearing_date: { [Op.gte]: today }, status: "scheduled" },
      include: [{ model: Case, where: caseWhere, required: true, attributes: ["id", "title", "case_number"] }],
      order: [["hearing_date", "ASC"]]
    });
    res.json(hearings);
  } catch (err) { next(err); }
};

exports.updateHearing = async (req, res, next) => {
  try {
    const hearing = await Hearing.findByPk(req.params.id);
    if (!hearing) return res.status(404).json({ error: "Hearing not found" });

    const c = await Case.findByPk(hearing.case_id);
    const { id, role } = req.user;
    if (!(role === "admin" || role === "partner" || c.lead_lawyer_id === id)) {
      return res.status(403).json({ error: "You do not have access to this case" });
    }

    ["status", "outcome", "next_hearing_date", "hearing_date", "hearing_time", "court_room", "judge_name", "purpose"].forEach((f) => {
      if (req.body[f] !== undefined) hearing[f] = req.body[f];
    });
    await hearing.save();

    // Adjourned with a next date -> automatically schedule the follow-up hearing
    if (req.body.status === "adjourned" && req.body.next_hearing_date) {
      const next = await Hearing.create({
        case_id: hearing.case_id, hearing_date: req.body.next_hearing_date, court_room: hearing.court_room,
        judge_name: hearing.judge_name, purpose: hearing.purpose, created_by: req.user.id
      });
      emitCaseUpdate(hearing.case_id, "hearing_created", next);
    }
    emitCaseUpdate(hearing.case_id, "hearing_updated", hearing);
    res.json(hearing);
  } catch (err) { next(err); }
};
