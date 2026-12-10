export const generateOrganizationSchema = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Athletic Heroes",
  "url": "https://athleticheroes.app",
  "logo": "https://horizons-cdn.hostinger.com/b115bb1d-b2b6-4f7c-897c-60ae75aef387/771f07063b9a055c4e62d08bbe2fa1f0.png",
  "sameAs": [
    "https://facebook.com/athleticheroes",
    "https://instagram.com/athleticheroes"
  ],
  "description": "Professional youth athletic development platform specializing in fitness training for young tennis players."
});

export const generateEducationalOrgSchema = () => ({
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  "name": "Athletic Heroes",
  "description": "Provider of structured athletic training programs and physical literacy education for youth athletes.",
  "url": "https://athleticheroes.app"
});

export const generateTrainingProgramSchema = () => ({
  "@context": "https://schema.org",
  "@type": "Course",
  "name": "Youth Tennis Athletic Development Program",
  "description": "A comprehensive 3-phase athletic training program designed to build strength, speed, agility, and stamina in young tennis players.",
  "provider": {
    "@type": "Organization",
    "name": "Athletic Heroes",
    "sameAs": "https://athleticheroes.app"
  },
  "educationalLevel": "Beginner to Advanced",
  "teaches": [
    "Youth Athletic Development",
    "Tennis Fitness",
    "Speed Training",
    "Strength Conditioning",
    "Agility Drills"
  ]
});

export const generateLocalBusinessSchema = () => ({
  "@context": "https://schema.org",
  "@type": "LocalBusiness", // Or SportsActivityLocation if physical
  "name": "Athletic Heroes",
  "image": "https://horizons-cdn.hostinger.com/b115bb1d-b2b6-4f7c-897c-60ae75aef387/3f7ccba0a55f4a73573658da760198a3.png",
  "description": "Online and physical youth athletic development training.",
  "address": {
    "@type": "PostalAddress",
    "addressCountry": "NZ" 
  },
  "priceRange": "$$"
});