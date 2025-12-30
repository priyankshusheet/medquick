
import React, { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import AppHeader from './AppHeader';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import DNALoader from '../ui/DNALoader';

const AppLayout: React.FC = () => {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  useEffect(() => {
    if (!isLoading && !user) {
      navigate('/', { replace: true });
    }
  }, [user, isLoading, navigate]);
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background-default">
        <DNALoader size="lg" />
        <motion.p 
          className="mt-6 text-text-secondary"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          Loading genetic sequence...
        </motion.p>
      </div>
    );
  }

  const pageTransitionVariants = {
    initial: { opacity: 0, y: 20 },
    in: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background-default">
      <AppHeader />
      <motion.main 
        className="flex-1"
        key={location.pathname}
        initial="initial"
        animate="in"
        exit="exit"
        variants={pageTransitionVariants}
        transition={{ type: 'tween', ease: 'easeInOut', duration: 0.3 }}
      >
        <Outlet />
      </motion.main>
      <footer className="bg-background-paper bg-opacity-30 backdrop-blur-sm border-t border-primary-main/20 py-4">
        <div className="container mx-auto px-4 text-center text-sm text-text-secondary">
          &copy; {new Date().getFullYear()} HealTether. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default AppLayout;
