import React, { useState } from 'react';
import { LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type AppView =
  | 'explore'
  | 'bookings'
  | 'payments'
  | 'operations'
  | 'api-docs'
  | 'auth';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
}

interface NavItem {
  id: AppView;
  label: string;
  sectionId?: string;
}

export const TopBar: React.FC<TopBarProps> = ({ activeView, onNavigate }) => {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = user?.role === 'admin';
  const isCustomer = user?.role === 'customer';

  const navItems: NavItem[] = isAdmin
    ? [
        { id: 'operations', label: 'Operations' },
        { id: 'api-docs', label: 'API Docs' },
      ]
    : isCustomer
      ? [
          { id: 'explore', label: 'Explore' },
          { id: 'bookings', label: 'My Bookings' },
          { id: 'payments', label: 'Payments' },
        ]
      : [
          { id: 'explore', label: 'Rooms', sectionId: 'rooms-section' },
          { id: 'explore', label: 'Properties', sectionId: 'properties-section' },
        ];

  const handleNav = (view: AppView, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(view, sectionId);
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    onNavigate('explore');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5">
        {/* Zone 1: Brand wordmark (routes admin to Operations, guest/customer to Explore) */}
        <a
          href={isAdmin ? '#operations' : '#explore'}
          onClick={(e) => {
            e.preventDefault();
            handleNav(isAdmin ? 'operations' : 'explore');
          }}
          className="neser-display flex shrink-0 items-center gap-2.5 whitespace-nowrap text-lg font-bold text-slate-900"
        >
          <span>Neser Hospitality</span>
          {isAdmin && (
            <span className="inline-flex items-center gap-1 border-l border-slate-300 pl-2.5 font-sans text-xs font-semibold tracking-wide text-[#1E3A5F]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Admin Portal</span>
            </span>
          )}
        </a>

        {/* Zone 2: Role-specific concise navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 md:flex"
        >
          {navItems.map((item) => {
            const isActive =
              activeView === item.id &&
              (!item.sectionId || item.label === 'Rooms');
            return (
              <a
                key={`${item.id}-${item.label}`}
                href={`#${item.sectionId || item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.id, item.sectionId);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-[#1E3A5F] text-[#1E3A5F]'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Account / Sign In action */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('auth')}
                  className="neser-btn neser-btn-secondary"
                >
                  <span className="max-w-[140px] truncate">{user.name}</span>
                </button>
                <button
                  type="button"
                  aria-label="Sign Out"
                  onClick={handleLogout}
                  className="inline-flex h-10 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('auth')}
                className="neser-btn neser-btn-primary"
              >
                Sign In
              </button>
            )}
          </div>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-6 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
            {navItems.map((item) => (
              <button
                key={`${item.id}-${item.label}`}
                type="button"
                onClick={() => handleNav(item.id, item.sectionId)}
                className={`flex h-11 items-center justify-between rounded-md px-3 text-left text-sm font-medium ${
                  activeView === item.id && !item.sectionId
                    ? 'bg-slate-100 text-[#1E3A5F]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{item.label}</span>
              </button>
            ))}
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => handleNav('auth')}
                className="neser-btn neser-btn-primary w-full"
              >
                {user ? `Account (${user.name})` : 'Sign In'}
              </button>
              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="neser-btn neser-btn-secondary shrink-0"
                >
                  Sign Out
                </button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
