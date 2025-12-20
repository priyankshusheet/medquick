
import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from '@/components/ui/sonner';
import { supabase } from '@/integrations/supabase/client';
import { Session, User } from '@supabase/supabase-js';

type UserRole = 'user' | 'admin';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  level: number;
  xp: number;
  achievements: any[];
}

interface AuthContextValue {
  user: UserProfile | null;
  session: Session | null;
  isLoading: boolean;
  login: (email: string, phone?: string) => Promise<boolean>;
  loginWithPassword: (email: string, password: string, isAdmin?: boolean) => Promise<boolean>;
  signup: (name: string, email: string, phone: string) => Promise<boolean>;
  signupWithPassword: (name: string, email: string, phone: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  isAdmin: () => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUserLevelData = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_levels')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching user level:', error);
        return { level: 1, xp: 0, achievements: [] };
      }

      return {
        level: data?.level || 1,
        xp: data?.xp || 0,
        achievements: data?.achievements ? JSON.parse(JSON.stringify(data.achievements)) : []
      };
    } catch (error) {
      console.error('Error in fetchUserLevelData:', error);
      return { level: 1, xp: 0, achievements: [] };
    }
  };

  const checkAdminStatus = async (email: string) => {
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('email')
        .eq('email', email)
        .single();

      return !error && data;
    } catch (error) {
      return false;
    }
  };

  const createUserProfile = async (authUser: User) => {
    const isAdminUser = await checkAdminStatus(authUser.email || '');
    const levelData = await fetchUserLevelData(authUser.id);
    
    return {
      id: authUser.id,
      name: authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'User',
      email: authUser.email || '',
      phone: authUser.user_metadata?.phone || '',
      role: isAdminUser ? 'admin' as UserRole : 'user' as UserRole,
      level: levelData.level,
      xp: levelData.xp,
      achievements: levelData.achievements
    };
  };

  // Authentication state management
  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          async (event, currentSession) => {
            console.log('Auth state changed:', event, currentSession?.user?.email);
            
            if (!mounted) return;

            setSession(currentSession);
            
            if (currentSession?.user) {
              setTimeout(async () => {
                if (!mounted) return;
                
                try {
                  const userProfile = await createUserProfile(currentSession.user);
                  if (mounted) {
                    setUser(userProfile);
                  }
                } catch (error) {
                  console.error('Error setting up user:', error);
                  if (mounted) {
                    setUser(null);
                  }
                }
              }, 0);
            } else {
              setUser(null);
            }
            
            if (mounted) {
              setIsLoading(false);
            }
          }
        );
        
        const { data: { session: existingSession } } = await supabase.auth.getSession();
        
        if (existingSession?.user && mounted) {
          const userProfile = await createUserProfile(existingSession.user);
          
          if (mounted) {
            setSession(existingSession);
            setUser(userProfile);
          }
        }
        
        if (mounted) {
          setIsLoading(false);
        }
        
        return () => {
          subscription.unsubscribe();
        };
      } catch (error) {
        console.error('Auth setup error:', error);
        if (mounted) {
          setIsLoading(false);
        }
      }
    };
    
    initializeAuth();

    return () => {
      mounted = false;
    };
  }, []);

  const validateEmail = (email: string): boolean => {
    return email.includes('@') && email.length > 0;
  };

  const validatePassword = (password: string): boolean => {
    return password.length >= 6;
  };

  const login = async (email: string, phone?: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      if (!validateEmail(email)) {
        toast.error('Please enter a valid email');
        return false;
      }
      
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`
        }
      });
      
      if (error) {
        toast.error(error.message);
        return false;
      }
      
      toast.success('Check your email for the login link');
      return true;
    } catch (error: any) {
      toast.error(error.message || 'Login failed');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithPassword = async (email: string, password: string, isAdmin: boolean = false): Promise<boolean> => {
    setIsLoading(true);
    try {
      if (!validateEmail(email)) {
        toast.error('Please enter a valid email');
        return false;
      }
      
      if (!validatePassword(password)) {
        toast.error('Please enter a valid password (min 6 characters)');
        return false;
      }
      
      if (isAdmin) {
        const { data, error } = await supabase.rpc('verify_admin_password', {
          email_input: email,
          password_input: password
        });

        if (error || !data) {
          toast.error('Invalid admin credentials');
          return false;
        }

        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (authError) {
          toast.error('Admin account not found in authentication system. Please contact system administrator.');
          return false;
        }

        toast.success('Admin login successful');
        return true;
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        
        if (error) {
          toast.error(error.message);
          return false;
        }
        
        toast.success('Login successful');
        return true;
      }
    } catch (error: any) {
      toast.error(error.message || 'Login failed');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (name: string, email: string, phone: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      if (!name || name.length < 2) {
        toast.error('Please enter a valid name');
        return false;
      }
      
      if (!validateEmail(email)) {
        toast.error('Please enter a valid email');
        return false;
      }
      
      if (phone && phone.length < 10) {
        toast.error('Please enter a valid phone number');
        return false;
      }
      
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          data: {
            name,
            phone
          },
          emailRedirectTo: `${window.location.origin}/dashboard`
        }
      });
      
      if (error) {
        toast.error(error.message);
        return false;
      }
      
      toast.success('Check your email to confirm your account');
      return true;
    } catch (error: any) {
      toast.error(error.message || 'Signup failed');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const signupWithPassword = async (name: string, email: string, phone: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      if (!name || name.length < 2) {
        toast.error('Please enter a valid name');
        return false;
      }
      
      if (!validateEmail(email)) {
        toast.error('Please enter a valid email');
        return false;
      }
      
      if (phone && phone.length < 10) {
        toast.error('Please enter a valid phone number');
        return false;
      }
      
      if (!validatePassword(password)) {
        toast.error('Password must be at least 6 characters');
        return false;
      }
      
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            phone
          }
        }
      });
      
      if (error) {
        toast.error(error.message);
        return false;
      }
      
      toast.success('Account created successfully! Please check your email for confirmation.');
      return true;
    } catch (error: any) {
      toast.error(error.message || 'Signup failed');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    toast.success('Logged out successfully');
  };

  const isAdmin = () => {
    return user?.role === 'admin';
  };

  const contextValue: AuthContextValue = { 
    user, 
    session, 
    isLoading, 
    login, 
    loginWithPassword,
    signup, 
    signupWithPassword,
    logout, 
    isAdmin 
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};
