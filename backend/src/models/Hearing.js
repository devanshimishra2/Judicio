const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/db');

class Hearing extends Model {}

Hearing.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    case_id: { type: DataTypes.UUID, allowNull: false },
    hearing_date: { type: DataTypes.DATEONLY, allowNull: false },
    hearing_time: DataTypes.STRING,
    court_room: DataTypes.STRING,
    judge_name: DataTypes.STRING,
    purpose: DataTypes.STRING,
    status: {
      type: DataTypes.ENUM('scheduled', 'completed', 'adjourned', 'cancelled'),
      defaultValue: 'scheduled'
    },
    outcome: DataTypes.TEXT,
    next_hearing_date: DataTypes.DATEONLY,
    created_by: DataTypes.UUID
  },
  { sequelize, modelName: 'Hearing', tableName: 'hearings' }
);

module.exports = Hearing;
