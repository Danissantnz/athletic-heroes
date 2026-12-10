export const handleSessionError = (error, navigate, clearSession) => {
  if (!error) return false;
  
  const msg = (error.message || '').toLowerCase();
  const code = error.code || '';
  
  if (
    msg.includes('refresh_token_not_found') ||
    msg.includes('invalid_grant') ||
    msg.includes('session expired') ||
    msg.includes('jwt') ||
    msg.includes('unauthorized') ||
    msg.includes('not authenticated') ||
    code === 'PGRST301' ||
    code === '401'
  ) {
    if (clearSession) {
      clearSession();
    }
    if (navigate) {
      navigate('/signin?expired=true');
    }
    return true;
  }
  
  return false;
};