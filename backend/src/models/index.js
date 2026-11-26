const sequelize = require('../config/db');
const User = require('./User');
const Case = require('./Case');
const CaseParty = require('./CaseParty');
const Hearing = require('./Hearing');
const Document = require('./Document');
const Message = require('./Message');
const StatusLog = require('./StatusLog');

User.hasMany(Case, { foreignKey: 'client_id', as: 'clientCases' });
User.hasMany(Case, { foreignKey: 'lead_lawyer_id', as: 'lawyerCases' });
Case.belongsTo(User, { foreignKey: 'client_id', as: 'client' });
Case.belongsTo(User, { foreignKey: 'lead_lawyer_id', as: 'leadLawyer' });

Case.hasMany(CaseParty, { foreignKey: 'case_id', as: 'parties', onDelete: 'CASCADE' });
CaseParty.belongsTo(Case, { foreignKey: 'case_id' });

Case.hasMany(Hearing, { foreignKey: 'case_id', as: 'hearings', onDelete: 'CASCADE' });
Hearing.belongsTo(Case, { foreignKey: 'case_id' });

Case.hasMany(Document, { foreignKey: 'case_id', as: 'documents', onDelete: 'CASCADE' });
Document.belongsTo(Case, { foreignKey: 'case_id' });
Document.belongsTo(User, { foreignKey: 'uploaded_by', as: 'uploader' });

Case.hasMany(Message, { foreignKey: 'case_id', as: 'messages', onDelete: 'CASCADE' });
Message.belongsTo(Case, { foreignKey: 'case_id' });
Message.belongsTo(User, { foreignKey: 'sender_id', as: 'sender' });

Case.hasMany(StatusLog, { foreignKey: 'case_id', as: 'statusLogs', onDelete: 'CASCADE' });
StatusLog.belongsTo(Case, { foreignKey: 'case_id' });
StatusLog.belongsTo(User, { foreignKey: 'changed_by', as: 'changedByUser' });

module.exports = { sequelize, User, Case, CaseParty, Hearing, Document, Message, StatusLog };
