import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthPage } from '@/components/AuthPage';

const Auth = () => {
  const navigate = useNavigate();

  const handleAuthSuccess = () => {
    navigate('/');
  };

  const handleBack = () => {
    navigate('/');
  };

  return <AuthPage onAuthSuccess={handleAuthSuccess} onBack={handleBack} />;
};

export default Auth;
