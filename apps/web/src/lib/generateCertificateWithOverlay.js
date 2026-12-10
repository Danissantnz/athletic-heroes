import { supabase } from '@/lib/customSupabaseClient';

/**
 * Shared configuration object for consistent text rendering and positioning.
 * Values are adjusted to fit the JPEG template designs.
 */
export const CERT_CONFIG = {
  textXOffset: 450,
  nameYOffset: -50,
  levelYSpacing: 150,
  dateXRatio: 0.75,
  dateYRatio: 0.85,
  nameFont: 'bold 120px Arial',
  nameColor: '#1a1a1a',
  tierFont: 'italic bold 80px Arial',
  dateFont: '40px Arial',
  dateColor: '#1a1a1a'
};

const getTierColor = (tier) => {
  switch (tier) {
    case 'Gold': return '#FFD700';
    case 'Silver': return '#C0C0C0';
    case 'Bronze': return '#CD7F32';
    case 'Diamond': return '#b9f2ff';
    case 'Platinum': return '#e5e4e2';
    default: return '#4a4a4a';
  }
};

const getPhaseTitle = (phase) => {
  switch (phase) {
    case 1: return 'Phase 1 - Harnessing Power';
    case 2: return 'Phase 2 - Controlling Power';
    case 3: return 'Phase 3 - Unleashing Power';
    default: return `Phase ${phase}`;
  }
};

/**
 * Fallback generator when the template image fails to load.
 */
const drawFallbackCertificate = (playerName, tier, dateText, phase, resolve, reject, filename) => {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2000;
    canvas.height = 1414;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Outer Border
    ctx.strokeStyle = '#1a202c';
    ctx.lineWidth = 20;
    ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);
    
    // Inner Border
    ctx.strokeStyle = '#d69e2e';
    ctx.lineWidth = 6;
    ctx.strokeRect(70, 70, canvas.width - 140, canvas.height - 140);

    // Common alignment
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title
    ctx.fillStyle = '#1a202c';
    ctx.font = 'bold 80px serif';
    ctx.fillText('CERTIFICATE OF COMPLETION', canvas.width / 2, 250);

    // Subtitle
    ctx.font = '40px sans-serif';
    ctx.fillStyle = '#4a5568';
    ctx.fillText('This is to certify that', canvas.width / 2, 400);

    // Player Name
    ctx.font = 'bold 110px serif';
    ctx.fillStyle = '#2b6cb0';
    ctx.fillText(playerName?.toUpperCase() || 'ATHLETIC HERO', canvas.width / 2, 550);

    // Achievement Text
    ctx.font = '40px sans-serif';
    ctx.fillStyle = '#4a5568';
    ctx.fillText('has successfully completed', canvas.width / 2, 700);

    // Phase Text (Only in fallback since blank background has no text)
    ctx.font = 'bold 60px sans-serif';
    ctx.fillStyle = '#1a202c';
    ctx.fillText(getPhaseTitle(phase), canvas.width / 2, 820);

    // Tier Text
    if (tier) {
      ctx.font = 'italic bold 55px sans-serif';
      ctx.fillStyle = getTierColor(tier);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.5;
      ctx.fillText(`${tier} Tier Achieved`, canvas.width / 2, 950);
      ctx.strokeText(`${tier} Tier Achieved`, canvas.width / 2, 950);
    }

    // Footer elements (Date only, signature removed)
    ctx.fillStyle = '#1a202c';
    ctx.font = '40px sans-serif';
    ctx.fillText('Date', canvas.width / 2, 1200);
    ctx.font = 'italic 40px serif';
    ctx.fillText(dateText || new Date().toLocaleDateString(), canvas.width / 2, 1120);
    
    ctx.beginPath();
    ctx.moveTo((canvas.width / 2) - 200, 1150);
    ctx.lineTo((canvas.width / 2) + 200, 1150);
    ctx.lineWidth = 2;
    ctx.stroke();

    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to create fallback image blob'));
        return;
      }
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      resolve();
    }, 'image/jpeg', 0.95);
  } catch (err) {
    reject(err);
  }
};

