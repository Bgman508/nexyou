import React from "react";
import { ResponsiveLayout } from './components/ui/enhanced-layout';
import { Toaster } from "@/components/ui/sonner";

export default function Layout({ children, currentPageName }) {
  React.useEffect(() => {
    // Dynamically set document title based on currentPageName, or use a default.
    document.title = currentPageName ? `${currentPageName} | Nexyou` : "Nexyou: The Global AI Super App";
    
    // Ensure dark theme is applied to the body
    document.body.className = "bg-[#0A0A0A] text-white";
  }, [currentPageName]);

  // Pages that should not use the standard layout
  const noLayoutPages = ['PublicProfile', 'Chat', 'UniversalLoginDemo', 'Claim'];
  
  if (noLayoutPages.includes(currentPageName)) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] text-white">
        {children}
        <Toaster />
      </div>
    );
  }

  return (
    <>
      <ResponsiveLayout 
        currentPageName={currentPageName}
        showMobileHeader={true}
        showTabBar={true}
      >
        {children}
      </ResponsiveLayout>
      <Toaster />
    </>
  );
}