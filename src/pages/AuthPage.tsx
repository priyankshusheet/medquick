import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import GlowingText from '@/components/ui/GlowingText';
import ParticlesBackground from '@/components/ui/ParticlesBackground';
import AnimatedButton from '@/components/ui/AnimatedButton';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { Mail, Lock, Shield, Users } from 'lucide-react';

/* ============================================================================
 * AUTH PAGE - Admin & Staff Login Only
 * ============================================================================
 * 
 * SIGNUP DISABLED: B2B SaaS model - accounts are created by SuperAdmin only
 * 
 * Login Options:
 * 1. Admin Login - For pharmacy/hospital administrators
 * 2. Staff Login - For staff with specific permissions (billing, inventory)
 * ============================================================================
 */

const AuthPage = () => {
  const { user, loginWithPassword, loginAsStaff, isLoading, isAdmin, isStaff } = useAuth();
  const navigate = useNavigate();
  
  // Admin login state
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  
  // Staff login state
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');

  useEffect(() => {
    if (user) {
      if (isAdmin()) {
        navigate('/admin');
      } else if (isStaff()) {
        navigate('/billing');
      }
    }
  }, [user, navigate, isAdmin, isStaff]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await loginWithPassword(adminEmail, adminPassword, true);
    if (success) {
      navigate('/admin');
    }
  };

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await loginAsStaff(staffEmail, staffPassword);
    if (success) {
      navigate('/billing');
    }
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: 'easeOut' as const }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background relative">
      <ParticlesBackground variant="default" />
      
      {/* Theme Toggle in corner */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>
      
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
            className="w-56 h-56 mx-auto mb-6 rounded-3xl overflow-hidden shadow-2xl bg-white p-5 border-2 border-primary/30"
          >
            <img 
              src="/logo.png" 
              alt="HealTether" 
              className="w-full h-full object-contain" 
            />
          </motion.div>
          <h1 className="text-3xl font-bold text-foreground">
            <GlowingText>HealTether</GlowingText>
          </h1>
          <p className="text-muted-foreground mt-2">Pharmacy & Hospital Management</p>
        </div>

        <Card className="border-primary/30 bg-card/90 backdrop-blur-sm glow-border">
          <Tabs defaultValue="admin" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="admin" className="flex items-center gap-1 text-xs sm:text-sm">
                <Shield className="h-3 w-3 sm:h-4 sm:w-4" />
                Admin
              </TabsTrigger>
              <TabsTrigger value="staff" className="flex items-center gap-1 text-xs sm:text-sm">
                <Users className="h-3 w-3 sm:h-4 sm:w-4" />
                Staff
              </TabsTrigger>
            </TabsList>

            {/* Admin Login Tab */}
            <TabsContent value="admin">
              <CardHeader>
                <CardTitle className="text-text-primary flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  Admin Portal
                </CardTitle>
                <CardDescription className="text-text-secondary">
                  Access the pharmacy admin dashboard
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAdminLogin} className="space-y-4">
                  <div className="space-y-2">
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-text-secondary" />
                      <Input
                        type="email"
                        placeholder="Admin email"
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        className="pl-10 bg-background-accent border-border text-text-primary placeholder:text-text-disabled"
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-text-secondary" />
                      <Input
                        type="password"
                        placeholder="Admin password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        className="pl-10 bg-background-accent border-border text-text-primary placeholder:text-text-disabled"
                        required
                      />
                    </div>
                  </div>
                  
                  <AnimatedButton 
                    type="submit" 
                    className="w-full bg-primary hover:bg-primary/90"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Authenticating...' : 'Admin Login'}
                  </AnimatedButton>

                  <p className="text-xs text-text-disabled text-center mt-4">
                    Admin access is restricted to authorized personnel only
                  </p>
                  
                  {/* Demo credentials hint */}
                  <div className="mt-4 p-3 bg-primary/10 rounded-lg border border-primary/20">
                    <p className="text-xs text-primary text-center">
                      <strong>Demo:</strong> admin@healtether.com / admin123
                    </p>
                  </div>
                </form>
              </CardContent>
            </TabsContent>

            {/* Staff Login Tab */}
            <TabsContent value="staff">
              <CardHeader>
                <CardTitle className="text-text-primary flex items-center gap-2">
                  <Users className="h-5 w-5 text-green-500" />
                  Staff Portal
                </CardTitle>
                <CardDescription className="text-text-secondary">
                  Login for billing and inventory staff
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleStaffLogin} className="space-y-4">
                  <div className="space-y-2">
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-text-secondary" />
                      <Input
                        type="email"
                        placeholder="Staff email"
                        value={staffEmail}
                        onChange={(e) => setStaffEmail(e.target.value)}
                        className="pl-10 bg-background-accent border-border text-text-primary placeholder:text-text-disabled"
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-text-secondary" />
                      <Input
                        type="password"
                        placeholder="Staff password"
                        value={staffPassword}
                        onChange={(e) => setStaffPassword(e.target.value)}
                        className="pl-10 bg-background-accent border-border text-text-primary placeholder:text-text-disabled"
                        required
                      />
                    </div>
                  </div>
                  
                  <AnimatedButton 
                    type="submit" 
                    className="w-full bg-green-600 hover:bg-green-700"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Authenticating...' : 'Staff Login'}
                  </AnimatedButton>

                  <p className="text-xs text-text-disabled text-center mt-4">
                    Contact admin if you don't have staff credentials
                  </p>
                  
                  {/* Demo credentials hint */}
                  <div className="mt-4 p-3 bg-green-500/10 rounded-lg border border-green-500/20">
                    <p className="text-xs text-green-400 text-center">
                      <strong>Demo:</strong> staff@healtether.com / staff@123
                    </p>
                  </div>
                </form>
              </CardContent>
            </TabsContent>
          </Tabs>
        </Card>
        
        {/* Version info */}
        <p className="text-center text-xs text-muted-foreground mt-4">
          HealTether v2.0 - B2B Pharmacy Management
        </p>
      </motion.div>
    </div>
  );
};

export default AuthPage;