const { Op } = require("sequelize");
const { Message, User } = require("../models");
const { emitCaseUpdate } = require("../sockets");

exports.sendMessage = async (req, res, next) => {
  try {
    const { body } = req.body;
    if (!body || !body.trim()) return res.status(400).json({ error: "Message body is required" });
    const m = await Message.create({ case_id: req.case.id, sender_id: req.user.id, body: body.trim() });
    const full = await Message.findByPk(m.id, { include: [{ model: User, as: "sender", attributes: ["id", "name", "role"] }] });
    emitCaseUpdate(req.case.id, "new_message", full);
    res.status(201).json(full);
  } catch (err) { next(err); }
};

exports.getMessagesForCase = async (req, res, next) => {
  try {
    res.json(await Message.findAll({
      where: { case_id: req.params.caseId },
      include: [{ model: User, as: "sender", attributes: ["id", "name", "role"] }],
      order: [["created_at", "ASC"]]
    }));
  } catch (err) { next(err); }
};

exports.markAsRead = async (req, res, next) => {
  try {
    await Message.update({ read_status: true }, { where: { case_id: req.params.caseId, sender_id: { [Op.ne]: req.user.id } } });
    res.json({ success: true });
  } catch (err) { next(err); }
};
