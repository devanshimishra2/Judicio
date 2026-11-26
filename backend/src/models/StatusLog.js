const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/db');

// Append-only audit trail: who changed a case's status, when, and why.
class StatusLog extends Model {}

StatusLog.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    case_id: { type: DataTypes.UUID, allowNull: false },
    old_status: DataTypes.STRING,
    new_status: DataTypes.STRING,
    changed_by: { type: DataTypes.UUID, allowNull: false },
    note: DataTypes.STRING
  },
  { sequelize, modelName: 'StatusLog', tableName: 'status_logs', updatedAt: false }
);

module.exports = StatusLog;
