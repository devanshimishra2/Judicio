const { DataTypes, Model } = require('sequelize');
const bcrypt = require('bcryptjs');
const sequelize = require('../config/db');

class User extends Model {
  validPassword(password) {
    return bcrypt.compare(password, this.password_hash);
  }
}

User.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
    password_hash: { type: DataTypes.STRING, allowNull: false },
    role: {
      type: DataTypes.ENUM('admin', 'partner', 'lawyer', 'paralegal', 'client'),
      defaultValue: 'client'
    },
    phone: DataTypes.STRING,
    firm_id: DataTypes.UUID,
    is_active: { type: DataTypes.BOOLEAN, defaultValue: true }
  },
  {
    sequelize,
    modelName: 'User',
    tableName: 'users',
    hooks: {
      // Pass the plain password in password_hash on create/update; it is hashed here.
      beforeCreate: async (u) => { u.password_hash = await bcrypt.hash(u.password_hash, 10); },
      beforeUpdate: async (u) => {
        if (u.changed('password_hash')) u.password_hash = await bcrypt.hash(u.password_hash, 10);
      }
    }
  }
);

module.exports = User;
