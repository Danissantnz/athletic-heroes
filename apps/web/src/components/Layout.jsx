import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '@/components/Navbar.jsx';
import Sidebar from '@/components/Sidebar.jsx';
import BottomNav from '@/components/BottomNav.jsx';
import Footer from '@/components/Footer.jsx';

const Layout = () => {
  return (
    <div className="flex flex-col min-h-screen bg-background text-ah-slate">
      <Navbar />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 p-6 lg:p-8 pb-28 lg:pb-8">
          <Outlet />
        </main>
      </div>
      <Footer />
      <BottomNav />
    </div>
  );
};

export default Layout;