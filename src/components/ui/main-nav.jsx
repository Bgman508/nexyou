import React from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { createPageUrl } from "@/utils";
import { Home, MessageSquare, Users, LineChart, BookOpen } from "lucide-react";

export function MainNav({ className, ...props }) {
  const location = useLocation();

  const routes = [
    { href: createPageUrl("Home"), label: "Home", icon: <Home className="w-4 h-4" />, active: location.pathname === createPageUrl("Home") },
    { href: createPageUrl("Inbox"), label: "Inbox", icon: <MessageSquare className="w-4 h-4" />, active: location.pathname === createPageUrl("Inbox") },
    { href: createPageUrl("Contacts"), label: "Contacts", icon: <Users className="w-4 h-4" />, active: location.pathname === createPageUrl("Contacts") },
    { href: createPageUrl("Analytics"), label: "Analytics", icon: <LineChart className="w-4 h-4" />, active: location.pathname === createPageUrl("Analytics") },
    { href: createPageUrl("About"), label: "About", icon: <BookOpen className="w-4 h-4" />, active: location.pathname === createPageUrl("About") },
  ];

  return (
    <nav
      className={cn("flex items-center space-x-4 lg:space-x-6", className)}
      {...props}
    >
      {routes.map((route) => (
        <Link
          key={route.href}
          to={route.href}
          className={cn(
            "text-sm font-medium transition-colors hover:text-primary flex items-center gap-2",
            route.active ? "text-black dark:text-white" : "text-muted-foreground"
          )}
        >
          {route.icon}
          {route.label}
        </Link>
      ))}
    </nav>
  );
}