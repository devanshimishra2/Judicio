const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/db');

class Case extends Model {}

Case.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    case_number: { type: DataTypes.STRING, allowNull: false, unique: true },
    title: { type: DataTypes.STRING, allowNull: false },
    case_type: DataTypes.STRING,
    court: DataTypes.STRING,
    jurisdiction: DataTypes.STRING,
    status: {
      type: DataTypes.ENUM('filed', 'in_progress', 'hearing_scheduled', 'judgment_reserved', 'disposed', 'appealed', 'closed'),
      defaultValue: 'filed'
    },
    description: DataTypes.TEXT,
    filed_date: DataTypes.DATEONLY,
    client_id: { type: DataTypes.UUID, allowNull: false },
    lead_lawyer_id: { type: DataTypes.UUID, allowNull: false },
    firm_id: DataTypes.UUID
  },
  { sequelize, modelName: 'Case', tableName: 'cases' }
);

module.exports = Case;