const drawCertificate = (img, playerName, tier, dateText, resolve, reject, filename, coachInfo = null) => {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');

    // Draw the template background (contains the pre-designed Phase text and Signature)
    ctx.drawImage(img, 0, 0);

    // Common alignment
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Calculate positions based on shared config
    const textX = (canvas.width / 2) + CERT_CONFIG.textXOffset;
    const nameY = (canvas.height / 2) + CERT_CONFIG.nameYOffset;

    // 1. Draw Player Name
    ctx.font = CERT_CONFIG.nameFont;
    ctx.fillStyle = CERT_CONFIG.nameColor;
    ctx.fillText(playerName?.toUpperCase() || 'ATHLETIC HERO', textX, nameY);

    // 2. Draw Superpower Level (Tier)
    if (tier) {
      ctx.font = CERT_CONFIG.tierFont;
      ctx.fillStyle = getTierColor(tier);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;

      const levelY = nameY + CERT_CONFIG.levelYSpacing;
      // Append "Tier" if not already present
      const tierText = tier.toLowerCase().includes('tier') ? tier : `${tier} Tier`;
      ctx.fillText(tierText, textX, levelY);
      ctx.strokeText(tierText, textX, levelY);
    }

    // 3. Draw Date
    if (dateText) {
      ctx.font = CERT_CONFIG.dateFont;
      ctx.fillStyle = CERT_CONFIG.dateColor;
      ctx.textAlign = 'center';
      const dateX = canvas.width * CERT_CONFIG.dateXRatio;
      const dateY = canvas.height * CERT_CONFIG.dateYRatio;
      ctx.fillText(dateText, dateX, dateY);
    }

    // 4. Draw Club Coach Name under "Coach Hernan Garcia" (for club-enrolled students)
    if (coachInfo?.coachName) {
      const cleanCoach = coachInfo.coachName.trim();
      const label = /^coach\s+/i.test(cleanCoach) ? cleanCoach : `Coach ${cleanCoach}`;
      const coachX = canvas.width * 0.472;
      const coachY = canvas.height * 0.855;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `bold ${Math.round(canvas.height * 0.032)}px Arial`;
      ctx.fillStyle = '#333333';
      ctx.fillText(label, coachX, coachY);

      if (coachInfo.clubName) {
        ctx.font = `${Math.round(canvas.height * 0.021)}px Arial`;
        ctx.fillStyle = '#64748B';
        ctx.fillText(coachInfo.clubName.trim(), coachX, coachY + Math.round(canvas.height * 0.034));
      }
      ctx.textAlign = 'center';
    }

    // Download as JPEG
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to create image blob'));
        return;
      }
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      resolve();
    }, 'image/jpeg', 0.95);
  } catch (err) {
    reject(err);
  }
};

export const generateCertificateWithOverlay = (providedImageUrl, playerName, tier, dateText, phase, filename, coachInfo = null) => {
  return new Promise((resolve, reject) => {
    if (!providedImageUrl) {
      drawFallbackCertificate(playerName, tier, dateText, phase, resolve, reject, filename);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawCertificate(img, playerName, tier, dateText, resolve, reject, filename, coachInfo);
    };
    img.onerror = () => {
      drawFallbackCertificate(playerName, tier, dateText, phase, resolve, reject, filename);
    };
    img.src = `${providedImageUrl}?t=${new Date().getTime()}`;
  });
};

export const generatePhaseCertificate = (phase, playerName, tier, dateText, filename, coachInfo = null) => {
  return new Promise((resolve, reject) => {
    let templateName = '';
    if (phase === 1) templateName = 'phase-1-certificate-template.jpg';
    else if (phase === 2) templateName = 'phase-2-certificate-templatenew.jpg';
    else if (phase === 3) templateName = 'phase-3-certificate-template.jpg';
    else templateName = 'phase-1-certificate-template.jpg';

    const { data } = supabase.storage
      .from('certificate-templates')
      .getPublicUrl(templateName);
            
    const imageUrl = data?.publicUrl;

    if (!imageUrl) {
      drawFallbackCertificate(playerName, tier, dateText, phase, resolve, reject, filename);
      return;
    }

    generateCertificateWithOverlay(imageUrl, playerName, tier, dateText, phase, filename, coachInfo)
      .then(resolve)
      .catch(reject);
  });
};

export const generatePhase1Certificate = (playerName, tier, dateText, filename) => {
  const safeName = (playerName || 'Player').replace(/[^a-zA-Z0-9]/g, '');
  const finalFilename = filename || `${safeName}-Phase1-Certificate.jpg`;
  return generatePhaseCertificate(1, playerName, tier, dateText, finalFilename);
};

export const generatePhase2Certificate = (playerName, tier, dateText, filename) => {
  const safeName = (playerName || 'Player').replace(/[^a-zA-Z0-9]/g, '');
  const finalFilename = filename || `${safeName}-Phase2-Certificate.jpg`;
  return generatePhaseCertificate(2, playerName, tier, dateText, finalFilename);
};

export const generatePhase3Certificate = (playerName, tier, dateText, filename) => {
  const safeName = (playerName || 'Player').replace(/[^a-zA-Z0-9]/g, '');
  const finalFilename = filename || `${safeName}-Phase3-Certificate.jpg`;
  return generatePhaseCertificate(3, playerName, tier, dateText, finalFilename);
};