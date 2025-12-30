
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { useAuth } from '@/contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { User, Package, Settings, LogOut, Menu, X, Users, Receipt, Building2, ShoppingCart, RotateCcw, Pill } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import GlowingText from '@/components/ui/GlowingText';
import XPProgressBar from '@/components/ui/XPProgressBar';
import AnimatedButton from '@/components/ui/AnimatedButton';
import ThemeToggle from '@/components/ui/ThemeToggle';

const AppHeader: React.FC = () => {
  const { user, logout, isAdmin, isStaff, hasPermission } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  const getDashboardRoute = () => {
    if (isAdmin()) return "/admin";
    if (isStaff()) return "/billing";
    /* ========================================================================
     * COMMENTED OUT: Customer dashboard route
     * REASON: B2B SaaS pivot - no customer-facing dashboard for now
     * TO REACTIVATE: Uncomment when adding patient portal feature
     * ======================================================================== */
    // return "/dashboard";
    return "/admin"; // Redirect to admin/staff area
  };
  
  const getNavigationRoute = () => {
    if (isAdmin()) return "/admin/orders";
    if (isStaff()) return "/billing";
    /* ========================================================================
     * COMMENTED OUT: Customer orders route
     * REASON: B2B SaaS pivot - customers don't track orders directly
     * TO REACTIVATE: Uncomment for patient order tracking feature
     * ======================================================================== */
    // return "/orders";
    return "/billing"; // Staff default
  };
  
  const getNavigationLabel = () => {
    if (isAdmin()) return "Manage Orders";
    if (isStaff()) return "Billing";
    /* ========================================================================
     * COMMENTED OUT: Customer navigation label
     * ======================================================================== */
    // return "My Orders";
    return "Billing";
  };
  
  const getNavigationIcon = () => {
    if (isAdmin()) return Settings;
    if (isStaff()) return Receipt;
    /* ========================================================================
     * COMMENTED OUT: Customer icon (Package for deliveries)
     * ======================================================================== */
    // return Package;
    return Receipt;
  };

  const getUserBadge = () => {
    if (isAdmin()) return { label: 'Admin', color: 'bg-secondary-main/20 text-secondary-main' };
    if (isStaff()) return { label: 'Staff', color: 'bg-green-500/20 text-green-500' };
    return null;
  };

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
  const userBadge = getUserBadge();

  return (
    <header className="bg-background-paper border-b border-primary-main/20 shadow-md backdrop-blur-sm">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <Link to={getDashboardRoute()} className="flex items-center gap-3">
            <motion.div
              variants={logoVariants}
              whileHover="hover"
              whileTap="tap"
              transition={{ duration: 0.8 }}
              className="w-14 h-14 rounded-xl overflow-hidden shadow-lg bg-white p-1 border border-primary/20"
            >
              <img src="/logo.png" alt="HealTether" className="w-full h-full object-contain" />
            </motion.div>
            <div className="font-bold text-xl">
              <GlowingText animate={false}>
                HealTether {isAdmin() && "(Admin)"}{isStaff() && "(Staff)"}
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
              
              {/* Staff navigation items */}
              {isStaff() && hasPermission('inventory') && (
                <Link to="/inventory">
                  <AnimatedButton variant="ghost" className="text-text-primary hover:text-primary-main">
                    <Pill className="h-5 w-5 mr-2" />
                    <span>Inventory</span>
                  </AnimatedButton>
                </Link>
              )}
              
              {/* Staff Returns Management */}
              {(isStaff() || isAdmin()) && (
                <Link to={isAdmin() ? "/admin/returns-dashboard" : "/staff/returns"}>
                  <AnimatedButton variant="ghost" className="text-text-primary hover:text-primary-main">
                    <RotateCcw className="h-5 w-5 mr-2" />
                    <span>Returns</span>
                  </AnimatedButton>
                </Link>
              )}
              
              {/* Admin-only navigation items */}
              {isAdmin() && (
                <>
                  <Link to="/vendors">
                    <AnimatedButton variant="ghost" className="text-text-primary hover:text-primary-main">
                      <Building2 className="h-5 w-5 mr-2" />
                      <span>Vendors</span>
                    </AnimatedButton>
                  </Link>
                  <Link to="/purchase-orders">
                    <AnimatedButton variant="ghost" className="text-text-primary hover:text-primary-main">
                      <ShoppingCart className="h-5 w-5 mr-2" />
                      <span>Purchase</span>
                    </AnimatedButton>
                  </Link>
                </>
              )}
              
              <div className="flex items-center gap-3 ml-6">
                <ThemeToggle />
                
                <div className="flex flex-col">
                  <span className="text-sm font-medium">
                    {user.name}
                    {userBadge && <span className={`ml-2 text-xs ${userBadge.color} px-2 py-0.5 rounded-full`}>{userBadge.label}</span>}
                  </span>
                  
                  {/* ========================================================================
                   * COMMENTED OUT: Customer XP/Gamification system
                   * REASON: B2B SaaS pivot - gamification was for customer engagement
                   * TO REACTIVATE: Uncomment for patient loyalty program feature
                   * ======================================================================== */}
                  {/* {!isAdmin() && !isStaff() && (
                    <XPProgressBar 
                      currentXP={user.xp} 
                      maxXP={user.level * 100} 
                      level={user.level}
                      className="w-32"
                    />
                  )} */}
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
                  {/* ========================================================================
                   * COMMENTED OUT: Customer level badge
                   * REASON: B2B SaaS pivot - level system was for customer gamification
                   * TO REACTIVATE: Uncomment for patient loyalty program feature
                   * ======================================================================== */}
                  {/* {!isAdmin() && !isStaff() && (
                    <div className="absolute -top-1 -right-1 bg-primary-main text-xs font-medium rounded-full w-5 h-5 flex items-center justify-center">
                      {user.level}
                    </div>
                  )} */}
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
            <div className="hidden md:flex items-center gap-3">
              <ThemeToggle />
              <Link to="/">
                <AnimatedButton variant="outline" className="border-primary-main/50 text-primary-main hover:bg-primary-main/10">
                  Login
                </AnimatedButton>
              </Link>
              <Link to="/">
                <AnimatedButton className="bg-primary-main hover:bg-primary-dark">
                  Sign Up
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
                      {userBadge && <span className={`ml-2 text-xs ${userBadge.color} px-2 py-0.5 rounded-full`}>{userBadge.label}</span>}
                    </span>
                    
                    {/* COMMENTED OUT: Customer XP display in mobile menu
                     * REASON: B2B pivot - gamification disabled
                     */}
                    {/* {!isAdmin() && !isStaff() && (
                      <XPProgressBar 
                        currentXP={user.xp}
                        maxXP={user.level * 100}
                        level={user.level}
                        className="w-32"
                      />
                    )} */}
                  </div>
                </div>
                
                <Link to={getNavigationRoute()} onClick={toggleMenu}>
                  <Button variant="ghost" className="w-full justify-start">
                    <NavigationIcon className="h-5 w-5 mr-2" />
                    <span>{getNavigationLabel()}</span>
                  </Button>
                </Link>
                
                <div className="flex items-center justify-between p-2">
                  <span className="text-sm text-muted-foreground">Theme</span>
                  <ThemeToggle />
                </div>
                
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
