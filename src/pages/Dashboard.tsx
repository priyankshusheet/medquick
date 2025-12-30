import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from '@/contexts/AuthContext';
import { useOrders } from '@/contexts/OrderContext';
import { Link } from 'react-router-dom';
import { FileText, Package, MapPin, Award, Gift, Star, Bell, RotateCcw } from 'lucide-react';
import { motion } from 'framer-motion';
import GlowingText from '@/components/ui/GlowingText';
import AnimatedButton from '@/components/ui/AnimatedButton';
import ParticlesBackground from '@/components/ui/ParticlesBackground';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/components/ui/sonner';

const Dashboard = () => {
  const { user, isAdmin } = useAuth();
  const { orders } = useOrders();
  const [isCollectingReward, setIsCollectingReward] = useState(false);
  const [rewardClaimedToday, setRewardClaimedToday] = useState(() => {
    // Check localStorage for last claim date
    const lastClaim = localStorage.getItem(`dailyReward_${user?.id}`);
    if (lastClaim) {
      const lastClaimDate = new Date(lastClaim).toDateString();
      const today = new Date().toDateString();
      return lastClaimDate === today;
    }
    return false;
  });

  // Group orders by status
  const pendingOrders = orders.filter(order => order.status === 'pending');
  const approvedOrders = orders.filter(order => order.status === 'approved');
  const deliveredOrders = orders.filter(order => order.status === 'delivered');
  
  // Calculate whether user has unclaimed rewards
  const hasUnclaimedRewards = user && user.xp >= user.level * 100;
  
  // Function to collect daily reward
  const collectDailyReward = async () => {
    if (!user) return;
    
    // Check if already claimed today
    const lastClaim = localStorage.getItem(`dailyReward_${user.id}`);
    if (lastClaim) {
      const lastClaimDate = new Date(lastClaim).toDateString();
      const today = new Date().toDateString();
      if (lastClaimDate === today) {
        toast.error('You have already claimed your daily reward today!');
        setRewardClaimedToday(true);
        return;
      }
    }
    
    setIsCollectingReward(true);
    try {
      // Calculate new XP (add a random amount between 10-25)
      const rewardXP = Math.floor(Math.random() * 16) + 10;
      const newXP = user.xp + rewardXP;
      
      // Check if user levels up
      let newLevel = user.level;
      const xpForNextLevel = user.level * 100;
      
      if (newXP >= xpForNextLevel) {
        newLevel = user.level + 1;
        toast.success(`🎉 Level Up! You're now level ${newLevel}!`);
      }
      
      // Update user_levels table
      const { error } = await supabase
        .from('user_levels' as any)
        .update({
          xp: newXP,
          level: newLevel,
          updated_at: new Date().toISOString()
        } as any)
        .eq('user_id', user.id);
        
      if (error) throw error;
      
      // Mark as claimed in localStorage
      localStorage.setItem(`dailyReward_${user.id}`, new Date().toISOString());
      setRewardClaimedToday(true);
      
      // Show success message
      toast.success(`+${rewardXP} XP added to your account!`);
      
      // Update local state (fetch fresh data from context)
      setTimeout(() => {
        window.location.reload(); // Simple refresh to get updated user data
      }, 1500);
      
    } catch (error) {
      console.error('Error collecting reward:', error);
      toast.error('Failed to collect reward. Please try again.');
    } finally {
      setIsCollectingReward(false);
    }
  };

  // Card animations
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        delayChildren: 0.3,
        staggerChildren: 0.2
      }
    }
  };

  const cardVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: "spring" as const,
        stiffness: 100
      }
    }
  };

  return (
    <div className="relative min-h-screen bg-background-default py-6">
      <ParticlesBackground variant="default" />
      
      <motion.div 
        className="container mx-auto px-4 space-y-6 relative z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Welcome Card */}
        <motion.div variants={cardVariants}>
          <Card className="border-primary-main/20 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-r from-primary-dark to-secondary-dark opacity-90" />
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0iZ3JpZCIgd2lkdGg9IjIwIiBoZWlnaHQ9IjIwIiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNIDIwIDAgTCAwIDAgMCAyMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utb3BhY2l0eT0iMC4xIiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] mix-blend-overlay opacity-50" />
            
            <CardContent className="pt-6 relative z-10">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-white mb-2">
                    Welcome back, <GlowingText>{user?.name}!</GlowingText>
                  </h1>
                  <p className="text-text-secondary">Get your medicines delivered to your doorstep</p>
                </div>
                
                {!isAdmin() && (
                  <motion.div 
                    className="bg-background-paper/20 backdrop-blur-sm p-4 rounded-lg border border-white/20"
                    whileHover={{ scale: 1.03 }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col">
                        <span className="text-text-secondary text-sm">Daily Reward</span>
                        <span className="text-white text-lg font-bold">{rewardClaimedToday ? 'Claimed!' : '+10-25 XP'}</span>
                      </div>
                      <AnimatedButton 
                        size="sm" 
                        className={rewardClaimedToday ? "bg-green-500/50 text-white cursor-not-allowed" : "bg-white/20 hover:bg-white/30 text-white"}
                        disabled={isCollectingReward || rewardClaimedToday}
                        onClick={collectDailyReward}
                      >
                        <Gift className="h-4 w-4 mr-1" />
                        {rewardClaimedToday ? '✓ Done' : 'Collect'}
                      </AnimatedButton>
                    </div>
                  </motion.div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Quick Actions */}
        <motion.div variants={cardVariants}>
          <h2 className="text-xl font-semibold mb-3 text-text-primary">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <motion.div
              whileHover={{ scale: 1.03 }}
              transition={{ type: "spring", stiffness: 400, damping: 10 }}
            >
              <Card className="border-primary-main/20 bg-background-paper/80 backdrop-blur-sm h-full">
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <div className="bg-primary-main/10 p-2 rounded">
                      <FileText className="h-6 w-6 text-primary-main" />
                    </div>
                    <div>
                      <CardTitle className="flex items-center gap-2 text-text-primary">
                        New Order
                      </CardTitle>
                      <CardDescription className="text-text-secondary">Upload prescription & order</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardFooter>
                  <Link to="/place-order" className="w-full">
                    <AnimatedButton className="w-full bg-primary-main hover:bg-primary-dark">
                      Place Order
                    </AnimatedButton>
                  </Link>
                </CardFooter>
              </Card>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.03 }}
              transition={{ type: "spring", stiffness: 400, damping: 10 }}
            >
              <Card className="border-primary-main/20 bg-background-paper/80 backdrop-blur-sm h-full">
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <div className="bg-secondary-main/10 p-2 rounded">
                      <Package className="h-6 w-6 text-secondary-main" />
                    </div>
                    <div>
                      <CardTitle className="flex items-center gap-2 text-text-primary">
                        My Orders
                      </CardTitle>
                      <CardDescription className="text-text-secondary">Track your medicine orders</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardFooter>
                  <Link to="/orders" className="w-full">
                    <AnimatedButton variant="outline" className="w-full border-secondary-main/30 text-secondary-main hover:bg-secondary-main/10">
                      View Orders
                    </AnimatedButton>
                  </Link>
                </CardFooter>
              </Card>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.03 }}
              transition={{ type: "spring", stiffness: 400, damping: 10 }}
            >
              <Card className="border-primary-main/20 bg-background-paper/80 backdrop-blur-sm h-full">
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <div className="bg-info-main/10 p-2 rounded">
                      <MapPin className="h-6 w-6 text-info-main" />
                    </div>
                    <div>
                      <CardTitle className="flex items-center gap-2 text-text-primary">
                        Deliver To
                      </CardTitle>
                      <CardDescription className="text-text-secondary">Manage your addresses</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardFooter>
                  <Link to="/addresses" className="w-full">
                    <AnimatedButton variant="outline" className="w-full border-info-main/30 text-info-main hover:bg-info-main/10">
                      Manage Addresses
                    </AnimatedButton>
                  </Link>
                </CardFooter>
              </Card>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.03 }}
              transition={{ type: "spring", stiffness: 400, damping: 10 }}
            >
              <Card className="border-primary-main/20 bg-background-paper/80 backdrop-blur-sm h-full">
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <div className="bg-purple-500/10 p-2 rounded">
                      <RotateCcw className="h-6 w-6 text-purple-500" />
                    </div>
                    <div>
                      <CardTitle className="flex items-center gap-2 text-text-primary">
                        Returns
                      </CardTitle>
                      <CardDescription className="text-text-secondary">Track return requests</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardFooter>
                  <Link to="/my-returns" className="w-full">
                    <AnimatedButton variant="outline" className="w-full border-purple-500/30 text-purple-500 hover:bg-purple-500/10">
                      My Returns
                    </AnimatedButton>
                  </Link>
                </CardFooter>
              </Card>
            </motion.div>
          </div>
        </motion.div>

        {/* Order Status Summary */}
        <motion.div variants={cardVariants}>
          <Card className="border-primary-main/20 bg-background-paper/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-text-primary">Order Status</CardTitle>
              <CardDescription className="text-text-secondary">Summary of your recent orders</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4 text-center">
                <motion.div 
                  className="p-4 bg-warning-main/10 rounded-lg"
                  whileHover={{ scale: 1.05 }}
                  transition={{ type: "spring", stiffness: 400, damping: 10 }}
                >
                  <p className="text-2xl font-bold text-warning-main">{pendingOrders.length}</p>
                  <p className="text-sm text-text-secondary">Pending</p>
                </motion.div>
                
                <motion.div 
                  className="p-4 bg-success-main/10 rounded-lg"
                  whileHover={{ scale: 1.05 }}
                  transition={{ type: "spring", stiffness: 400, damping: 10 }}
                >
                  <p className="text-2xl font-bold text-success-main">{approvedOrders.length}</p>
                  <p className="text-sm text-text-secondary">Approved</p>
                </motion.div>
                
                <motion.div 
                  className="p-4 bg-primary-main/10 rounded-lg"
                  whileHover={{ scale: 1.05 }}
                  transition={{ type: "spring", stiffness: 400, damping: 10 }}
                >
                  <p className="text-2xl font-bold text-primary-main">{deliveredOrders.length}</p>
                  <p className="text-sm text-text-secondary">Delivered</p>
                </motion.div>
              </div>
              
              {orders.length === 0 ? (
                <div className="text-center py-6 text-text-secondary">
                  No orders yet. Place your first order!
                </div>
              ) : (
                <div className="mt-4 text-center">
                  <Link to="/orders">
                    <Button variant="link" className="text-primary-main">See all orders</Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
        
        {/* Achievements & Rewards */}
        {!isAdmin() && (
          <motion.div variants={cardVariants}>
            <Card className="border-primary-main/20 bg-background-paper/80 backdrop-blur-sm">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-text-primary flex items-center gap-2">
                    <Award className="h-5 w-5 text-secondary-main" />
                    Achievements
                  </CardTitle>
                  <div className="bg-background-accent px-3 py-1 rounded-full text-sm">
                    {user?.xp} / {user?.level ? user.level * 100 : 100} XP
                  </div>
                </div>
                <CardDescription className="text-text-secondary">
                  Complete actions to earn XP and level up
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-background-accent p-3 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="bg-secondary-main/20 p-2 rounded-full">
                        <Star className="h-4 w-4 text-secondary-main" />
                      </div>
                      <div>
                        <p className="font-medium text-text-primary">Place first order</p>
                        <p className="text-xs text-text-secondary">+50 XP</p>
                      </div>
                    </div>
                    <div className="text-sm">
                      {orders.length > 0 ? (
                        <span className="text-success-main">Completed</span>
                      ) : (
                        <span className="text-text-disabled">Incomplete</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between bg-background-accent p-3 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="bg-primary-main/20 p-2 rounded-full">
                        <Bell className="h-4 w-4 text-primary-main" />
                      </div>
                      <div>
                        <p className="font-medium text-text-primary">Complete profile</p>
                        <p className="text-xs text-text-secondary">+30 XP</p>
                      </div>
                    </div>
                    <div className="text-sm">
                      <span className="text-text-disabled">Incomplete</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between bg-background-accent p-3 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="bg-warning-main/20 p-2 rounded-full">
                        <Gift className="h-4 w-4 text-warning-main" />
                      </div>
                      <div>
                        <p className="font-medium text-text-primary">Daily login reward</p>
                        <p className="text-xs text-text-secondary">{rewardClaimedToday ? 'Come back tomorrow!' : '+10-25 XP'}</p>
                      </div>
                    </div>
                    {rewardClaimedToday ? (
                      <span className="text-sm text-success-main font-medium">✓ Claimed</span>
                    ) : (
                      <AnimatedButton 
                        size="sm" 
                        disabled={isCollectingReward}
                        onClick={collectDailyReward}
                        className="bg-warning-main hover:bg-warning-dark"
                      >
                        Collect
                      </AnimatedButton>
                    )}
                  </div>
                  
                  {hasUnclaimedRewards && (
                    <motion.div 
                      className="bg-secondary-main/20 p-4 rounded-lg border border-secondary-main/30 mt-4 text-center"
                      initial={{ scale: 0.95 }}
                      animate={{ scale: 1 }}
                      transition={{
                        repeat: Infinity,
                        repeatType: "reverse",
                        duration: 1
                      }}
                    >
                      <p className="font-medium text-secondary-main mb-2">
                        🎉 You've leveled up! Claim your reward!
                      </p>
                      <AnimatedButton 
                        className="bg-secondary-main hover:bg-secondary-dark"
                        glowColor="rgba(255, 0, 255, 0.6)"
                      >
                        <Gift className="h-4 w-4 mr-2" />
                        Claim Level {user?.level} Reward
                      </AnimatedButton>
                    </motion.div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default Dashboard;
