import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import {
  Crown,
  Users,
  CheckCircle2,
  RefreshCw,
  Receipt,
  Loader2,
  UserPlus,
  UserMinus,
  ExternalLink,
  Copy,
  AlertTriangle,
  Building2,
  Download,
  Pencil,
  Archive,
  FileText,
  ShieldCheck,
} from 'lucide-react';

const OwnerHub = () => {
  const { isOwner } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [clubs, setClubs] = useState([]);
  const [coaches, setCoaches] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [agreements, setAgreements] = useState([]);
  const [downloadingMouPath, setDownloadingMouPath] = useState(null);
  const [coachToRevoke, setCoachToRevoke] = useState(null);
  const [invoiceToVoid, setInvoiceToVoid] = useState(null);
  const [voidingInvoice, setVoidingInvoice] = useState(false);

  // Edit / Archive Club modal state
  const [editTarget, setEditTarget] = useState(null);
  const [editName, setEditName] = useState('');
  const [editTermName, setEditTermName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editSeats, setEditSeats] = useState('20');
  const [editPrice, setEditPrice] = useState('5');
  const [editCurrency, setEditCurrency] = useState('nzd');
  const [savingEdit, setSavingEdit] = useState(false);
  const [clubToArchive, setClubToArchive] = useState(null);
  const [archivingClub, setArchivingClub] = useState(false);

  const openEditClub = (club) => {
    setEditTarget(club);
    setEditName(club.name || '');
    setEditTermName(club.term_name || '');
    setEditCode(club.access_code || '');
    setEditSeats(String(club.committed_seats || 20));
    setEditPrice(String(club.price_per_seat ?? 5));
    setEditCurrency((club.currency || 'nzd').toLowerCase());
  };

  const handleSaveEditClub = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      const { data, error } = await supabase.functions.invoke('owner-club-actions', {
        body: {
          action: 'edit_club',
          clubId: editTarget.id,
          name: editName.trim(),
          termName: editTermName.trim(),
          accessCode: editCode.trim().toUpperCase(),
          committedSeats: Number(editSeats) || 20,
          pricePerSeat: Number(editPrice) || 5,
          currency: editCurrency,
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({ title: 'Club Updated!', description: `${data.club.name} details saved.` });
      setEditTarget(null);
      await loadOverview();
    } catch (err) {
      toast({ title: 'Update Failed', description: err.message, variant: 'destructive' });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmArchiveClub = async () => {
    if (!clubToArchive) return;
    setArchivingClub(true);
    try {
      const { data, error } = await supabase.functions.invoke('owner-club-actions', {
        body: { action: 'archive_club', clubId: clubToArchive.id },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({
        title: 'Club Archived',
        description: `${clubToArchive.name} has been deactivated. All invoice history remains in your ledger.`,
      });
      setClubToArchive(null);
      await loadOverview();
    } catch (err) {
      toast({ title: 'Archive Failed', description: err.message, variant: 'destructive' });
    } finally {
      setArchivingClub(false);
    }
  };

  const handleExportInvoicesCsv = () => {
    if (invoices.length === 0) return;
    const headers = ['Sent Date', 'Paid Date', 'Club Name', 'Coach Email', 'Term', 'Seats Billed', 'Price Per Seat', 'Total Amount', 'Currency', 'Status', 'Stripe Invoice ID', 'Hosted Invoice URL'];
    const rows = invoices.map((inv) => [
      inv.sent_at ? new Date(inv.sent_at).toISOString().slice(0, 10) : '',
      inv.paid_at ? new Date(inv.paid_at).toISOString().slice(0, 10) : '',
      inv.club_name || '',
      inv.coach_email || '',
      inv.term_name || '',
      inv.seats_billed ?? '',
      Number(inv.price_per_seat || 0).toFixed(2),
      Number(inv.total_amount || 0).toFixed(2),
      (inv.currency || 'nzd').toUpperCase(),
      inv.status || '',
      inv.stripe_invoice_id || '',
      inv.hosted_invoice_url || '',
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `athletic-heroes-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmVoidInvoice = async () => {
    if (!invoiceToVoid) return;
    setVoidingInvoice(true);
    try {
      const { data, error } = await supabase.functions.invoke('owner-club-actions', {
        body: { action: 'void_stripe_invoice', stripeInvoiceId: invoiceToVoid.stripe_invoice_id },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({
        title: 'Invoice Voided',
        description: `Invoice for ${invoiceToVoid.club_name} is now voided in Stripe. You can send an updated invoice anytime.`,
      });
      setInvoiceToVoid(null);
      await loadOverview();
    } catch (err) {
      toast({ title: 'Could not void invoice', description: err.message, variant: 'destructive' });
    } finally {
      setVoidingInvoice(false);
    }
  };

  // Add coach by email
  const [newCoachEmail, setNewCoachEmail] = useState('');
  const [updatingCoach, setUpdatingCoach] = useState(false);

  // Approve club modal
  const [approveTarget, setApproveTarget] = useState(null);
  const [approveCode, setApproveCode] = useState('');
  const [approveSeats, setApproveSeats] = useState('30');
  const [approvePrice, setApprovePrice] = useState('5');
  const [approveCurrency, setApproveCurrency] = useState('nzd');
  const [approving, setApproving] = useState(false);

  // Renew club modal
  const [renewTarget, setRenewTarget] = useState(null);
  const [renewTermName, setRenewTermName] = useState('Term 2');
  const [renewStartDate, setRenewStartDate] = useState('');
  const [renewWeeks, setRenewWeeks] = useState('8');
  const [renewSeats, setRenewSeats] = useState('30');
  const [renewPrice, setRenewPrice] = useState('5');
  const [renewCode, setRenewCode] = useState('');
  const [renewCurrency, setRenewCurrency] = useState('nzd');
  const [renewing, setRenewing] = useState(false);

  // Send Stripe Invoice modal
  const [invoiceTarget, setInvoiceTarget] = useState(null);
  const [invoiceEmail, setInvoiceEmail] = useState('');
  const [invoiceSeats, setInvoiceSeats] = useState('30');
  const [invoicePrice, setInvoicePrice] = useState('5');
  const [invoiceCurrency, setInvoiceCurrency] = useState('nzd');
  const [invoiceIncludeNzGst, setInvoiceIncludeNzGst] = useState(true);
  const [invoiceDueDays, setInvoiceDueDays] = useState('7');
  const [invoiceDesc, setInvoiceDesc] = useState('');
  const [sendingInvoice, setSendingInvoice] = useState(false);
  const [lastSentInvoiceUrl, setLastSentInvoiceUrl] = useState(null);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('owner-club-actions', {
        body: { action: 'list_overview' },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      setClubs(data.clubs || []);
      setCoaches(data.coaches || []);
      setInvoices(data.invoices || []);
      setAgreements(data.agreements || []);
    } catch (err) {
      toast({
        title: 'Could not load Owner Hub',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadMou = async (pdfPath) => {
    if (!pdfPath) return;
    setDownloadingMouPath(pdfPath);
    try {
      const { data, error } = await supabase.functions.invoke('owner-club-actions', {
        body: { action: 'get_mou_download_url', pdfPath },
      });
      if (error || data?.error || !data?.url) {
        throw new Error(data?.error || error?.message || 'Could not open MOU PDF.');
      }
      window.open(data.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast({ title: 'Download Failed', description: err.message, variant: 'destructive' });
    } finally {
      setDownloadingMouPath(null);
    }
  };

  useEffect(() => {
    if (isOwner) loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner]);

  if (!isOwner) {
    return (
      <div className="container max-w-3xl mx-auto py-12 px-4 text-center">
        <Card>
          <CardHeader>
            <CardTitle>Owner Hub</CardTitle>
            <CardDescription>Restricted to the Athletic Heroes owner account.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const handleSetCoachRole = async (email, makeCoach) => {
    if (!email.trim()) return;
    setUpdatingCoach(true);
    try {
      const { data, error } = await supabase.functions.invoke('owner-club-actions', {
        body: { action: 'set_coach_role', email: email.trim(), makeCoach },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({
        title: makeCoach ? 'Coach Access Granted!' : 'Coach Access Removed',
        description: `${data.email} is now set to "${data.role}".`,
      });
      if (makeCoach) setNewCoachEmail('');
      await loadOverview();
    } catch (err) {
      toast({ title: 'Update Failed', description: err.message, variant: 'destructive' });
    } finally {
      setUpdatingCoach(false);
    }
  };

  const openApprove = (club) => {
    setApproveTarget(club);
    setApproveCode(club.access_code || '');
    setApproveSeats(String(club.committed_seats || 20));
    setApprovePrice(String(club.price_per_seat ?? 5));
    setApproveCurrency((club.currency || 'nzd').toLowerCase());
  };

  const handleApproveSubmit = async (e) => {
    e.preventDefault();
    if (!approveTarget) return;
    setApproving(true);
    try {
      const { data, error } = await supabase.functions.invoke('owner-club-actions', {
        body: {
          action: 'approve_club',
          clubId: approveTarget.id,
          accessCode: approveCode.trim().toUpperCase(),
          committedSeats: Number(approveSeats) || 20,
          pricePerSeat: Number(approvePrice) || 5,
          currency: approveCurrency,
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({
        title: `${approveTarget.name} Approved!`,
        description: `Code ${data.club.access_code} is now live and the coach’s portal is unlocked.`,
      });
      setApproveTarget(null);
      await loadOverview();
    } catch (err) {
      toast({ title: 'Approval Failed', description: err.message, variant: 'destructive' });
    } finally {
      setApproving(false);
    }
  };

  const openRenew = (club) => {
    setRenewTarget(club);
    setRenewTermName(club.term_name ? `${club.term_name} (Renewed)` : 'Term 2');
    setRenewStartDate(
      club.term_end_date
        ? new Date(club.term_end_date).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10),
    );
    setRenewWeeks(String(club.term_weeks || 8));
    setRenewSeats(String(club.committed_seats || 20));
    setRenewPrice(String(club.price_per_seat ?? 5));
    const slug = (club.name || 'CLUB').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 7);
    setRenewCode(`${slug}${Math.floor(100 + Math.random() * 900)}`);
    setRenewCurrency((club.currency || 'nzd').toLowerCase());
  };

  const handleRenewSubmit = async (e) => {
    e.preventDefault();
    if (!renewTarget) return;
    setRenewing(true);
    try {
      const { data, error } = await supabase.functions.invoke('owner-club-actions', {
        body: {
          action: 'renew_club',
          clubId: renewTarget.id,
          termName: renewTermName.trim(),
          termStartDate: renewStartDate,
          termWeeks: Number(renewWeeks) || 8,
          committedSeats: Number(renewSeats) || 20,
          pricePerSeat: Number(renewPrice) || 5,
          accessCode: renewCode.trim().toUpperCase(),
          currency: renewCurrency,
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({
        title: `${renewTarget.name} Renewed!`,
        description: `All continuing students stay unlocked. Fresh code for new students: ${data.club.access_code}`,
      });
      setRenewTarget(null);
      await loadOverview();
    } catch (err) {
      toast({ title: 'Renewal Failed', description: err.message, variant: 'destructive' });
    } finally {
      setRenewing(false);
    }
  };

  const openInvoice = (club) => {
    setInvoiceTarget(club);
    setInvoiceEmail(club.coach_email || '');
    const billable = Math.max(club.committed_seats || 0, club.seats_used || 0) || 20;
    setInvoiceSeats(String(billable));
    setInvoicePrice(String(club.price_per_seat ?? 5));
    const cur = (club.currency || 'nzd').toLowerCase();
    setInvoiceCurrency(cur);
    setInvoiceIncludeNzGst(cur === 'nzd');
    setInvoiceDueDays('7');
    setInvoiceDesc(`Athletic Heroes Club Programme — ${club.name} (${club.term_name || 'Term'})`);
    setLastSentInvoiceUrl(null);
  };

  const handleSendInvoice = async (e) => {
    e.preventDefault();
    if (!invoiceTarget) return;
    setSendingInvoice(true);
    try {
      const { data, error } = await supabase.functions.invoke('owner-club-actions', {
        body: {
          action: 'send_stripe_invoice',
          clubId: invoiceTarget.id,
          coachEmail: invoiceEmail.trim(),
          seatsToBill: Number(invoiceSeats) || 20,
          pricePerSeat: Number(invoicePrice) || 5,
          currency: invoiceCurrency,
          includeNzGst: invoiceIncludeNzGst,
          daysUntilDue: Number(invoiceDueDays) || 7,
          description: invoiceDesc.trim(),
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      setLastSentInvoiceUrl(data.invoiceUrl || null);
      toast({
        title: `Stripe Invoice Sent (${data.currency} $${data.total})!`,
        description: `Stripe emailed the invoice directly to ${data.sentTo}.`,
      });
      await loadOverview();
    } catch (err) {
      toast({ title: 'Invoice Failed', description: err.message, variant: 'destructive' });
    } finally {
      setSendingInvoice(false);
    }
  };

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

  const pendingClubs = clubs.filter((c) => !c.active);
  const activeClubs = clubs.filter((c) => c.active);

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ah-slate flex items-center gap-2">
            <Crown className="h-7 w-7 text-amber-500" />
            Owner Hub
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Private management console — approve clubs, renew terms, manage coaches, and send Stripe invoices in 1 click.
          </p>
        </div>
        <Button variant="outline" onClick={loadOverview} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-10 w-10 animate-spin text-ah-magenta" />
        </div>
      ) : (
        <>
          {/* 1. PENDING CLUB REQUESTS */}
          {pendingClubs.length > 0 && (
            <Card className="border-2 border-amber-300 bg-amber-50/40">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-amber-900">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                  Pending Club Requests ({pendingClubs.length})
                </CardTitle>
                <CardDescription>
                  Review the coach’s programme details, confirm pricing, and click Approve to unlock their portal &amp; code.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {pendingClubs.map((c) => (
                  <div
                    key={c.id}
                    className="bg-white rounded-xl border p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="font-bold text-ah-slate flex items-center gap-2">
                        {c.name}
                        <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-50">
                          Pending
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Coach: <strong>{c.coach_name || '—'}</strong> ({c.coach_email || '—'})
                        {c.country_city ? ` • ${c.country_city}` : ''}
                      </div>
                      <div className="text-xs text-slate-600">
                        {c.term_name || 'Term 1'} ({c.term_weeks || '?'} wks): <strong>{formatDate(c.term_start_date)} → {formatDate(c.term_end_date)}</strong> • Est. <strong>{c.committed_seats} students</strong>
                      </div>
                      {c.notes && <div className="text-xs text-muted-foreground italic">“{c.notes}”</div>}
                    </div>
                    <Button onClick={() => openApprove(c)} className="shrink-0">
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Approve &amp; Activate
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* 2. ACTIVE CLUBS — RENEW & SEND STRIPE INVOICES */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-ah-magenta" />
                Active Clubs ({activeClubs.length})
              </CardTitle>
              <CardDescription>
                Track seats used, renew terms with a fresh code, and send Stripe invoices directly from here.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {activeClubs.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No active clubs yet. Approve a pending request above once a coach submits their programme!
                </p>
              ) : (
                <div className="space-y-4">
                  {activeClubs.map((c) => {
                    const over = c.seats_used > c.committed_seats;
                    const daysLeft = Math.ceil(
                      (new Date(c.term_end_date).getTime() - Date.now()) / (24 * 60 * 60 * 1000),
                    );
                    const startMs = c.term_start_date ? new Date(`${c.term_start_date}T00:00:00Z`).getTime() : null;
                    const invoiceTargetDate = startMs && !Number.isNaN(startMs)
                      ? new Date(startMs + 14 * 24 * 60 * 60 * 1000)
                      : null;
                    const invoiceAlreadySentForTerm =
                      c.last_invoice_sent_at && startMs
                        ? new Date(c.last_invoice_sent_at).getTime() >= startMs
                        : false;
                    const invoiceDueNow =
                      invoiceTargetDate && !invoiceAlreadySentForTerm && Date.now() >= invoiceTargetDate.getTime();
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl border p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-slate-50/50"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-base text-ah-slate">{c.name}</span>
                            <Badge>{c.term_name || 'Active'}</Badge>
                            <span className="font-mono text-xs bg-white border rounded px-2 py-0.5 font-semibold">
                              {c.access_code}
                            </span>
                            {over && (
                              <Badge variant="destructive">
                                Overage: {c.seats_used}/{c.committed_seats}
                              </Badge>
                            )}
                            {invoiceDueNow && (
                              <Badge className="bg-amber-500 hover:bg-amber-600 text-white">
                                Invoice Ready to Send
                              </Badge>
                            )}
                            {c.mou_signed_at ? (
                              <button
                                type="button"
                                onClick={() => c.mou_pdf_path && handleDownloadMou(c.mou_pdf_path)}
                                className="inline-flex items-center gap-1 rounded-full bg-green-100 border border-green-200 px-2.5 py-0.5 text-xs font-semibold text-green-800 hover:bg-green-200 transition-colors"
                                title="Download signed MOU PDF"
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                MOU Signed ({formatDate(c.mou_signed_at)})
                              </button>
                            ) : (
                              <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
                                Awaiting MOU Signature
                              </Badge>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Coach: <strong>{c.coach_name || '—'}</strong> ({c.coach_email || '—'})
                            {c.country_city ? ` • ${c.country_city}` : ''}
                          </div>
                          <div className="text-xs text-slate-700 flex flex-wrap gap-x-4 gap-y-1">
                            <span>
                              Seats: <strong>{c.seats_used} / {c.committed_seats}</strong>
                            </span>
                            <span>
                              Rate: <strong>${c.price_per_seat} {(c.currency || 'nzd').toUpperCase()}/student</strong>
                            </span>
                            {c.term_start_date && (
                              <span>
                                Starts: <strong>{formatDate(c.term_start_date)}</strong>
                              </span>
                            )}
                            <span>
                              Ends: <strong>{formatDate(c.term_end_date)}</strong> ({daysLeft <= 0 ? 'Expired' : `${daysLeft}d left`})
                            </span>
                            {invoiceTargetDate && (
                              <span className={invoiceDueNow ? 'text-amber-700 font-semibold' : ''}>
                                Send Invoice (+2 wks): <strong>{formatDate(invoiceTargetDate)}</strong>
                              </span>
                            )}
                          </div>
                          {c.last_invoice_url && (
                            <div className="text-xs pt-1 flex items-center gap-2">
                              <span className="text-green-700 font-medium">
                                Last Invoice Sent {formatDate(c.last_invoice_sent_at)}:
                              </span>
                              <a
                                href={c.last_invoice_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-ah-magenta underline"
                              >
                                View Stripe Invoice <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <Button size="sm" variant="ghost" onClick={() => openEditClub(c)} title="Edit club details">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => openRenew(c)}>
                            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                            Renew Term
                          </Button>
                          <Button size="sm" onClick={() => openInvoice(c)}>
                            <Receipt className="mr-1.5 h-3.5 w-3.5" />
                            Send Stripe Invoice
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => setClubToArchive(c)}
                            title="Archive / deactivate club"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 3. MANAGE COACH ACCOUNTS (FREE ACCESS) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-ah-magenta" />
                Partner Coaches ({coaches.length})
              </CardTitle>
              <CardDescription>
                Give any newly signed-up coach free access to all 3 phases and the Coach Portal — just enter their email below.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSetCoachRole(newCoachEmail, true);
                }}
                className="flex flex-col sm:flex-row gap-2 max-w-lg"
              >
                <Input
                  type="email"
                  placeholder="coach@example.com"
                  value={newCoachEmail}
                  onChange={(e) => setNewCoachEmail(e.target.value)}
                  required
                />
                <Button type="submit" disabled={updatingCoach} className="shrink-0">
                  {updatingCoach ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
                  Grant Free Coach Access
                </Button>
              </form>

              <div className="divide-y border rounded-lg">
                {coaches.map((coach) => (
                  <div key={coach.id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <div>
                      <div className="font-medium text-ah-slate">{coach.full_name || 'Unnamed Coach'}</div>
                      <div className="text-xs text-muted-foreground">{coach.email}</div>
                    </div>
                    {coach.email?.toLowerCase() !== 'hugo@seedtennis.co.nz' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs"
                        disabled={updatingCoach}
                        onClick={() => setCoachToRevoke(coach)}
                      >
                        <UserMinus className="mr-1 h-3.5 w-3.5" />
                        Revoke Coach
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 4. PERMANENT CRM INVOICE & TRANSACTION LEDGER */}
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-ah-magenta" />
                  Invoice &amp; Transaction Ledger ({invoices.length})
                </CardTitle>
                <CardDescription>
                  Permanent CRM history of every club invoice sent via Stripe — preserved even if a coach is revoked or a club ends. Paid status syncs automatically from Stripe.
                </CardDescription>
              </div>
              {invoices.length > 0 && (
                <Button variant="outline" size="sm" onClick={handleExportInvoicesCsv} className="shrink-0">
                  <Download className="mr-1.5 h-4 w-4" />
                  Export CSV (Xero / GST)
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {(() => {
                const paidCount = invoices.filter((i) => i.status === 'paid').length;
                const openCount = invoices.filter((i) => i.status === 'open').length;
                const paidTotal = invoices
                  .filter((i) => i.status === 'paid')
                  .reduce((sum, i) => sum + Number(i.total_amount || 0), 0);
                const openTotal = invoices
                  .filter((i) => i.status === 'open')
                  .reduce((sum, i) => sum + Number(i.total_amount || 0), 0);
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-lg border bg-green-50/60 border-green-200 p-3">
                      <div className="text-xs text-green-800 font-medium">Paid Invoices ({paidCount})</div>
                      <div className="text-xl font-bold text-green-900 mt-0.5">${paidTotal.toFixed(2)}</div>
                    </div>
                    <div className="rounded-lg border bg-amber-50/60 border-amber-200 p-3">
                      <div className="text-xs text-amber-800 font-medium">Awaiting Payment ({openCount})</div>
                      <div className="text-xl font-bold text-amber-900 mt-0.5">${openTotal.toFixed(2)}</div>
                    </div>
                    <div className="rounded-lg border bg-slate-50 p-3">
                      <div className="text-xs text-muted-foreground font-medium">Total Invoices Sent</div>
                      <div className="text-xl font-bold text-ah-slate mt-0.5">{invoices.length}</div>
                    </div>
                  </div>
                );
              })()}

              {invoices.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No club invoices sent yet. Once you click “Send Stripe Invoice” on a club above, every invoice and its live payment status will be logged here permanently.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="py-2.5 pr-3">Sent Date</th>
                        <th className="py-2.5 px-3">Club &amp; Coach</th>
                        <th className="py-2.5 px-3">Term</th>
                        <th className="py-2.5 px-3">Breakdown</th>
                        <th className="py-2.5 px-3">Total</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 pl-3 text-right">Stripe Link</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 pr-3 text-xs text-muted-foreground whitespace-nowrap">
                            {formatDate(inv.sent_at)}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-ah-slate">{inv.club_name}</div>
                            <div className="text-xs text-muted-foreground">{inv.coach_email}</div>
                          </td>
                          <td className="py-2.5 px-3 text-xs">{inv.term_name || '—'}</td>
                          <td className="py-2.5 px-3 text-xs text-muted-foreground whitespace-nowrap">
                            {inv.seats_billed} × ${Number(inv.price_per_seat).toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 font-semibold whitespace-nowrap">
                            ${Number(inv.total_amount).toFixed(2)} {(inv.currency || 'nzd').toUpperCase()}
                          </td>
                          <td className="py-2.5 px-3">
                            <Badge
                              variant={inv.status === 'paid' ? 'default' : inv.status === 'open' ? 'outline' : 'secondary'}
                              className={
                                inv.status === 'paid'
                                  ? 'bg-green-600 hover:bg-green-700 text-white'
                                  : inv.status === 'open'
                                    ? 'border-amber-400 text-amber-800 bg-amber-50'
                                    : ''
                              }
                            >
                              {inv.status === 'paid' ? 'Paid' : inv.status === 'open' ? 'Open' : inv.status}
                            </Badge>
                          </td>
                          <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-2">
                              {inv.hosted_invoice_url && (
                                <a
                                  href={inv.hosted_invoice_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-ah-magenta underline"
                                >
                                  View <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                              {inv.status === 'open' && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                                  onClick={() => setInvoiceToVoid(inv)}
                                >
                                  Void
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 5. PERMANENT SIGNED CLUB AGREEMENTS (MOU ARCHIVE) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-ah-magenta" />
                Signed Club Agreements / MOUs ({agreements.length})
              </CardTitle>
              <CardDescription>
                Permanent archive of every electronically signed Partner Club MOU — never deleted even if a club is archived or renewed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {agreements.length === 0 ? (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No MOUs signed yet. Once a coach signs their agreement inside the Coach Portal, their stamped PDF copy will appear here permanently.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="py-2.5 pr-3">Signed Date</th>
                        <th className="py-2.5 px-3">Club &amp; Coach</th>
                        <th className="py-2.5 px-3">Term</th>
                        <th className="py-2.5 px-3">Commitment</th>
                        <th className="py-2.5 pl-3 text-right">Signed PDF</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {agreements.map((ag) => (
                        <tr key={ag.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 pr-3 text-xs text-muted-foreground whitespace-nowrap">
                            {formatDate(ag.signed_at)}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-ah-slate">{ag.club_name}</div>
                            <div className="text-xs text-muted-foreground">
                              {ag.typed_signature} ({ag.coach_title || 'Coach'}) &bull; {ag.coach_email}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-xs">
                            <div>{ag.term_name || '—'}</div>
                            <div className="text-muted-foreground">
                              {formatDate(ag.term_start_date)} → {formatDate(ag.term_end_date)}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-xs whitespace-nowrap">
                            <strong>{ag.committed_seats} seats</strong> × ${Number(ag.price_per_seat || 0).toFixed(2)}{' '}
                            {String(ag.currency || 'NZD').toUpperCase()}
                            {ag.is_nz ? ' + GST' : ' (0% export)'}
                          </td>
                          <td className="py-2.5 pl-3 text-right">
                            {ag.pdf_path ? (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs"
                                disabled={downloadingMouPath === ag.pdf_path}
                                onClick={() => handleDownloadMou(ag.pdf_path)}
                              >
                                {downloadingMouPath === ag.pdf_path ? (
                                  <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                ) : (
                                  <Download className="h-3 w-3 mr-1" />
                                )}
                                Download PDF
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* EDIT CLUB MODAL */}
      <Dialog open={!!editTarget} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Club Details</DialogTitle>
            <DialogDescription>Update club name, access code, seat count, or per-student fee.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEditClub} className="space-y-4 pt-2">
            <div>
              <label className="block text-sm font-medium mb-1">Club Name</label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Term Name</label>
                <Input value={editTermName} onChange={(e) => setEditTermName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Club Code</label>
                <Input value={editCode} onChange={(e) => setEditCode(e.target.value.toUpperCase())} className="font-mono uppercase" required />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Seats</label>
                <Input type="number" min="1" value={editSeats} onChange={(e) => setEditSeats(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Fee / Seat</label>
                <Input type="number" step="0.5" min="0" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Currency</label>
                <select
                  value={editCurrency}
                  onChange={(e) => setEditCurrency(e.target.value)}
                  className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm"
                >
                  <option value="nzd">NZD</option>
                  <option value="aud">AUD</option>
                  <option value="usd">USD</option>
                  <option value="gbp">GBP</option>
                  <option value="eur">EUR</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={savingEdit}>
                {savingEdit && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ARCHIVE CLUB CONFIRMATION MODAL */}
      <Dialog open={!!clubToArchive} onOpenChange={(open) => !open && setClubToArchive(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Archive {clubToArchive?.name}?</DialogTitle>
            <DialogDescription>
              Deactivates the club and ends club-sponsored access for its students (the coach keeps their Coach account unless revoked). <strong>All past Stripe invoices stay permanently saved in your CRM ledger.</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setClubToArchive(null)} disabled={archivingClub}>Cancel</Button>
            <Button variant="destructive" onClick={handleConfirmArchiveClub} disabled={archivingClub}>
              {archivingClub && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Archive Club
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* VOID INVOICE CONFIRMATION MODAL */}
      <Dialog open={!!invoiceToVoid} onOpenChange={(open) => !open && setInvoiceToVoid(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Void Unpaid Invoice for {invoiceToVoid?.club_name}?</DialogTitle>
            <DialogDescription>
              This cancels invoice <strong>${Number(invoiceToVoid?.total_amount || 0).toFixed(2)} {(invoiceToVoid?.currency || 'nzd').toUpperCase()}</strong> in Stripe so the coach can no longer pay it. The voided record stays in your CRM ledger, and you can immediately send a corrected invoice.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setInvoiceToVoid(null)} disabled={voidingInvoice}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmVoidInvoice} disabled={voidingInvoice}>
              {voidingInvoice && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Void Invoice
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* REVOKE COACH CONFIRMATION MODAL */}
      <Dialog open={!!coachToRevoke} onOpenChange={(open) => !open && setCoachToRevoke(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Revoke Coach Access for {coachToRevoke?.full_name || coachToRevoke?.email}?</DialogTitle>
            <DialogDescription>
              This will revert the coach to a regular user, deactivate their club(s), and end club-sponsored access for all their students (they will see the normal subscription page if they wish to continue). <strong>All past Stripe invoices and transaction history stay permanently saved in your CRM ledger.</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setCoachToRevoke(null)} disabled={updatingCoach}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={updatingCoach}
              onClick={async () => {
                const email = coachToRevoke.email;
                setCoachToRevoke(null);
                await handleSetCoachRole(email, false);
              }}
            >
              Revoke Coach &amp; Deactivate Club
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* APPROVE CLUB MODAL */}
      <Dialog open={!!approveTarget} onOpenChange={(open) => !open && setApproveTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Approve {approveTarget?.name}</DialogTitle>
            <DialogDescription>
              Confirm the agreed per-student fee, committed seats, and club access code to activate immediately.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleApproveSubmit} className="space-y-4 pt-2">
            <div>
              <label className="block text-sm font-medium mb-1">Club Access Code</label>
              <Input
                value={approveCode}
                onChange={(e) => setApproveCode(e.target.value.toUpperCase())}
                className="font-mono uppercase"
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Seats</label>
                <Input type="number" min="1" value={approveSeats} onChange={(e) => setApproveSeats(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Fee / Seat</label>
                <Input type="number" step="0.5" min="0" value={approvePrice} onChange={(e) => setApprovePrice(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Currency</label>
                <select
                  value={approveCurrency}
                  onChange={(e) => setApproveCurrency(e.target.value)}
                  className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm"
                >
                  <option value="nzd">NZD</option>
                  <option value="aud">AUD</option>
                  <option value="usd">USD</option>
                  <option value="gbp">GBP</option>
                  <option value="eur">EUR</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setApproveTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={approving}>
                {approving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Approve &amp; Go Live
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* RENEW CLUB TERM MODAL */}
      <Dialog open={!!renewTarget} onOpenChange={(open) => !open && setRenewTarget(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Renew {renewTarget?.name} for Next Term</DialogTitle>
            <DialogDescription>
              All continuing students automatically stay unlocked. Enter a fresh code for new incoming students.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRenewSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">New Term Name</label>
                <Input value={renewTermName} onChange={(e) => setRenewTermName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Fresh Club Code</label>
                <Input value={renewCode} onChange={(e) => setRenewCode(e.target.value.toUpperCase())} className="font-mono uppercase" required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Start Date</label>
                <Input type="date" value={renewStartDate} onChange={(e) => setRenewStartDate(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Duration (Weeks)</label>
                <Input type="number" min="1" max="52" value={renewWeeks} onChange={(e) => setRenewWeeks(e.target.value)} required />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Committed Seats</label>
                <Input type="number" min="1" value={renewSeats} onChange={(e) => setRenewSeats(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Fee / Seat</label>
                <Input type="number" step="0.5" min="0" value={renewPrice} onChange={(e) => setRenewPrice(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Currency</label>
                <select
                  value={renewCurrency}
                  onChange={(e) => setRenewCurrency(e.target.value)}
                  className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm"
                >
                  <option value="nzd">NZD</option>
                  <option value="aud">AUD</option>
                  <option value="usd">USD</option>
                  <option value="gbp">GBP</option>
                  <option value="eur">EUR</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setRenewTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={renewing}>
                {renewing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save &amp; Extend Term
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* SEND STRIPE INVOICE MODAL */}
      <Dialog open={!!invoiceTarget} onOpenChange={(open) => !open && setInvoiceTarget(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-ah-magenta" />
              Send Stripe Invoice — {invoiceTarget?.name}
            </DialogTitle>
            <DialogDescription>
              Stripe will email a professional invoice with a secure online payment link directly to the coach.
            </DialogDescription>
          </DialogHeader>

          {lastSentInvoiceUrl ? (
            <div className="space-y-4 py-4 text-center">
              <CheckCircle2 className="h-10 w-10 text-green-600 mx-auto" />
              <div className="font-semibold text-green-900">Stripe Invoice Sent Successfully!</div>
              <div className="flex flex-col sm:flex-row justify-center gap-2">
                <Button asChild variant="outline">
                  <a href={lastSentInvoiceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Open Invoice Link
                  </a>
                </Button>
                <Button
                  onClick={() => {
                    navigator.clipboard.writeText(lastSentInvoiceUrl);
                    toast({ title: 'Copied!', description: 'Stripe payment link copied to clipboard.' });
                  }}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Copy Payment Link
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSendInvoice} className="space-y-4 pt-2">
              <div>
                <label className="block text-sm font-medium mb-1">Coach Email (Invoice Recipient)</label>
                <Input type="email" value={invoiceEmail} onChange={(e) => setInvoiceEmail(e.target.value)} required />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Students</label>
                  <Input type="number" min="1" value={invoiceSeats} onChange={(e) => setInvoiceSeats(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Price / Student</label>
                  <Input type="number" step="0.5" min="0.5" value={invoicePrice} onChange={(e) => setInvoicePrice(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Currency</label>
                  <select
                    value={invoiceCurrency}
                    onChange={(e) => {
                      const nextCur = e.target.value;
                      setInvoiceCurrency(nextCur);
                      setInvoiceIncludeNzGst(nextCur === 'nzd');
                    }}
                    className="w-full h-10 rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option value="nzd">NZD</option>
                    <option value="aud">AUD</option>
                    <option value="usd">USD</option>
                    <option value="gbp">GBP</option>
                    <option value="eur">EUR</option>
                  </select>
                </div>
              </div>
              <label className="flex items-start gap-2.5 rounded-lg border bg-slate-50 p-3 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={invoiceIncludeNzGst}
                  onChange={(e) => setInvoiceIncludeNzGst(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-ah-magenta"
                />
                <span>
                  <strong className="text-ah-slate">New Zealand Club (+15% NZ GST)</strong>
                  <span className="block text-muted-foreground">
                    Adds 15% GST and prints SEED Tennis Limited Tax Invoice details (GST # 131-868-669, NZBN 9429048137638). Uncheck for overseas clubs (0% export).
                  </span>
                </span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Due In (Days)</label>
                  <Input type="number" min="1" max="60" value={invoiceDueDays} onChange={(e) => setInvoiceDueDays(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {invoiceIncludeNzGst ? 'Invoice Total (incl. 15% GST)' : 'Invoice Total (0% GST)'}
                  </label>
                  <div className="h-10 rounded-md border bg-slate-50 px-3 flex items-center justify-between font-bold text-ah-slate text-sm">
                    <span>
                      {invoiceCurrency.toUpperCase()} $
                      {(
                        Number(invoiceSeats || 0) *
                        Number(invoicePrice || 0) *
                        (invoiceIncludeNzGst ? 1.15 : 1)
                      ).toFixed(2)}
                    </span>
                    {invoiceIncludeNzGst && (
                      <span className="text-[11px] font-normal text-muted-foreground">
                        (+$
                        {(Number(invoiceSeats || 0) * Number(invoicePrice || 0) * 0.15).toFixed(2)} GST)
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Invoice Description</label>
                <Input value={invoiceDesc} onChange={(e) => setInvoiceDesc(e.target.value)} required />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setInvoiceTarget(null)}>Cancel</Button>
                <Button type="submit" disabled={sendingInvoice}>
                  {sendingInvoice ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Receipt className="mr-2 h-4 w-4" />}
                  Create &amp; Send Stripe Invoice
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OwnerHub;
