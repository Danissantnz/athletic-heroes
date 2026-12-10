import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  generateOrganizationSchema, 
  generateEducationalOrgSchema, 
  generateTrainingProgramSchema 
} from '@/lib/schema-markup';

const SchemaMarkup = () => {
  const location = useLocation();

  useEffect(() => {
    // 1. Determine which schemas to generate based on route
    const schemas = [];
    const path = location.pathname;

    // Global Schema for all pages
    schemas.push(generateOrganizationSchema());

    // Homepage specific
    if (path === '/' || path === '/start-here') {
      schemas.push(generateEducationalOrgSchema());
    }

    // Training specific
    if (path === '/training-guide' || path === '/training-log') {
      schemas.push(generateTrainingProgramSchema());
    }

    // 2. Inject schemas into head
    const scriptId = 'json-ld-schema-markup';
    let script = document.getElementById(scriptId);

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }

    // Wrap in graph if multiple schemas
    const finalSchema = {
      "@context": "https://schema.org",
      "@graph": schemas
    };

    script.textContent = JSON.stringify(finalSchema);

    // Cleanup not strictly necessary as we overwrite content, 
    // but good practice if component unmounts for some reason.
    return () => {
      // We generally want schema to persist, but if we were navigating 
      // to a page where we WANTED no schema, we might remove it.
      // For now, leaving it is fine as it updates on next route change.
    };

  }, [location]);

  return null;
};

export default SchemaMarkup;