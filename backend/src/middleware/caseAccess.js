const { Case } = require('../models');

// Ensures the logged-in user may access the case referenced by the request.
// Looks for the case id in params (id / caseId) or body (case_id).
module.exports = async function caseAccess(req, res, next) {
  try {
    const caseId = req.params.caseId || req.params.id || req.body.case_id;
    if (!caseId) return next();

    const c = await Case.findByPk(caseId);
    if (!c) return res.status(404).json({ error: 'Case not found' });

    const { role, id } = req.user;
    const isStaffWide = role === 'admin' || role === 'partner';
    const allowed =
      isStaffWide ||
      c.client_id === id ||
      c.lead_lawyer_id === id ||
      (role === 'paralegal' && c.firm_id && c.firm_id === req.user.firm_id);

    if (!allowed) return res.status(403).json({ error: 'You do not have access to this case' });
    req.case = c;
    next();
  } catch (err) {
    next(err);
  }
};
