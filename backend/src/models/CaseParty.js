const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/db');

class CaseParty extends Model {}

CaseParty.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    case_id: { type: DataTypes.UUID, allowNull: false },
    party_name: { type: DataTypes.STRING, allowNull: false },
    role: {
      type: DataTypes.ENUM('opposing_party', 'opposing_counsel', 'witness', 'judge', 'other'),
      defaultValue: 'other'
    },
    contact_info: DataTypes.STRING
  },
  { sequelize, modelName: 'CaseParty', tableName: 'case_parties' }
);

module.exports = CaseParty;
