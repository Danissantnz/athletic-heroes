import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, ShieldCheck, UserCheck, AlertCircle, Home } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useNavigate } from 'react-router-dom';

const AdminPanel = () => {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [emails, setEmails] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [isLoadingAdmins, setIsLoadingAdmins] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      fetchAdminUsers();
    }
  }, [isAdmin]);

  const fetchAdminUsers = async () => {
    setIsLoadingAdmins(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, role')
        .eq('role', 'admin');

      if (error) throw error;
      setAdminUsers(data || []);
    } catch (error) {
      console.error('Error fetching admins:', error);
      toast({
        title: "Error fetching admin list",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoadingAdmins(false);
    }
  };

  const handleGrantAccess = async () => {
    if (!emails.trim()) {
      toast({
        title: "No emails entered",
        description: "Please enter at least one email address.",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    setResults([]);

    const emailList = emails
      .split(/[\n,]/)
      .map(e => e.trim())
      .filter(e => e.length > 0);

    try {
      const { data, error } = await supabase.functions.invoke('grant-admin-access', {
        body: { emails: emailList }
      });

      if (error) throw error;

      if (data && data.results) {
        setResults(data.results);
        const successCount = data.results.filter(r => r.success).length;
        if (successCount > 0) {
          toast({
            title: "Success",
            description: `Granted admin access to ${successCount} user(s).`,
          });
          fetchAdminUsers(); 
        }
      }
    } catch (error) {
      console.error('Error granting access:', error);
      toast({
        title: "Function Error",
        description: error.message || "Failed to invoke admin function",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isAdmin) return null; 

  return (
    <div className="container max-w-4xl mx-auto py-8 px-4 space-y-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-ah-magenta/10 rounded-full">
            <ShieldCheck className="h-8 w-8 text-ah-magenta" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Admin Panel</h1>
            <p className="text-muted-foreground text-sm flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
              Verified Admin Session
            </p>
          </div>
        </div>
        <Button variant="outline" onClick={() => navigate('/profile')} className="gap-2">
            <Home className="h-4 w-4" />
            Back to App
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Grant Access Section */}
        <Card>
          <CardHeader>
            <CardTitle>Grant Admin Access</CardTitle>
            <CardDescription>
              Enter email addresses to promote users to Admin role.
              Separate multiple emails with commas or new lines.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea 
              placeholder="user@example.com, another@example.com" 
              value={emails}
              onChange={(e) => setEmails(e.target.value)}
              className="min-h-[150px] font-mono"
            />
            
            <Button 
              onClick={handleGrantAccess} 
              disabled={isProcessing || !emails.trim()}
              className="w-full bg-ah-magenta hover:bg-ah-magenta/90"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                'Grant Admin Privileges'
              )}
            </Button>

            {results.length > 0 && (
              <div className="mt-4 space-y-2 border-t pt-4">
                <h4 className="font-semibold text-sm">Results:</h4>
                <div className="space-y-1 max-h-[200px] overflow-y-auto text-sm">
                  {results.map((res, idx) => (
                    <div key={idx} className={`flex items-center gap-2 ${res.success ? 'text-green-600' : 'text-red-600'}`}>
                      {res.success ? <UserCheck className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                      <span className="font-medium">{res.email}</span>
                      {!res.success && <span className="text-muted-foreground text-xs">- {res.error}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Current Admins List */}
        <Card>
          <CardHeader>
            <CardTitle>Current Admins</CardTitle>
            <CardDescription>
              Users who currently have administrative privileges.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingAdmins ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : adminUsers.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No admin users found.</p>
            ) : (
              <div className="space-y-3">
                {adminUsers.map((admin) => (
                  <div key={admin.id} className="flex items-center justify-between p-3 bg-secondary/20 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-ah-magenta/20 flex items-center justify-center text-ah-magenta font-bold">
                        {admin.full_name?.charAt(0) || 'A'}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{admin.full_name || 'Unknown Name'}</p>
                        <Badge variant="outline" className="text-[10px] h-5 border-ah-magenta/50 text-ah-magenta">
                          Admin
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminPanel;