import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://yfcxxmclpyvakgrfposx.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmY3h4bWNscHl2YWtncmZwb3N4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDIzNzIzOTYsImV4cCI6MjA1Nzk0ODM5Nn0.ALcaue2Uwp2qZh0v7jQhEOsGQqZxstbpGulXStLF-eQ';

const customSupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

export default customSupabaseClient;

export { 
    customSupabaseClient,
    customSupabaseClient as supabase,
};
