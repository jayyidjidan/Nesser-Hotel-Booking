/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminConsole } from './components/AdminConsole';
import { ApiDocsView } from './components/ApiDocsView';
import { AuthView } from './components/AuthView';
import { BookingModal } from './components/BookingModal';
import { BookingsView } from './components/BookingsView';
import { ExploreView } from './components/ExploreView';
import { PaymentsView } from './components/PaymentsView';
import { TopBar, type AppView } from './components/TopBar';
import { AuthProvider, useAuth } from './context/AuthContext';
import type { Booking, Room } from './types';

function readInitialView(): AppView {
  if (typeof window === 'undefined') return 'explore';
  const hash = window.location.hash.replace('#', '');
  if (
    hash === 'explore' ||
    hash === 'bookings' ||
    hash === 'payments' ||
    hash === 'operations' ||
    hash === 'api-docs' ||
    hash === 'auth'
  ) {
    return hash;
  }
  if (hash === 'rooms-section' || hash === 'properties-section') {
    return 'explore';
  }
  return 'explore';
}

function AppContent() {
  const { user, loading } = useAuth();
  const [activeView, setActiveView] = useState<AppView>(readInitialView);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [selectedDates, setSelectedDates] = useState<
    { checkIn: string; checkOut: string; guests: number } | undefined
  >(undefined);
  const [bookingForPayment, setBookingForPayment] = useState<Booking | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const wasAuthenticatedRef = useRef(false);

  const bumpRefresh = () => setRefreshTrigger((n) => n + 1);

  const isAdmin = user?.role === 'admin';
  const isCustomer = user?.role === 'customer';

  const navigateTo = useCallback(
    (view: AppView, sectionId?: string) => {
      let targetView = view;
      if (isAdmin && view !== 'operations' && view !== 'api-docs' && view !== 'auth') {
        targetView = 'operations';
      } else if (isCustomer && (view === 'operations' || view === 'api-docs')) {
        targetView = 'explore';
      }

      setActiveView(targetView);

      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', `#${sectionId || targetView}`);
        if (sectionId) {
          requestAnimationFrame(() => {
            setTimeout(() => {
              document.getElementById(sectionId)?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              });
            }, 60);
          });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    },
    [isAdmin, isCustomer]
  );

  // Sync manual browser hash edits with strict role guards
  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      const section =
        hash === 'rooms-section' || hash === 'properties-section' ? hash : undefined;
      navigateTo(readInitialView(), section);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [navigateTo]);

  // Enforce strict role separation on auth state changes, page restores, and sign-out
  useEffect(() => {
    if (loading) return;
    if (user) {
      wasAuthenticatedRef.current = true;
    } else if (wasAuthenticatedRef.current) {
      wasAuthenticatedRef.current = false;
      setSelectedRoom(null);
      setBookingForPayment(null);
      setActiveView('explore');
      window.history.replaceState(null, '', '#explore');
      return;
    }

    if (isAdmin) {
      setSelectedRoom(null);
      setBookingForPayment(null);
      if (
        activeView !== 'operations' &&
        activeView !== 'api-docs' &&
        activeView !== 'auth'
      ) {
        setActiveView('operations');
        window.history.replaceState(null, '', '#operations');
      }
    } else if (isCustomer) {
      if (activeView === 'operations' || activeView === 'api-docs') {
        setActiveView('explore');
        window.history.replaceState(null, '', '#explore');
      }
    }
  }, [loading, user, isAdmin, isCustomer, activeView]);

  const effectiveView: AppView = isAdmin
    ? activeView === 'api-docs' || activeView === 'auth'
      ? activeView
      : 'operations'
    : isCustomer && (activeView === 'operations' || activeView === 'api-docs')
      ? 'explore'
      : activeView;

  return (
    <div className="neser-shell flex min-h-screen flex-col">
      <TopBar activeView={effectiveView} onNavigate={navigateTo} />

      <main className="flex-1">
        {effectiveView === 'explore' && !isAdmin && (
          <ExploreView
            onSelectRoom={(room, dates) => {
              setSelectedRoom(room);
              setSelectedDates(dates);
              setBookingForPayment(null);
            }}
          />
        )}

        {effectiveView === 'bookings' && !isAdmin && (
          <BookingsView
            onOpenSignIn={() => navigateTo('auth')}
            onPayBooking={(booking) => {
              setSelectedRoom(null);
              setBookingForPayment(booking);
            }}
            refreshTrigger={refreshTrigger}
          />
        )}

        {effectiveView === 'payments' && !isAdmin && (
          <PaymentsView
            onOpenSignIn={() => navigateTo('auth')}
            refreshTrigger={refreshTrigger}
          />
        )}

        {effectiveView === 'operations' && !isCustomer && (
          <AdminConsole
            onReturnToStorefront={() => navigateTo('explore')}
          />
        )}

        {effectiveView === 'api-docs' && !isCustomer && <ApiDocsView />}

        {effectiveView === 'auth' && (
          <AuthView
            onSuccessNavigate={(role) => {
              navigateTo(role === 'admin' ? 'operations' : 'bookings');
            }}
            onNavigateView={(view) => navigateTo(view)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-6 text-xs text-slate-500">
          <span>
            {isAdmin
              ? 'Neser Hospitality · Property & Operations Management'
              : 'Neser Hospitality · Curated Architectural Stays'}
          </span>
          <div className="flex flex-wrap items-center gap-5">
            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={() => navigateTo('operations')}
                  className="hover:text-slate-800"
                >
                  Operations Console
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('api-docs')}
                  className="hover:text-slate-800"
                >
                  API Reference
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('auth')}
                  className="hover:text-slate-800"
                >
                  Account
                </button>
              </>
            ) : isCustomer ? (
              <>
                <button
                  type="button"
                  onClick={() => navigateTo('explore', 'rooms-section')}
                  className="hover:text-slate-800"
                >
                  Rooms & Suites
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('explore', 'properties-section')}
                  className="hover:text-slate-800"
                >
                  Our Properties
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('bookings')}
                  className="hover:text-slate-800"
                >
                  My Bookings
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('payments')}
                  className="hover:text-slate-800"
                >
                  Payments
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigateTo('explore', 'rooms-section')}
                  className="hover:text-slate-800"
                >
                  Rooms & Suites
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('explore', 'properties-section')}
                  className="hover:text-slate-800"
                >
                  Our Properties
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('auth')}
                  className="hover:text-slate-800"
                >
                  Guest Sign In
                </button>
                <span aria-hidden="true" className="text-slate-300">
                  |
                </span>
                <button
                  type="button"
                  onClick={() => navigateTo('operations')}
                  className="hover:text-slate-800"
                >
                  Staff Portal
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('api-docs')}
                  className="hover:text-slate-800"
                >
                  API Reference
                </button>
              </>
            )}
          </div>
        </div>
      </footer>

      {!isAdmin && (selectedRoom || bookingForPayment) && (
        <BookingModal
          room={selectedRoom}
          initialDates={selectedDates}
          existingBookingForPayment={bookingForPayment}
          onClose={() => {
            setSelectedRoom(null);
            setBookingForPayment(null);
          }}
          onSuccess={bumpRefresh}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
