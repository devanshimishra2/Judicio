const { DataTypes, Model } = require('sequelize');
const sequelize = require('../config/db');

class Document extends Model {}

Document.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    case_id: { type: DataTypes.UUID, allowNull: false },
    hearing_id: DataTypes.UUID,
    title: { type: DataTypes.STRING, allowNull: false },
    original_name: DataTypes.STRING,
    doc_type: DataTypes.STRING,
    version: { type: DataTypes.INTEGER, defaultValue: 1 },
    file_path: { type: DataTypes.STRING, allowNull: false },
    file_size: DataTypes.INTEGER,
    mime_type: DataTypes.STRING,
    access_level: { type: DataTypes.ENUM('internal', 'client_visible'), defaultValue: 'client_visible' },
    uploaded_by: { type: DataTypes.UUID, allowNull: false }
  },
  { sequelize, modelName: 'Document', tableName: 'documents' }
);

module.exports = Document;
