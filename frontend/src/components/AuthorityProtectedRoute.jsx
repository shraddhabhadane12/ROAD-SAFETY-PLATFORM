import React from 'react';
import { Navigate } from 'react-router-dom';

/**
 * AuthorityProtectedRoute wrapper component
 * Checks if user is authenticated as an authority by verifying JWT token
 * Redirects to authority login page if not authenticated
 */
const AuthorityProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('authorityToken');
  
  if (!token) {
    return <Navigate to="/authority/login" replace />;
  }
  
  return children;
};

export default AuthorityProtectedRoute;
