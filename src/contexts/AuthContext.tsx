import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from '@/components/ui/sonner';
import { supabase } from '@/integrations/supabase/client';
import { Session, User } from '@supabase/supabase-js';

type UserRole = 'user' | 'admin' | 'staff';

interface StaffPermissions {
  inventory: boolean;
  billing: boolean;
  reports: boolean;
  vendors: boolean;
}

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  level: number;
  xp: number;
  achievements: any[];
  permissions?: StaffPermissions;
}

interface AuthContextValue {
  user: UserProfile | null;
  session: Session | null;
  isLoading: boolean;
  login: (email: string, phone?: string) => Promise<boolean>;
  loginWithPassword: (email: string, password: string, isAdmin?: boolean) => Promise<boolean>;
  loginAsStaff: (email: string, password: string) => Promise<boolean>;
  signup: (name: string, email: string, phone: string) => Promise<boolean>;
  signupWithPassword: (name: string, email: string, phone: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  isAdmin: () => boolean;
  isStaff: () => boolean;
  hasPermission: (permission: keyof StaffPermissions) => boolean;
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
        .maybeSingle();

      if (error) {
        console.error('Error fetching user level:', error);
        return { level: 1, xp: 0, achievements: [] };
      }

      if (!data) {
        return { level: 1, xp: 0, achievements: [] };
      }

      return {
        level: data.level || 1,
        xp: data.xp || 0,
        achievements: data.achievements ? JSON.parse(JSON.stringify(data.achievements)) : []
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
        .maybeSingle();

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
        // Check for admin session in localStorage
        const adminSession = localStorage.getItem('adminSession');
        if (adminSession) {
          const adminData = JSON.parse(adminSession);
          if (mounted) {
            setUser(adminData);
            setIsLoading(false);
          }
          return;
        }

        // Check for staff session in localStorage
        const staffSession = localStorage.getItem('staffSession');
        if (staffSession) {
          const staffData = JSON.parse(staffSession);
          if (mounted) {
            setUser(staffData);
            setIsLoading(false);
          }
          return;
        }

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

  const loginAsStaff = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      if (!validateEmail(email)) {
        toast.error('Please enter a valid email');
        return false;
      }

      // Demo staff login fallback (when database migration not run yet)
      if (email === 'staff@healtether.com' && password === 'staff@123') {
        const demoStaffProfile: UserProfile = {
          id: 'demo-staff-001',
          name: 'Staff User',
          email: 'staff@healtether.com',
          phone: '9876543210',
          role: 'staff',
          level: 1,
          xp: 0,
          achievements: [],
          permissions: {
            inventory: true,
            billing: true,
            reports: false,
            vendors: false
          }
        };
        
        localStorage.setItem('staffSession', JSON.stringify(demoStaffProfile));
        setUser(demoStaffProfile);
        toast.success('Staff login successful');
        return true;
      }

      // Verify staff credentials from database
      const { data, error } = await supabase
        .from('staff_users' as any)
        .select('id, name, email, phone, role, permissions, is_active')
        .eq('email', email)
        .eq('password_hash', password)
        .eq('is_active', true)
        .maybeSingle();

      if (error || !data) {
        toast.error('Invalid staff credentials');
        return false;
      }

      // Create staff session locally
      const staffData = data as any;
      const staffProfile: UserProfile = {
        id: staffData.id,
        name: staffData.name,
        email: staffData.email,
        phone: staffData.phone || '',
        role: 'staff',
        level: 1,
        xp: 0,
        achievements: [],
        permissions: staffData.permissions as StaffPermissions
      };

      // Store in localStorage for persistence
      localStorage.setItem('staffSession', JSON.stringify(staffProfile));
      setUser(staffProfile);
      
      toast.success('Staff login successful');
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
        // Demo admin login fallback (when Supabase not configured or DB migration not run)
        if (email === 'admin@healtether.com' && password === 'admin123') {
          const demoAdminProfile: UserProfile = {
            id: 'demo-admin-001',
            name: 'Admin User',
            email: 'admin@healtether.com',
            phone: '',
            role: 'admin',
            level: 99,
            xp: 9999,
            achievements: []
          };
          
          localStorage.setItem('adminSession', JSON.stringify(demoAdminProfile));
          setUser(demoAdminProfile);
          toast.success('Admin login successful');
          return true;
        }

        // Try database verification if Supabase is configured
        try {
          const { data, error } = await supabase.rpc('verify_admin_password', {
            email_input: email,
            password_input: password
          });

          if (!error && data) {
            // Create admin session locally
            const adminProfile: UserProfile = {
              id: `admin-${Date.now()}`,
              name: 'Admin',
              email: email,
              phone: '',
              role: 'admin',
              level: 99,
              xp: 9999,
              achievements: []
            };

            localStorage.setItem('adminSession', JSON.stringify(adminProfile));
            setUser(adminProfile);
            toast.success('Admin login successful');
            return true;
          }
        } catch (rpcError) {
          console.log('RPC not available, using demo fallback');
        }

        toast.error('Invalid admin credentials');
        return false;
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
          },
          emailRedirectTo: `${window.location.origin}/dashboard`
        }
      });
      
      if (error) {
        toast.error(error.message);
        return false;
      }
      
      toast.success('Account created successfully!');
      return true;
    } catch (error: any) {
      toast.error(error.message || 'Signup failed');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    // Clear admin session if exists
    localStorage.removeItem('adminSession');
    // Clear staff session if exists
    localStorage.removeItem('staffSession');
    
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    toast.success('Logged out successfully');
  };

  const isAdmin = () => {
    return user?.role === 'admin';
  };

  const isStaff = () => {
    return user?.role === 'staff';
  };

  const hasPermission = (permission: keyof StaffPermissions): boolean => {
    if (user?.role === 'admin') return true;
    if (user?.role === 'staff' && user?.permissions) {
      return user.permissions[permission] === true;
    }
    return false;
  };

  const contextValue: AuthContextValue = { 
    user, 
    session, 
    isLoading, 
    login, 
    loginWithPassword,
    loginAsStaff,
    signup, 
    signupWithPassword,
    logout, 
    isAdmin,
    isStaff,
    hasPermission
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};
