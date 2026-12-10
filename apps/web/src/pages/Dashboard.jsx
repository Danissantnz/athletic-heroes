import React from 'react';
import { Navigate } from 'react-router-dom';

const Dashboard = () => {
  return <Navigate to="/profile" replace />;
};

export default Dashboard;