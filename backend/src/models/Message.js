const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/db');

class Message extends Model {}

Message.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    case_id: { type: DataTypes.UUID, allowNull: false },
    sender_id: { type: DataTypes.UUID, allowNull: false },
    body: { type: DataTypes.TEXT, allowNull: false },
    read_status: { type: DataTypes.BOOLEAN, defaultValue: false }
  },
  { sequelize, modelName: 'Message', tableName: 'messages' }
);

module.exports = Message;
