import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle } from 'lucide-react';
import GlowingText from '@/components/ui/GlowingText';
import AnimatedButton from '@/components/ui/AnimatedButton';
import ParticlesBackground from '@/components/ui/ParticlesBackground';

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order_id');

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background-default relative">
      <ParticlesBackground variant="default" />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <Card className="border-success-main/30 bg-background-paper/90 backdrop-blur-sm text-center">
          <CardHeader>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, delay: 0.3 }}
              className="mx-auto"
            >
              <CheckCircle className="h-20 w-20 text-success-main mx-auto mb-4" />
            </motion.div>
            <CardTitle className="text-2xl text-text-primary">
              <GlowingText glowColor="rgba(0, 255, 127, 0.8)">Payment Successful!</GlowingText>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-text-secondary">
              Thank you for your payment. Your order has been confirmed and is being processed.
            </p>
            
            {orderId && (
              <p className="text-sm text-text-disabled">
                Order ID: {orderId}
              </p>
            )}
            
            <div className="flex flex-col gap-3 pt-4">
              <Link to="/orders">
                <AnimatedButton className="w-full bg-primary hover:bg-primary/90">
                  View My Orders
                </AnimatedButton>
              </Link>
              <Link to="/dashboard">
                <AnimatedButton variant="outline" className="w-full border-primary/30 text-primary">
                  Back to Dashboard
                </AnimatedButton>
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default PaymentSuccess;