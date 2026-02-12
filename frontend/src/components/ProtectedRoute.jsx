import React from 'react';
import { Navigate } from 'react-router-dom';

/**
 * ProtectedRoute wrapper component
 * Checks if user is authenticated by verifying JWT token in localStorage
 * Redirects to login page if not authenticated
 */
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

export default ProtectedRoute;
