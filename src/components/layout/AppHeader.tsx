
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { useAuth } from '@/contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { User, Package, Settings, LogOut, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import GlowingText from '@/components/ui/GlowingText';
import XPProgressBar from '@/components/ui/XPProgressBar';
import AnimatedButton from '@/components/ui/AnimatedButton';

const AppHeader: React.FC = () => {
  const { user, logout, isAdmin } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  const getDashboardRoute = () => isAdmin() ? "/admin/orders" : "/dashboard";
  const getNavigationRoute = () => isAdmin() ? "/admin/orders" : "/orders";
  const getNavigationLabel = () => isAdmin() ? "Manage Orders" : "My Orders";
  const getNavigationIcon = () => isAdmin() ? Settings : Package;

  const logoVariants = {
    hover: { rotate: 360 },
    tap: { scale: 0.9 }
  };

  const avatarVariants = {
    hover: { scale: 1.1, rotate: 10 },
    tap: { scale: 0.9 }
  };

  const mobileMenuVariants = {
    initial: { height: 0, opacity: 0 },
    animate: { height: 'auto', opacity: 1 },
    exit: { height: 0, opacity: 0 }
  };

  const NavigationIcon = getNavigationIcon();

  return (
    <header className="bg-background-paper border-b border-primary-main/20 shadow-md backdrop-blur-sm">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <Link to={getDashboardRoute()} className="flex items-center gap-2">
            <motion.div
              variants={logoVariants}
              whileHover="hover"
              whileTap="tap"
              transition={{ duration: 0.8 }}
              className="w-8 h-8 rounded-full bg-gradient-to-r from-primary-main to-secondary-main flex items-center justify-center text-background-paper font-bold"
            >
              M
            </motion.div>
            <div className="font-bold text-xl">
              <GlowingText animate={false}>
                MedQuick {isAdmin() && "(Admin)"}
              </GlowingText>
            </div>
          </Link>
          
          <div className="md:hidden">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={toggleMenu}
              className="text-text-primary hover:text-primary-main"
            >
              {isMenuOpen ? <X /> : <Menu />}
            </Button>
          </div>
          
          {user && (
            <div className="hidden md:flex items-center gap-4">
              <Link to={getNavigationRoute()}>
                <AnimatedButton variant="ghost" className="text-text-primary hover:text-primary-main">
                  <NavigationIcon className="h-5 w-5 mr-2" />
                  <span>{getNavigationLabel()}</span>
                </AnimatedButton>
              </Link>
              
              <div className="flex items-center gap-3 ml-6">
                <div className="flex flex-col">
                  <span className="text-sm font-medium">
                    {user.name}
                    {isAdmin() && <span className="ml-2 text-xs bg-secondary-main/20 text-secondary-main px-2 py-0.5 rounded-full">Admin</span>}
                  </span>
                  
                  {!isAdmin() && (
                    <XPProgressBar 
                      currentXP={user.xp} 
                      maxXP={user.level * 100} 
                      level={user.level}
                      className="w-32"
                    />
                  )}
                </div>
                
                <motion.div 
                  variants={avatarVariants}
                  whileHover="hover"
                  whileTap="tap"
                  className="relative"
                >
                  <div className="rounded-full w-10 h-10 bg-gradient-to-br from-primary-main to-secondary-main p-0.5">
                    <div className="rounded-full w-full h-full bg-background-default flex items-center justify-center">
                      <User className="h-5 w-5 text-text-primary" />
                    </div>
                  </div>
                  {!isAdmin() && (
                    <div className="absolute -top-1 -right-1 bg-primary-main text-xs font-medium rounded-full w-5 h-5 flex items-center justify-center">
                      {user.level}
                    </div>
                  )}
                </motion.div>
                
                <AnimatedButton 
                  size="sm" 
                  variant="outline"
                  onClick={handleLogout}
                  glowColor="rgba(255, 61, 113, 0.6)"
                  className="border-error-main/50 text-error-main hover:bg-error-main/10"
                >
                  <LogOut className="h-4 w-4 mr-1" />
                  Logout
                </AnimatedButton>
              </div>
            </div>
          )}
          
          {!user && (
            <div className="hidden md:block">
              <Link to="/">
                <AnimatedButton className="bg-primary-main hover:bg-primary-dark">
                  Login
                </AnimatedButton>
              </Link>
            </div>
          )}
        </div>
        
        <AnimatePresence>
          {isMenuOpen && user && (
            <motion.div
              variants={mobileMenuVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.3 }}
              className="md:hidden overflow-hidden mt-4"
            >
              <div className="flex flex-col gap-2 pb-4">
                <div className="flex items-center gap-3 p-2 bg-background-accent rounded-md mb-2">
                  <div className="rounded-full w-10 h-10 bg-gradient-to-br from-primary-main to-secondary-main p-0.5">
                    <div className="rounded-full w-full h-full bg-background-default flex items-center justify-center">
                      <User className="h-5 w-5 text-text-primary" />
                    </div>
                  </div>
                  
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">
                      {user.name}
                      {isAdmin() && <span className="ml-2 text-xs bg-secondary-main/20 text-secondary-main px-2 py-0.5 rounded-full">Admin</span>}
                    </span>
                    
                    {!isAdmin() && (
                      <XPProgressBar 
                        currentXP={user.xp}
                        maxXP={user.level * 100}
                        level={user.level}
                        className="w-32"
                      />
                    )}
                  </div>
                </div>
                
                <Link to={getNavigationRoute()} onClick={toggleMenu}>
                  <Button variant="ghost" className="w-full justify-start">
                    <NavigationIcon className="h-5 w-5 mr-2" />
                    <span>{getNavigationLabel()}</span>
                  </Button>
                </Link>
                
                <Button 
                  variant="outline" 
                  onClick={handleLogout}
                  className="border-error-main/50 text-error-main hover:bg-error-main/10"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};

export default AppHeader;
