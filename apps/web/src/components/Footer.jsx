import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  const footerLinks = [
    { name: 'About Us', path: '/about' },
    { name: 'Terms of Use', path: '/terms' },
    { name: 'Privacy Policy', path: '/privacy' },
    { name: 'Refund Policy', path: '/refunds' },
    { name: 'Contact', path: '/contact' },
    { name: 'Disclaimer', path: '/disclaimer' },
  ];

  return (
    <footer className="bg-ah-white border-t border-gray-200 text-ah-slate text-sm mt-auto pb-20 md:pb-0">
      <div className="container mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row justify-center items-center gap-8">
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-4 text-center">
            {footerLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className="font-medium hover:text-ah-magenta transition-colors"
              >
                {link.name}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-8 pt-8 border-t border-gray-200 text-center text-gray-500">
          <p>&copy; 2025 SEED Tennis. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;