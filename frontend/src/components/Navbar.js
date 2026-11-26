import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  return (
    <nav className="navbar">
      <Link to="/dashboard" className="brand">⚖️ LegalTech</Link>
      <div className="nav-links">
        <NavLink to="/dashboard">Dashboard</NavLink>
        <NavLink to="/cases">Cases</NavLink>
        <NavLink to="/hearings">Hearings</NavLink>
      </div>
      <div className="nav-user">
        <span>{user.name}</span>
        <span className="role-pill">{user.role}</span>
        <button className="btn btn-danger btn-sm" onClick={() => { logout(); navigate('/login'); }}>Logout</button>
      </div>
    </nav>
  );
}
