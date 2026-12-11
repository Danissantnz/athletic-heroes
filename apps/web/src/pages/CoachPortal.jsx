import React, { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import {
  Users,
  Copy,
  Check,
  Search,
  Calendar,
  Award,
  Dumbbell,
  Send,
  Loader2,
  AlertTriangle,
  Share2,
  Sparkles,
  Clock,
  ClipboardList,
  CheckCircle2,
  Receipt,
  Printer,
  Trophy,
  BookOpen,
  BarChart3,
  Zap,
  Heart,
  Activity,
  Target,
  UserMinus,
  RefreshCw,
  QrCode,
  Download,
  FileText,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import QRCode from 'qrcode';
import { generatePhaseCertificate } from '@/lib/generateCertificateWithOverlay';
import { calculateSuperpowerLevel } from '@/lib/calculateSuperpowerLevel';
import { buildClubMouSections, generateSignedMouPdf } from '@/lib/clubMou';

const COACH_BENEFITS = [
  {
    icon: Users,
    title: 'Live Student Roster & Weekly Activity',
    desc: 'See every student linked to your club, who completed their Initial Assessment, and who is logging training each week.',
  },
  {
    icon: Trophy,
    title: 'Celebrate Milestones & Achievements',
    desc: 'Track each athlete’s Phase (1–3), Medal Tier, and Superpower Level so you can recognize progress on court.',
  },
  {
    icon: Printer,
    title: 'Co-Branded Printable Certificates',
    desc: 'Print achievement certificates automatically personalised with each student’s name, your coach name, and your club — ready to hand out at club events and prizegivings.',
  },
  {
    icon: Share2,
    title: '1-Click Parent Invite Kit',
    desc: 'Get a unique Club Access Code, direct invite link, and ready-to-forward WhatsApp/Email message for parents.',
  },
  {
    icon: BookOpen,
    title: 'Full 3-Phase Exercise Library',
    desc: 'Use all 3 phases of athletic drills and demo videos directly in your own warmups and squad sessions.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '1',
    icon: ClipboardList,
    title: 'Submit Your Programme Details',
    desc: 'Tell us your club name, term start date, duration (in weeks), and estimated student numbers below.',
  },
  {
    step: '2',
    icon: CheckCircle2,
    title: 'Confirm Pricing & Approval',
    desc: 'We contact you to agree on the per-student term fee (typically a simple 50/50 split of the small add-on fee you charge students).',
  },
  {
    step: '3',
    icon: Share2,
    title: 'Share Your Club Access Code',
    desc: 'Once approved, your unique Club Code & Invite Link appear here. Every student unlocks access for your full term — no parent credit card needed.',
  },
  {
    step: '4',
    icon: Receipt,
    title: 'Collect From Parents, Then Pay Our Share',
    desc: 'You charge your students directly and parents pay you the full fee as part of your programme. Two weeks after your term starts, we send you one simple Stripe invoice for Athletic Heroes’ agreed share — you keep the rest.',
  },
];

const CoachPortal = () => {
  const { user, profile, isCoach, isAdmin } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [clubs, setClubs] = useState([]);
  const [selectedClubId, setSelectedClubId] = useState(null);
  const [students, setStudents] = useState([]);
  const [weeklyLogCounts, setWeeklyLogCounts] = useState({});
  const [studentCertPhases, setStudentCertPhases] = useState({}); // { [userId]: { phases: number[], levels: { [phase]: string } } }
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedField, setCopiedField] = useState(null);
  const [downloadingCert, setDownloadingCert] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [downloadingQr, setDownloadingQr] = useState(false);
  const [clubInvoices, setClubInvoices] = useState([]);
  const [clubAgreements, setClubAgreements] = useState([]);
  const [mouAgreed, setMouAgreed] = useState(false);
  const [mouSignature, setMouSignature] = useState('');
  const [mouTitle, setMouTitle] = useState('Head Coach / Club Representative');
  const [signingMou, setSigningMou] = useState(false);
  const [downloadingMouId, setDownloadingMouId] = useState(null);

  const handleDownloadQrPoster = async () => {
    if (!selectedClub || !qrDataUrl) return;
    setDownloadingQr(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1200;
      const ctx = canvas.getContext('2d');

      // Clean white background + brand top/bottom bars
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#EC008C';
      ctx.fillRect(0, 0, canvas.width, 22);
      ctx.fillStyle = '#FFDE00';
      ctx.fillRect(0, 22, canvas.width, 10);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, canvas.height - 24, canvas.width, 24);

      // Load logo (non-blocking fallback if CORS fails)
      const logoUrl = 'https://yfcxxmclpyvakgrfposx.supabase.co/storage/v1/object/public/certificate-templates/athletic-heroes-logo.png';
      try {
        const logoImg = await new Promise((res, rej) => {
          const i = new Image();
          i.crossOrigin = 'anonymous';
          i.onload = () => res(i);
          i.onerror = rej;
          i.src = logoUrl;
        });
        const logoH = 150;
        const logoW = (logoImg.width / logoImg.height) * logoH;
        ctx.drawImage(logoImg, (canvas.width - logoW) / 2, 60, logoW, logoH);
      } catch {
        ctx.fillStyle = '#1E293B';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('ATHLETIC HEROES', canvas.width / 2, 145);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 44px Arial';
      ctx.fillText(selectedClub.name, canvas.width / 2, 275);

      ctx.fillStyle = '#EC008C';
      ctx.font = 'bold 28px Arial';
      ctx.fillText(`${selectedClub.term_name || 'Current Term'} — Scan to Join Free!`, canvas.width / 2, 325);

      // Draw QR code inside a framed card
      const qrImg = await new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = qrDataUrl;
      });
      const qrSize = 460;
      const qrX = (canvas.width - qrSize) / 2;
      const qrY = 365;
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 4;
      ctx.strokeRect(qrX - 20, qrY - 20, qrSize + 40, qrSize + 40);
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      // Club access code pill
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(180, 885, 540, 100);
      ctx.strokeStyle = '#EC008C';
      ctx.lineWidth = 3;
      ctx.strokeRect(180, 885, 540, 100);
      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 20px Arial';
      ctx.fillText('CLUB ACCESS CODE (NO CREDIT CARD NEEDED)', canvas.width / 2, 918);
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 42px monospace';
      ctx.fillText(selectedClub.access_code, canvas.width / 2, 965);

      ctx.fillStyle = '#475569';
      ctx.font = '22px Arial';
      ctx.fillText(`Or visit athleticheroes.app/join/${selectedClub.access_code}`, canvas.width / 2, 1045);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '18px Arial';
      ctx.fillText('Athletic Heroes • Youth Athletic Development • athleticheroes.app', canvas.width / 2, 1125);

      const link = document.createElement('a');
      const safeName = (selectedClub.name || 'club').replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
      link.download = `athletic-heroes-qr-${safeName}-${selectedClub.access_code}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();

      toast({ title: 'QR Poster Downloaded!', description: 'Ready to print for your club noticeboard or court fence.' });
    } catch (err) {
      toast({ title: 'QR Poster Error', description: err.message, variant: 'destructive' });
    } finally {
      setDownloadingQr(false);
    }
  };

  const handleExportRosterCsv = () => {
    if (!selectedClub || students.length === 0) return;
    const headers = ['Student Name', 'Email', 'Age', 'Initial Assessment', 'Phase', 'Medal Tier', 'Logs (Last 7d)', 'Completed Certificates'];
    const rows = students.map((s) => [
      s.full_name || '',
      s.email || '',
      s.age ?? '',
      s.initial_assessment_completed ? 'Completed' : 'Pending',
      `Phase ${s.current_phase || 1}`,
      s.medal_tier || 'Bronze',
      weeklyLogCounts[s.id] || 0,
      (studentCertPhases[s.id]?.phases || []).map((p) => `Phase ${p}`).join('; '),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(selectedClub.name || 'club').replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}_roster.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Student live progress modal state
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentMetricsLoading, setStudentMetricsLoading] = useState(false);
  const [studentAbilities, setStudentAbilities] = useState({});
  const [studentWeeklyGoals, setStudentWeeklyGoals] = useState([]);

  // Remove student confirmation & Next Term Renewal modal state
  const [studentToRemove, setStudentToRemove] = useState(null);
  const [removingStudent, setRemovingStudent] = useState(false);
  const [renewalModalOpen, setRenewalModalOpen] = useState(false);
  const [renewTermName, setRenewTermName] = useState('Term 2');
  const [renewStartDate, setRenewStartDate] = useState('');
  const [renewWeeks, setRenewWeeks] = useState('8');
  const [renewSeats, setRenewSeats] = useState('30');
  const [renewNotes, setRenewNotes] = useState('');
  const [sendingRenewal, setSendingRenewal] = useState(false);

  const handleConfirmRemoveStudent = async () => {
    if (!studentToRemove || !selectedClub) return;
    setRemovingStudent(true);
    try {
      const { data, error } = await supabase.functions.invoke('redeem-club-code', {
        body: {
          action: 'remove_student',
          clubId: selectedClub.id,
          studentId: studentToRemove.id,
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      setStudents((prev) => prev.filter((s) => s.id !== studentToRemove.id));
      toast({
        title: 'Student Removed',
        description: `${studentToRemove.full_name || studentToRemove.email} has been unlinked from ${selectedClub.name}. 1 seat freed up.`,
      });
      setStudentToRemove(null);
    } catch (err) {
      toast({
        title: 'Could not remove student',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setRemovingStudent(false);
    }
  };

  const handleOpenRenewalModal = () => {
    if (!selectedClub) return;
    setRenewTermName(selectedClub.term_name ? `${selectedClub.term_name} (Next)` : 'Next Term');
    setRenewStartDate(
      selectedClub.term_end_date
        ? new Date(selectedClub.term_end_date).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10),
    );
    setRenewWeeks(String(selectedClub.term_weeks || 8));
    setRenewSeats(String(selectedClub.committed_seats || Math.max(20, students.length)));
    setRenewNotes('');
    setRenewalModalOpen(true);
  };

  const handleSubmitRenewal = async (e) => {
    e.preventDefault();
    if (!selectedClub) return;
    setSendingRenewal(true);
    try {
      const { data, error } = await supabase.functions.invoke('redeem-club-code', {
        body: {
          action: 'renewal_request',
          clubId: selectedClub.id,
          nextTermName: renewTermName.trim() || 'Next Term',
          nextStartDate: renewStartDate,
          nextWeeks: Number(renewWeeks) || 8,
          nextSeats: Number(renewSeats) || 20,
          notes: renewNotes.trim(),
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      setRenewalModalOpen(false);
      toast({
        title: 'Renewal Request Sent!',
        description: 'Hugo has received your next-term details and will confirm & extend your club access shortly.',
      });
    } catch (err) {
      toast({
        title: 'Could not send renewal request',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setSendingRenewal(false);
    }
  };

  const handleOpenStudentProgress = async (student) => {
    setSelectedStudent(student);
    setStudentMetricsLoading(true);
    setStudentAbilities({});
    setStudentWeeklyGoals([]);
    try {
      const [{ data: abilityRows }, { data: goalRows }] = await Promise.all([
        supabase.rpc('get_coach_student_ability_summary', { p_student_id: student.id }),
        supabase
          .from('weekly_goals')
          .select('week_number, goal_type, target_value, current_progress, completed')
          .eq('user_id', student.id)
          .order('week_number', { ascending: true }),
      ]);

      const abMap = {};
      for (const row of abilityRows || []) {
        if (row.category) abMap[row.category] = row.score;
      }
      setStudentAbilities(abMap);
      setStudentWeeklyGoals(goalRows || []);
    } catch (err) {
      console.error('Error loading student metrics:', err);
    } finally {
      setStudentMetricsLoading(false);
    }
  };

  const handlePrintStudentCertificate = async (student, phase) => {
    const key = `${student.id}-${phase}`;
    setDownloadingCert(key);
    try {
      const playerName = student.full_name || 'Athletic Hero';
      const tier = studentCertPhases[student.id]?.levels?.[phase] || student.superpower_level || student.medal_tier || 'Bronze';
      const now = new Date();
      const dateStr = `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}/${now.getFullYear()}`;
      const safeName = playerName.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
      const filename = `certificate-phase-${phase}-${safeName}.jpg`;
      const coachInfo = profile?.full_name
        ? { coachName: profile.full_name, clubName: selectedClub?.name || '' }
        : null;
      await generatePhaseCertificate(phase, playerName, tier, dateStr, filename, coachInfo);
      toast({
        title: 'Co-Branded Certificate Ready!',
        description: `Downloaded Phase ${phase} certificate for ${playerName} (with Coach Hernan Garcia & Coach ${profile?.full_name || ''}).`,
      });
    } catch (err) {
      toast({
        title: 'Certificate Download Failed',
        description: err.message || 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setDownloadingCert(null);
    }
  };

  // Structured programme request form
  const [inquiryClubName, setInquiryClubName] = useState('');
  const [inquiryCountryCity, setInquiryCountryCity] = useState('');
  const [inquiryTermName, setInquiryTermName] = useState('Term 1');
  const [inquirySeats, setInquirySeats] = useState('30');
  const [inquiryStartDate, setInquiryStartDate] = useState(() => {
    const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [inquiryWeeks, setInquiryWeeks] = useState('8');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [sendingInquiry, setSendingInquiry] = useState(false);

  const selectedClub = useMemo(
    () => clubs.find((c) => c.id === selectedClubId) || clubs[0] || null,
    [clubs, selectedClubId],
  );

  const calculatedEndDate = useMemo(() => {
    if (!inquiryStartDate || !inquiryWeeks) return null;
    const startMs = new Date(`${inquiryStartDate}T00:00:00Z`).getTime();
    if (Number.isNaN(startMs)) return null;
    return new Date(startMs + Number(inquiryWeeks) * 7 * 24 * 60 * 60 * 1000);
  }, [inquiryStartDate, inquiryWeeks]);

  const loadClubs = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data: clubRows, error } = await supabase
        .from('clubs')
        .select('*')
        .eq('coach_user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setClubs(clubRows || []);
      if (clubRows && clubRows.length > 0) {
        setSelectedClubId((prev) => prev || clubRows[0].id);
      }
    } catch (err) {
      console.error('Error loading coach clubs:', err);
      toast({
        title: 'Could not load club data',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClubs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    const loadRoster = async () => {
      if (!selectedClub || !selectedClub.active) {
        setStudents([]);
        setWeeklyLogCounts({});
        return;
      }

      try {
        const { data: studentRows, error: studentsError } = await supabase
          .from('profiles')
          .select('id, full_name, email, age, current_phase, completed_phases, medal_tier, superpower_level, initial_assessment_completed, created_at')
          .eq('club_id', selectedClub.id)
          .order('created_at', { ascending: false });

        if (studentsError) throw studentsError;
        setStudents(studentRows || []);

        const [{ data: invRows }, { data: agRows }] = await Promise.all([
          supabase
            .from('club_invoices')
            .select('*')
            .eq('club_id', selectedClub.id)
            .order('sent_at', { ascending: false }),
          supabase
            .from('club_agreements')
            .select('*')
            .eq('club_id', selectedClub.id)
            .order('signed_at', { ascending: false }),
        ]);
        setClubInvoices(invRows || []);
        setClubAgreements(agRows || []);
        setMouSignature((prev) => prev || profile?.full_name || '');

        const studentIds = (studentRows || []).map((s) => s.id);
        if (studentIds.length > 0) {
          const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
          const [{ data: logs }, { data: assessmentRows }] = await Promise.all([
            supabase
              .from('training_log_sets')
              .select('user_id, created_at')
              .in('user_id', studentIds)
              .gte('created_at', sevenDaysAgo),
            supabase
              .from('assessments')
              .select('user_id, phase, score')
              .in('user_id', studentIds),
          ]);

          const counts = {};
          for (const log of logs || []) {
            counts[log.user_id] = (counts[log.user_id] || 0) + 1;
          }
          setWeeklyLogCounts(counts);

          // Mirror CertificatesSection.jsx: certificates unlock per phase from `assessments`
          const byUser = {};
          for (const row of assessmentRows || []) {
            if (!byUser[row.user_id]) byUser[row.user_id] = [];
            byUser[row.user_id].push(row);
          }
          const certMap = {};
          for (const uid of Object.keys(byUser)) {
            const rows = byUser[uid];
            const phases = [...new Set(rows.map((r) => Number(r.phase)).filter((n) => [1, 2, 3].includes(n)))].sort();
            const levels = {};
            phases.forEach((p) => {
              levels[p] = calculateSuperpowerLevel(rows.filter((r) => Number(r.phase) === p));
            });
            certMap[uid] = { phases, levels };
          }
          setStudentCertPhases(certMap);
        } else {
          setWeeklyLogCounts({});
          setStudentCertPhases({});
        }
      } catch (err) {
        console.error('Error loading student roster:', err);
      }
    };

    loadRoster();
  }, [selectedClub]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        (s.full_name || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q),
    );
  }, [students, searchQuery]);

  const copyText = async (text, fieldKey, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldKey);
      toast({ title: 'Copied!', description: `${label} copied to clipboard.` });
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast({ title: 'Copy failed', description: 'Please copy manually.', variant: 'destructive' });
    }
  };

  const handleSignMou = async (e) => {
    e.preventDefault();
    if (!selectedClub) return;
    if (!mouAgreed) {
      toast({ title: 'Please tick the agreement checkbox first', variant: 'destructive' });
      return;
    }
    if (mouSignature.trim().length < 2) {
      toast({ title: 'Please type your full name to sign', variant: 'destructive' });
      return;
    }
    setSigningMou(true);
    try {
      const signedAtIso = new Date().toISOString();
      const { pdfBase64, mouText, isNz } = await generateSignedMouPdf({
        club: selectedClub,
        coachName: profile?.full_name || mouSignature.trim(),
        coachEmail: user?.email || '',
        typedSignature: mouSignature.trim(),
        coachTitle: mouTitle.trim() || 'Head Coach / Club Representative',
        signedAtIso,
      });

      const { data, error } = await supabase.functions.invoke('sign-club-mou', {
        body: {
          action: 'sign_mou',
          clubId: selectedClub.id,
          typedSignature: mouSignature.trim(),
          coachTitle: mouTitle.trim() || 'Head Coach / Club Representative',
          mouText,
          pdfBase64,
          isNz,
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message || 'Could not sign agreement.');

      // Update local state immediately so the Club Access Code & QR Poster unlock right away
      setClubs((prev) =>
        prev.map((c) =>
          c.id === selectedClub.id
            ? {
                ...c,
                mou_signed_at: data.mou_signed_at,
                mou_agreement_id: data.agreement?.id || c.mou_agreement_id,
                mou_pdf_path: data.mou_pdf_path,
              }
            : c,
        ),
      );
      if (data.agreement) {
        setClubAgreements((prev) => [data.agreement, ...prev]);
      }
      setMouAgreed(false);
      toast({
        title: 'Agreement Signed — Club Code Unlocked!',
        description: 'A signed PDF copy has been saved to your portal and emailed to you and Hugo.',
      });
    } catch (err) {
      toast({ title: 'Signing failed', description: err.message, variant: 'destructive' });
    } finally {
      setSigningMou(false);
    }
  };

  const handleDownloadMouPdf = async (agreementId, pdfPath) => {
    setDownloadingMouId(agreementId || pdfPath || 'active');
    try {
      const { data, error } = await supabase.functions.invoke('sign-club-mou', {
        body: { action: 'get_download_url', agreementId, pdfPath },
      });
      if (error || data?.error || !data?.url) {
        throw new Error(data?.error || error?.message || 'Could not open PDF.');
      }
      window.open(data.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast({ title: 'Download failed', description: err.message, variant: 'destructive' });
    } finally {
      setDownloadingMouId(null);
    }
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    if (!inquiryClubName.trim()) {
      toast({ title: 'Enter your club or programme name', variant: 'destructive' });
      return;
    }
    if (!inquiryStartDate) {
      toast({ title: 'Select your programme start date', variant: 'destructive' });
      return;
    }
    setSendingInquiry(true);
    try {
      const { data, error } = await supabase.functions.invoke('redeem-club-code', {
        body: {
          action: 'coach_inquiry',
          clubName: inquiryClubName.trim(),
          countryCity: inquiryCountryCity.trim(),
          termName: inquiryTermName.trim() || 'Term 1',
          estimatedSeats: Number(inquirySeats) || 20,
          termStartDate: inquiryStartDate,
          termWeeks: Number(inquiryWeeks) || 8,
          message: inquiryMessage.trim(),
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({
        title: 'Programme Request Submitted!',
        description: 'We received your details and will email you shortly to confirm pricing and activate your Club Code.',
      });
      if (data?.club) {
        setClubs((prev) => [data.club, ...prev]);
        setSelectedClubId(data.club.id);
      } else {
        await loadClubs();
      }
    } catch (err) {
      toast({
        title: 'Could not submit request',
        description: err.message,
        variant: 'destructive',
      });
    } finally {
      setSendingInquiry(false);
    }
  };

  const inviteUrl = selectedClub
    ? `https://athleticheroes.app/join/${selectedClub.access_code}`
    : '';

  useEffect(() => {
    if (!inviteUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(inviteUrl, { width: 420, margin: 2 })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [inviteUrl]);

  if (!isCoach && !isAdmin) {
    return (
      <div className="container max-w-4xl mx-auto py-12 px-4 text-center">
        <Card>
          <CardHeader>
            <CardTitle>Coach Portal</CardTitle>
            <CardDescription>This area is available to Athletic Heroes Partner Coaches.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-10 w-10 animate-spin text-ah-magenta" />
      </div>
    );
  }

  const parentBlurb = selectedClub
    ? `Hi parents! As part of our ${selectedClub.name} coaching programme (${selectedClub.term_name || 'this term'}), your child gets full access to Athletic Heroes — our youth tennis athletic development app. Sign up free with our club link (no credit card needed): ${inviteUrl} or enter club code ${selectedClub.access_code} on the Subscription page.`
    : '';

  const seatsUsed = students.length;
  const committedSeats = selectedClub?.committed_seats || 0;
  const isOverSeats = selectedClub && seatsUsed > committedSeats;
  const formatDate = (d) =>
    d
      ? new Date(d).toLocaleDateString('en-NZ', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '—';

  const activeThisWeek = students.filter((s) => (weeklyLogCounts[s.id] || 0) > 0).length;
  const daysRemaining = selectedClub?.term_end_date
    ? Math.ceil((new Date(selectedClub.term_end_date).getTime() - Date.now()) / (24 * 60 * 60 * 1000))
    : null;
  const isTermExpired = daysRemaining !== null && daysRemaining <= 0;
  const isTermEndingSoon = daysRemaining !== null && daysRemaining > 0 && daysRemaining <= 14;

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ah-slate flex items-center gap-2">
            <Users className="h-7 w-7 text-ah-magenta" />
            Coach Portal
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Welcome, {profile?.full_name || user?.email}. Manage your club programme and track student progress.
          </p>
        </div>
        {clubs.length > 1 && (
          <select
            value={selectedClub?.id || ''}
            onChange={(e) => setSelectedClubId(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm bg-white"
          >
            {clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.term_name || 'Term'} ({c.active ? 'Active' : 'Pending'})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* STATE 1: NO CLUB YET — Show 4-Step Guide + Structured Request Form */}
      {!selectedClub ? (
        <div className="space-y-6">
          <Card className="bg-slate-50/80 border-slate-200">
            <CardHeader className="pb-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ah-magenta mb-1">
                <Sparkles className="h-4 w-4" />
                How the Partner Coach Programme Works
              </div>
              <CardTitle className="text-xl sm:text-2xl">
                Add Athletic Heroes to Your Coaching Programme in 4 Simple Steps
              </CardTitle>
              <CardDescription>
                You already have full free Coach access to explore all 3 phases. When you’re ready to roll it out to your students, here is how it works:
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {HOW_IT_WORKS_STEPS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-ah-magenta text-white text-xs font-bold">
                          {item.step}
                        </span>
                        <Icon className="h-5 w-5 text-ah-slate/60" />
                      </div>
                      <h3 className="font-semibold text-sm text-ah-slate pt-1">{item.title}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">What You’ll Unlock in Your Coach Portal Once Approved</CardTitle>
              <CardDescription>
                Everything you need to track student effort, celebrate milestones, and award certificates at your club events:
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {COACH_BENEFITS.map((b) => {
                  const Icon = b.icon;
                  return (
                    <div key={b.title} className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <div className="p-2 rounded-lg bg-ah-magenta/10 text-ah-magenta shrink-0">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm text-ah-slate">{b.title}</h4>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{b.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="border-2 border-ah-magenta/20 shadow-md">
            <CardHeader>
              <CardTitle className="text-xl">Submit Your Programme Details</CardTitle>
              <CardDescription>
                Fill in your term dates and student numbers below. We’ll follow up by email to confirm your per-student fee and activate your Club Access Code.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleInquirySubmit} className="space-y-4 max-w-2xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Club / Programme Name *</label>
                    <Input
                      placeholder="e.g. SEED Tennis Te Atatu"
                      value={inquiryClubName}
                      onChange={(e) => setInquiryClubName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">City &amp; Country *</label>
                    <Input
                      placeholder="e.g. Auckland, New Zealand"
                      value={inquiryCountryCity}
                      onChange={(e) => setInquiryCountryCity(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Term / Programme Label</label>
                    <Input
                      placeholder="e.g. Term 1 2027"
                      value={inquiryTermName}
                      onChange={(e) => setInquiryTermName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Programme Start Date *</label>
                    <Input
                      type="date"
                      value={inquiryStartDate}
                      onChange={(e) => setInquiryStartDate(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Duration (Weeks) *</label>
                    <select
                      value={inquiryWeeks}
                      onChange={(e) => setInquiryWeeks(e.target.value)}
                      className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="6">6 weeks</option>
                      <option value="8">8 weeks</option>
                      <option value="9">9 weeks</option>
                      <option value="10">10 weeks</option>
                      <option value="12">12 weeks</option>
                      <option value="16">16 weeks</option>
                      <option value="26">26 weeks (6 months)</option>
                      <option value="52">52 weeks (Full year)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Estimated Number of Students *</label>
                    <Input
                      type="number"
                      min="5"
                      placeholder="e.g. 30"
                      value={inquirySeats}
                      onChange={(e) => setInquirySeats(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Student Access End Date (auto-calculated)</label>
                    <div className="h-10 rounded-md border bg-slate-50 px-3 flex items-center text-sm font-medium text-ah-slate">
                      {calculatedEndDate ? formatDate(calculatedEndDate) : 'Select a start date'}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Additional Notes / Questions (optional)</label>
                  <Input
                    placeholder="e.g. Age groups, preferred fee structure, or any questions"
                    value={inquiryMessage}
                    onChange={(e) => setInquiryMessage(e.target.value)}
                  />
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-muted-foreground leading-relaxed">
                  <strong className="text-ah-slate">Term-by-Term Partnership — No Long-Term Lock-In:</strong> We partner with you one term at a time. No payment is taken today — once we agree on your club’s per-student rate and activate your code, we’ll send one simple Stripe invoice <strong>2 weeks after your term starts</strong> so you have time to collect fees from parents first. Before each new term, we’ll remind you so you can update your roster, automatically renew continuing students, and receive a fresh Club Code for new signups.
                </div>

                <Button type="submit" disabled={sendingInquiry} className="w-full sm:w-auto">
                  {sendingInquiry ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-2 h-4 w-4" />
                  )}
                  Submit Programme Request
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : !selectedClub.active ? (
        /* STATE 2: CLUB SUBMITTED & PENDING APPROVAL */
        <Card className="border-2 border-amber-200 bg-amber-50/40 shadow-sm">
          <CardHeader>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700 mb-1">
              <Clock className="h-4 w-4" />
              Pending Approval
            </div>
            <CardTitle className="text-2xl text-ah-slate">
              Programme Request Received for {selectedClub.name}
            </CardTitle>
            <CardDescription className="text-sm">
              We’ve received your programme details and will email you shortly to confirm your per-student rate and activate your Club Access Code. Once approved, your invite link and student roster will appear right here!
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 bg-white rounded-xl border p-4 text-sm">
              <div>
                <div className="text-xs text-muted-foreground">Club / Programme</div>
                <div className="font-semibold text-ah-slate mt-0.5">{selectedClub.name}</div>
                {selectedClub.country_city && (
                  <div className="text-xs text-muted-foreground">{selectedClub.country_city}</div>
                )}
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Term &amp; Duration</div>
                <div className="font-semibold text-ah-slate mt-0.5">
                  {selectedClub.term_name || 'Term 1'} ({selectedClub.term_weeks || '—'} weeks)
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Programme Dates</div>
                <div className="font-semibold text-ah-slate mt-0.5">
                  {formatDate(selectedClub.term_start_date)} → {formatDate(selectedClub.term_end_date)}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Estimated Students</div>
                <div className="font-semibold text-ah-slate mt-0.5">{selectedClub.committed_seats} students</div>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        /* STATE 3: ACTIVE CLUB DASHBOARD + STUDENT ROSTER */
        <>
          {(isTermExpired || isTermEndingSoon) && (
            <Card className={`border-2 ${isTermExpired ? 'border-red-300 bg-red-50/70' : 'border-amber-300 bg-amber-50/70'}`}>
              <CardContent className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <div className={`text-sm font-bold flex items-center gap-2 ${isTermExpired ? 'text-red-800' : 'text-amber-900'}`}>
                    <AlertTriangle className="h-4 w-4" />
                    {isTermExpired
                      ? `Your ${selectedClub.term_name || 'current'} term expired on ${formatDate(selectedClub.term_end_date)}`
                      : `Your ${selectedClub.term_name || 'current'} term ends in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'} (${formatDate(selectedClub.term_end_date)})`}
                  </div>
                  <p className={`text-xs ${isTermExpired ? 'text-red-700' : 'text-amber-800'}`}>
                    Remove any students below who aren’t continuing next term to free up seats, then request your next term renewal so active students keep uninterrupted access.
                  </p>
                </div>
                <Button onClick={handleOpenRenewalModal} className="shrink-0">
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Renew for Next Term
                </Button>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Club &amp; Term</CardDescription>
                <CardTitle className="text-lg">{selectedClub.name}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-2">
                <Badge>{selectedClub.term_name || 'Current Term'}</Badge>
                {selectedClub.term_weeks && (
                  <span className="text-xs text-muted-foreground">{selectedClub.term_weeks} weeks</span>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Seats Used / Committed</CardDescription>
                <CardTitle className={`text-2xl flex items-center gap-2 ${isOverSeats ? 'text-amber-600' : ''}`}>
                  {seatsUsed} / {committedSeats}
                  {isOverSeats && <AlertTriangle className="h-5 w-5 text-amber-500" />}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {isOverSeats
                  ? `${seatsUsed - committedSeats} extra seat(s) above committed`
                  : `${Math.max(0, committedSeats - seatsUsed)} seats remaining`}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Active This Week</CardDescription>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <Dumbbell className="h-5 w-5 text-ah-magenta" />
                  {activeThisWeek}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Students with logged training in last 7 days
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Term Access Ends</CardDescription>
                <CardTitle className={`text-lg flex items-center gap-2 ${isTermExpired ? 'text-red-600' : isTermEndingSoon ? 'text-amber-600' : ''}`}>
                  <Calendar className="h-5 w-5 text-primary" />
                  {formatDate(selectedClub.term_end_date)}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {isTermExpired
                    ? 'Expired'
                    : daysRemaining !== null
                      ? `${daysRemaining} days left`
                      : 'Active'}
                </span>
                <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={handleOpenRenewalModal}>
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Renew
                </Button>
              </CardContent>
            </Card>
          </div>

          {!selectedClub.mou_signed_at ? (
            <Card className="border-2 border-ah-magenta/40 bg-white shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ah-magenta">
                  <FileText className="h-4 w-4" />
                  Final Step Before Launching Your Squad
                </div>
                <CardTitle className="text-xl">
                  Review &amp; Sign Partner Club Agreement (MOU) — {selectedClub.term_name || 'Current Term'}
                </CardTitle>
                <CardDescription>
                  Please review and electronically sign your term agreement below. As soon as you sign, your unique Club Access Code, invite link, and printable QR poster unlock immediately, and a PDF copy is saved here for your records.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {(() => {
                  const mouInfo = buildClubMouSections(
                    selectedClub,
                    profile?.full_name || user?.email,
                    user?.email || '',
                  );
                  return (
                    <div className="max-h-72 overflow-y-auto rounded-xl border bg-slate-50 p-4 space-y-3 text-sm text-slate-700 leading-relaxed">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b text-xs font-semibold text-ah-slate">
                        <span>Club: {selectedClub.name}</span>
                        <span>Term: {mouInfo.termName} ({mouInfo.startLabel} – {mouInfo.endLabel})</span>
                        <span className="text-ah-magenta">
                          Min: {mouInfo.seats} students × ${mouInfo.rate.toFixed(2)} {mouInfo.currency}{' '}
                          {mouInfo.isNz ? '+ 15% GST' : '(0% export GST)'}
                        </span>
                      </div>
                      {mouInfo.sections.map((sec) => (
                        <div key={sec.heading}>
                          <h4 className="font-bold text-ah-slate text-xs uppercase tracking-wide mb-1">
                            {sec.heading}
                          </h4>
                          <p className="text-xs text-slate-600">{sec.body}</p>
                        </div>
                      ))}
                    </div>
                  );
                })()}

                <form onSubmit={handleSignMou} className="space-y-4 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ah-slate mb-1">
                        Your Full Name (Electronic Signature) *
                      </label>
                      <Input
                        value={mouSignature}
                        onChange={(e) => setMouSignature(e.target.value)}
                        placeholder="e.g. Alex Coach"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ah-slate mb-1">
                        Role / Title *
                      </label>
                      <Input
                        value={mouTitle}
                        onChange={(e) => setMouTitle(e.target.value)}
                        placeholder="e.g. Head Coach / Club Director"
                        required
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <input
                      type="checkbox"
                      checked={mouAgreed}
                      onChange={(e) => setMouAgreed(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-ah-magenta rounded"
                    />
                    <span className="text-xs text-slate-700 leading-relaxed">
                      I confirm I am authorized to accept this Partner Club Memorandum of Understanding on behalf of{' '}
                      <strong>{selectedClub.name}</strong>, including the minimum student commitment, invoicing terms, and injury/liability waiver above.
                    </span>
                  </label>

                  <Button type="submit" size="lg" disabled={signingMou || !mouAgreed} className="w-full sm:w-auto">
                    {signingMou ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating Signed PDF &amp; Unlocking...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="mr-2 h-4 w-4" />
                        Sign Agreement &amp; Unlock Club Code
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : (
          <Card className="bg-slate-50 border-slate-200">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Share2 className="h-5 w-5 text-ah-magenta" />
                  Invite Your Students (No Credit Card Required)
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge className="bg-green-100 text-green-800 border-green-200 hover:bg-green-100">
                    <ShieldCheck className="h-3.5 w-3.5 mr-1" />
                    MOU Signed {formatDate(selectedClub.mou_signed_at)}
                  </Badge>
                  {selectedClub.mou_pdf_path && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      disabled={downloadingMouId === (selectedClub.mou_agreement_id || selectedClub.mou_pdf_path)}
                      onClick={() => handleDownloadMouPdf(selectedClub.mou_agreement_id, selectedClub.mou_pdf_path)}
                    >
                      {downloadingMouId === (selectedClub.mou_agreement_id || selectedClub.mou_pdf_path) ? (
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                      ) : (
                        <Download className="h-3 w-3 mr-1" />
                      )}
                      Signed MOU (PDF)
                    </Button>
                  )}
                </div>
              </div>
              <CardDescription>
                Share your club code, invite link, or printable QR poster with parents so their child unlocks Athletic Heroes for the term. Each new term gets a fresh code &amp; QR poster for new students — returning students stay unlocked automatically!
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2 bg-white border rounded-lg px-4 py-2 font-mono font-bold text-lg tracking-wider text-ah-slate">
                  {selectedClub.access_code}
                </div>
                <Button
                  variant="outline"
                  onClick={() => copyText(selectedClub.access_code, 'code', 'Club code')}
                >
                  {copiedField === 'code' ? <Check className="mr-2 h-4 w-4 text-green-600" /> : <Copy className="mr-2 h-4 w-4" />}
                  Copy Code
                </Button>
                <Button
                  variant="default"
                  onClick={() => copyText(inviteUrl, 'link', 'Direct invite link')}
                >
                  {copiedField === 'link' ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                  Copy Invite Link
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => copyText(parentBlurb, 'blurb', 'Parent WhatsApp/Email message')}
                >
                  {copiedField === 'blurb' ? <Check className="mr-2 h-4 w-4 text-green-600" /> : <Copy className="mr-2 h-4 w-4" />}
                  Copy Parent Message
                </Button>
                <Button
                  variant="outline"
                  disabled={downloadingQr || !qrDataUrl}
                  onClick={handleDownloadQrPoster}
                >
                  {downloadingQr ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <QrCode className="mr-2 h-4 w-4 text-ah-magenta" />}
                  Download QR Poster
                </Button>
                <Button
                  variant="outline"
                  disabled={downloadingCert === 'sample-1'}
                  onClick={() =>
                    handlePrintStudentCertificate(
                      { id: 'sample', full_name: students[0]?.full_name || 'Sample Athlete', medal_tier: students[0]?.medal_tier || 'Silver' },
                      1,
                    )
                  }
                >
                  {downloadingCert === 'sample-1' ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Printer className="mr-2 h-4 w-4" />
                  )}
                  Preview Certificate
                </Button>
              </div>
              {qrDataUrl && (
                <div className="shrink-0 bg-white border rounded-xl p-2 text-center shadow-sm">
                  <img src={qrDataUrl} alt={`QR Code for ${selectedClub.access_code}`} className="w-24 h-24 mx-auto" />
                  <span className="block text-[10px] font-semibold text-muted-foreground mt-1">
                    {selectedClub.term_name || 'Term'} QR
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
          )}

          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle>Student Roster ({students.length})</CardTitle>
                <CardDescription>All students enrolled under {selectedClub.name}</CardDescription>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative w-full sm:w-60">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search student or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                {students.length > 0 && (
                  <Button variant="outline" size="sm" onClick={handleExportRosterCsv} className="shrink-0">
                    <Download className="mr-1.5 h-4 w-4" />
                    Export CSV
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600 leading-relaxed">
                <strong className="text-ah-slate">How next-term renewal works:</strong> Before your next term starts, use the red remove icon (<UserMinus className="inline h-3.5 w-3.5 text-red-600 mx-0.5" />) next to any student who isn’t continuing to free up seats. Every student you keep on your roster <strong>stays unlocked automatically</strong> once renewed, and you’ll receive a <strong>fresh Club Code</strong> for new students so old codes can’t be shared.
              </div>
              {filteredStudents.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  {students.length === 0
                    ? `No students have joined yet. Share code ${selectedClub.access_code} with your parents to get started!`
                    : 'No students match your search.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="py-3 pr-4">Student</th>
                        <th className="py-3 px-3">Age</th>
                        <th className="py-3 px-3">Assessment</th>
                        <th className="py-3 px-3">Phase</th>
                        <th className="py-3 px-3">Medal</th>
                        <th className="py-3 px-3">Logs (7d)</th>
                        <th className="py-3 px-3">Certificates</th>
                        <th className="py-3 pl-3 text-right">Metrics</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {filteredStudents.map((s) => {
                        const completed = studentCertPhases[s.id]?.phases || [];
                        return (
                        <tr key={s.id} className="hover:bg-slate-50/70">
                          <td className="py-3 pr-4">
                            <div className="font-medium text-ah-slate">{s.full_name || 'Unnamed Athlete'}</div>
                            <div className="text-xs text-muted-foreground">{s.email || '—'}</div>
                          </td>
                          <td className="py-3 px-3">{s.age ?? '—'}</td>
                          <td className="py-3 px-3">
                            <Badge variant={s.initial_assessment_completed ? 'default' : 'outline'}>
                              {s.initial_assessment_completed ? 'Completed' : 'Pending'}
                            </Badge>
                          </td>
                          <td className="py-3 px-3">Phase {s.current_phase || 1}</td>
                          <td className="py-3 px-3">
                            <span className="inline-flex items-center gap-1">
                              <Award className="h-3.5 w-3.5 text-amber-500" />
                              {s.medal_tier || 'Bronze'}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-medium">
                            {weeklyLogCounts[s.id] || 0}
                          </td>
                          <td className="py-3 px-3">
                            {completed.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {completed.map((phaseNum) => {
                                  const key = `${s.id}-${phaseNum}`;
                                  return (
                                    <Button
                                      key={phaseNum}
                                      size="sm"
                                      variant="outline"
                                      className="h-7 px-2 text-xs"
                                      disabled={downloadingCert === key}
                                      onClick={() => handlePrintStudentCertificate(s, phaseNum)}
                                    >
                                      {downloadingCert === key ? (
                                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                      ) : (
                                        <Printer className="h-3 w-3 mr-1" />
                                      )}
                                      P{phaseNum}
                                    </Button>
                                  );
                                })}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">None yet</span>
                            )}
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="secondary"
                                className="h-7 px-2.5 text-xs"
                                onClick={() => handleOpenStudentProgress(s)}
                              >
                                <BarChart3 className="h-3.5 w-3.5 mr-1" />
                                Progress
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                                title="Remove student from club to free up a seat"
                                onClick={() => setStudentToRemove(s)}
                              >
                                <UserMinus className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Club Invoices & Agreements */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Receipt className="h-5 w-5 text-ah-magenta" />
                Invoices &amp; Signed Agreements
              </CardTitle>
              <CardDescription>
                View and pay your Athletic Heroes term invoices online, download receipts/PDFs, and access your signed Partner Club MOUs anytime.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Invoices Table */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2.5">
                  Term Invoices ({clubInvoices.length})
                </h4>
                {clubInvoices.length === 0 ? (
                  <p className="text-sm text-muted-foreground rounded-lg border bg-slate-50 px-4 py-3">
                    No invoices issued yet. Stripe invoices are sent approximately 2 weeks after your term starts.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 border-b text-xs uppercase text-muted-foreground">
                        <tr>
                          <th className="py-2.5 px-3 text-left">Term</th>
                          <th className="py-2.5 px-3 text-left">Issued</th>
                          <th className="py-2.5 px-3 text-left">Students</th>
                          <th className="py-2.5 px-3 text-left">Total</th>
                          <th className="py-2.5 px-3 text-left">Status</th>
                          <th className="py-2.5 px-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {clubInvoices.map((inv) => {
                          const status = String(inv.status || 'open').toLowerCase();
                          const isPaid = status === 'paid';
                          const isOpen = status === 'open';
                          return (
                            <tr key={inv.id} className="hover:bg-slate-50/60">
                              <td className="py-2.5 px-3 font-medium text-ah-slate">
                                {inv.term_name || 'Term Invoice'}
                              </td>
                              <td className="py-2.5 px-3 text-muted-foreground">
                                {formatDate(inv.sent_at)}
                              </td>
                              <td className="py-2.5 px-3">
                                {inv.seats_billed ?? '—'}
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-ah-slate">
                                ${Number(inv.total_amount || 0).toFixed(2)}{' '}
                                {String(inv.currency || 'NZD').toUpperCase()}
                              </td>
                              <td className="py-2.5 px-3">
                                {isPaid ? (
                                  <Badge className="bg-green-100 text-green-800 border-green-200 hover:bg-green-100">
                                    Paid{inv.paid_at ? ` • ${formatDate(inv.paid_at)}` : ''}
                                  </Badge>
                                ) : isOpen ? (
                                  <Badge className="bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100">
                                    Payment Due
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-muted-foreground">
                                    {status.toUpperCase()}
                                  </Badge>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                {inv.hosted_invoice_url ? (
                                  <Button
                                    size="sm"
                                    variant={isOpen ? 'default' : 'outline'}
                                    asChild
                                    className="h-7 text-xs"
                                  >
                                    <a href={inv.hosted_invoice_url} target="_blank" rel="noopener noreferrer">
                                      <ExternalLink className="h-3 w-3 mr-1" />
                                      {isOpen ? 'Pay Online' : 'View / PDF'}
                                    </a>
                                  </Button>
                                ) : (
                                  <span className="text-xs text-muted-foreground">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Signed MOUs Archive */}
              {clubAgreements.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2.5">
                    Signed Partner Club Agreements ({clubAgreements.length})
                  </h4>
                  <div className="space-y-2">
                    {clubAgreements.map((ag) => (
                      <div
                        key={ag.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-slate-50 px-3.5 py-2.5 text-sm"
                      >
                        <div>
                          <div className="font-semibold text-ah-slate">
                            {ag.term_name || 'Term Agreement'} — Signed by {ag.typed_signature}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Signed {formatDate(ag.signed_at)} &bull; Min {ag.committed_seats} students @ $
                            {Number(ag.price_per_seat || 0).toFixed(2)} {String(ag.currency || 'NZD').toUpperCase()}
                          </div>
                        </div>
                        {ag.pdf_path && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            disabled={downloadingMouId === ag.id}
                            onClick={() => handleDownloadMouPdf(ag.id, ag.pdf_path)}
                          >
                            {downloadingMouId === ag.id ? (
                              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                            ) : (
                              <Download className="h-3 w-3 mr-1" />
                            )}
                            Download PDF
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Student Live Progress Modal */}
      <Dialog open={!!selectedStudent} onOpenChange={(open) => !open && setSelectedStudent(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <BarChart3 className="h-5 w-5 text-ah-magenta" />
              {selectedStudent?.full_name || 'Athlete'} — Live Progress
            </DialogTitle>
            <DialogDescription>
              Age {selectedStudent?.age ?? '—'} &bull; Phase {selectedStudent?.current_phase || 1} &bull; Medal Tier: <strong>{selectedStudent?.medal_tier || 'Bronze'}</strong>
            </DialogDescription>
          </DialogHeader>

          {studentMetricsLoading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-ah-magenta" />
            </div>
          ) : (
            <div className="space-y-6 pt-2">
              {/* 5 Ability Scores */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  5 Ability Scores
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {[
                    { key: 'Strength', icon: Dumbbell },
                    { key: 'Speed', icon: Zap },
                    { key: 'Suppleness', icon: Activity },
                    { key: 'Skill', icon: Target },
                    { key: 'Stamina', icon: Heart },
                  ].map(({ key, icon: Icon }) => {
                    const val = studentAbilities[key];
                    return (
                      <div key={key} className="rounded-xl border bg-slate-50 p-3 text-center">
                        <Icon className="h-4 w-4 text-ah-magenta mx-auto mb-1" />
                        <div className="text-[11px] font-semibold uppercase text-muted-foreground">{key}</div>
                        <div className="text-lg font-bold text-ah-slate mt-0.5">
                          {val !== undefined && val !== null ? Number(val).toFixed(1) : 'N/A'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Phase Progress (W1–W8) & Weekly Goals */}
              {(() => {
                const completedWeeks = new Set(
                  studentWeeklyGoals.filter((g) => g.completed).map((g) => g.week_number),
                );
                const latestWeek = studentWeeklyGoals.length
                  ? Math.max(...studentWeeklyGoals.map((g) => g.week_number || 1))
                  : 1;
                const currentGoals = studentWeeklyGoals.filter((g) => g.week_number === latestWeek);
                const findGoal = (type) => currentGoals.find((g) => g.goal_type === type);
                const gTrain = findGoal('train_days') || findGoal('train_2_days');
                const gExtra = findGoal('extra_drills') || findGoal('extra_work');
                const gPb = findGoal('personal_best');

                return (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-bold uppercase tracking-wider text-muted-foreground">
                          Phase Progress
                        </span>
                        <span className="font-semibold text-ah-slate">{completedWeeks.size} / 8 Weeks</span>
                      </div>
                      <div className="grid grid-cols-8 gap-1.5">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
                          <div key={w} className="text-center">
                            <div
                              className={`h-2.5 rounded-full ${
                                completedWeeks.has(w)
                                  ? 'bg-ah-magenta'
                                  : w === latestWeek
                                    ? 'bg-amber-300 border border-ah-magenta'
                                    : 'bg-slate-200'
                              }`}
                            />
                            <span className="text-[10px] text-muted-foreground">W{w}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                        Current Week Goals (Week {latestWeek})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="rounded-lg border p-3 bg-white flex items-center justify-between text-sm">
                          <span>Train 2 Days</span>
                          <span className="font-bold">{gTrain?.current_progress ?? 0}/{gTrain?.target_value ?? 2}</span>
                        </div>
                        <div className="rounded-lg border p-3 bg-white flex items-center justify-between text-sm">
                          <span>Extra Work</span>
                          <span className="font-bold">{gExtra?.current_progress ?? 0}/{gExtra?.target_value ?? 2}</span>
                        </div>
                        <div className="rounded-lg border p-3 bg-white flex items-center justify-between text-sm">
                          <span>Personal Best</span>
                          <span className="font-bold">{gPb?.current_progress ?? 0}/{gPb?.target_value ?? 1}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Co-Branded Certificates */}
              {selectedStudent && (
                <div className="border-t pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="text-xs text-muted-foreground">
                    Co-branded certificates include <strong>Coach Hernan Garcia</strong> &amp; <strong>Coach {profile?.full_name}</strong> ({selectedClub?.name}).
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(studentCertPhases[selectedStudent.id]?.phases || []).length > 0 ? (
                      (studentCertPhases[selectedStudent.id]?.phases || []).map((phaseNum) => (
                        <Button
                          key={phaseNum}
                          size="sm"
                          onClick={() => handlePrintStudentCertificate(selectedStudent, phaseNum)}
                          disabled={downloadingCert === `${selectedStudent.id}-${phaseNum}`}
                        >
                          <Printer className="h-3.5 w-3.5 mr-1.5" />
                          Print Phase {phaseNum}
                        </Button>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground italic">No phase certificates earned yet</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Remove Student Confirmation Modal */}
      <Dialog open={!!studentToRemove} onOpenChange={(open) => !open && setStudentToRemove(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Remove Student from {selectedClub?.name}?</DialogTitle>
            <DialogDescription>
              Removing <strong>{studentToRemove?.full_name || studentToRemove?.email}</strong> will immediately end their club-sponsored access and free up <strong>1 seat</strong> for a new or returning student next term. Their training history stays saved if they ever rejoin.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setStudentToRemove(null)} disabled={removingStudent}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmRemoveStudent} disabled={removingStudent}>
              {removingStudent && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Remove &amp; Free Seat
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Next Term Renewal Modal */}
      <Dialog open={renewalModalOpen} onOpenChange={setRenewalModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-ah-magenta" />
              Renew {selectedClub?.name} for Next Term
            </DialogTitle>
            <DialogDescription>
              Submit your next term dates and updated student count. All remaining students on your roster will automatically stay unlocked once extended, and we’ll invoice 2 weeks after the new term starts.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitRenewal} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Next Term Name</label>
                <Input value={renewTermName} onChange={(e) => setRenewTermName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Estimated Students</label>
                <Input type="number" min="5" value={renewSeats} onChange={(e) => setRenewSeats(e.target.value)} required />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Next Term Start Date</label>
                <Input type="date" value={renewStartDate} onChange={(e) => setRenewStartDate(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Duration (Weeks)</label>
                <select
                  value={renewWeeks}
                  onChange={(e) => setRenewWeeks(e.target.value)}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="6">6 weeks</option>
                  <option value="8">8 weeks</option>
                  <option value="9">9 weeks</option>
                  <option value="10">10 weeks</option>
                  <option value="12">12 weeks</option>
                  <option value="16">16 weeks</option>
                  <option value="26">26 weeks</option>
                  <option value="52">52 weeks</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Notes (optional)</label>
              <Input
                placeholder="Any changes for next term"
                value={renewNotes}
                onChange={(e) => setRenewNotes(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setRenewalModalOpen(false)} disabled={sendingRenewal}>
                Cancel
              </Button>
              <Button type="submit" disabled={sendingRenewal}>
                {sendingRenewal && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Send Renewal Request
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CoachPortal;
