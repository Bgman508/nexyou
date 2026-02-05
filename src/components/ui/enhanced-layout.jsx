
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Zap, MessageCircle, Brain, Settings, Wallet, User as UserIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom'; // Assuming react-router-dom for navigation
import {
  MobileHeader,
  MobileTabBar,
  useBreakpoint,
  useSafeArea
} from './mobile';
import { PageTransition } from './animations';
import { createPageUrl } from '@/utils';
import { MainNav } from './main-nav';
import { UserNav } from './user-nav';
import NotificationCenter from '../NotificationCenter';

// Enhanced responsive layout wrapper
export function ResponsiveLayout({
  children,
  currentPageName,
  showMobileHeader = true,
  showTabBar = true
}) {
  const breakpoint = useBreakpoint();
  const safeArea = useSafeArea();
  const isMobile = breakpoint === 'mobile' || breakpoint === 'sm';
  const [activeTab, setActiveTab] = React.useState(0);
  const navigate = useNavigate(); // Initialize useNavigate

  const mobileTabs = React.useMemo(() => [
    { id: 'home', label: 'Home', icon: Home, href: 'Home' },
    { id: 'inbox', label: 'Inbox', icon: MessageCircle, href: 'Inbox' },
    { id: 'drop', label: 'Drop', icon: Zap, href: 'DropMode' },
    { id: 'wallet', label: 'Wallet', icon: Wallet, href: 'GlobalWallet' },
    { id: 'profile', label: 'Profile', icon: UserIcon, href: 'Profile' },
  ], []); // Empty dependency array ensures it's created once

  React.useEffect(() => {
    // Ensure the path comparison is robust for different environments (e.g., local dev with base path)
    const currentPath = window.location.pathname.replace(/\/$/, ''); // Remove trailing slash for consistent comparison
    const matchedTab = mobileTabs.findIndex(tab => {
      // Create the expected URL for the tab's href and compare
      const tabFullHref = createPageUrl(tab.href);
      const tabHrefPath = new URL(tabFullHref, window.location.origin).pathname.replace(/\/$/, '');
      return currentPath === tabHrefPath;
    });
    if (matchedTab !== -1) {
      setActiveTab(matchedTab);
    }
  }, [currentPageName, mobileTabs]); // mobileTabs is now stable, so it's safe in dependencies

  const handleTabChange = (index) => {
    const tab = mobileTabs[index];
    setActiveTab(index);
    navigate(createPageUrl(tab.href));
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      {/* Desktop/tablet layout */}
      {!isMobile ? (
        <>
          <header className="sticky top-0 z-40 bg-[#0A0A0A]/80 backdrop-blur-sm border-b border-white/10">
            <div className="container flex h-16 items-center justify-between">
              <MainNav />
              <div className="flex items-center space-x-2">
                <NotificationCenter />
                <UserNav />
              </div>
            </div>
          </header>

          <main className="container flex-1 py-6 bg-[#0A0A0A]">{children}</main>
        </>
      ) : (
        /* Mobile layout */
        <div className="flex flex-col min-h-screen bg-[#0A0A0A]">
          {showMobileHeader && (
            <MobileHeader
              title={currentPageName || 'Nexyou'}
              onBack={() => window.history.back()}
            />
          )}

          <main
            id="main-content"
            className="flex-1 overflow-auto pb-20 bg-[#0A0A0A]"
            style={{ paddingBottom: showTabBar ? '80px' : `${safeArea.bottom}px` }}
          >
            <PageTransition>
              {children}
            </PageTransition>
          </main>

          {showTabBar && (
            <MobileTabBar
              tabs={mobileTabs}
              activeTab={activeTab}
              onTabChange={handleTabChange}
            />
          )}
        </div>
      )}
    </div>
  );
}

export default {
  ResponsiveLayout
};
