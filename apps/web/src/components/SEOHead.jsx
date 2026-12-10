import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { DEFAULT_SEO, ROUTES_SEO } from '@/lib/seo-config';

const SEOHead = () => {
  const location = useLocation();

  useEffect(() => {
    // 1. Determine metadata based on current route or fallbacks
    const path = location.pathname;
    const routeConfig = ROUTES_SEO[path] || {};
    
    // Merge specific route config with defaults
    const metadata = {
      title: routeConfig.title || DEFAULT_SEO.title,
      description: routeConfig.description || DEFAULT_SEO.description,
      keywords: routeConfig.keywords || DEFAULT_SEO.keywords,
      image: routeConfig.ogImage || DEFAULT_SEO.ogImage,
      url: window.location.href,
      type: routeConfig.ogType || DEFAULT_SEO.ogType,
      twitterCard: routeConfig.twitterCard || DEFAULT_SEO.twitterCard
    };

    // 2. Update Document Title
    document.title = metadata.title;

    // 3. Helper to update or create meta tags
    const setMetaTag = (selector, content, attrName = 'name') => {
      let element = document.querySelector(`meta[${attrName}="${selector}"]`);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attrName, selector);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    // 4. Update Standard Meta Tags
    setMetaTag('description', metadata.description);
    setMetaTag('keywords', metadata.keywords);

    // 5. Update Open Graph Meta Tags (property attribute)
    setMetaTag('og:title', metadata.title, 'property');
    setMetaTag('og:description', metadata.description, 'property');
    setMetaTag('og:image', metadata.image, 'property');
    setMetaTag('og:url', metadata.url, 'property');
    setMetaTag('og:type', metadata.type, 'property');
    setMetaTag('og:site_name', 'Athletic Heroes', 'property');

    // 6. Update Twitter Meta Tags
    setMetaTag('twitter:card', metadata.twitterCard);
    setMetaTag('twitter:title', metadata.title);
    setMetaTag('twitter:description', metadata.description);
    setMetaTag('twitter:image', metadata.image);

    // 7. Update Canonical Link
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', metadata.url);

  }, [location]);

  return null; // This component doesn't render anything visible
};

export default SEOHead;