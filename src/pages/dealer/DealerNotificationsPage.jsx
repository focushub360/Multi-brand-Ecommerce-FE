import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import DealerLayout from '../../components/dealer/DealerLayout';
import { getActiveDealerId } from '../../utils/auth';
import {
  getDealerNotifications,
  fetchInAppDealerNotifications,
  markDealerInAppNotificationAsRead,
  markAllDealerNotificationsAsRead
} from '../../services/dealerService';
import { Bell, Check, CheckCheck, Search, RefreshCw, ExternalLink } from 'lucide-react';

export default function DealerNotificationsPage() {
  const navigate = useNavigate();
  const activeDealerId = getActiveDealerId();
  const [notifications, setNotifications] = useState(() => getDealerNotifications(activeDealerId));
  const [loading, setLoading] = useState(false);
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'unread' | 'read'
  const [searchQuery, setSearchQuery] = useState('');

  const refreshAll = async () => {
    setLoading(true);
    try {
      await fetchInAppDealerNotifications(activeDealerId);
    } catch {
      // keep local notifications
    } finally {
      setNotifications(getDealerNotifications(activeDealerId));
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Notifications | GROVE Dealer Portal';
    window.scrollTo(0, 0);
    refreshAll();
    const handleSync = () => setNotifications(getDealerNotifications(activeDealerId));
    window.addEventListener('grove:dealer-notifs-updated', handleSync);
    return () => window.removeEventListener('grove:dealer-notifs-updated', handleSync);
  }, [activeDealerId]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notifications.filter((n) => {
      if (filterTab === 'unread' && n.isRead) return false;
      if (filterTab === 'read' && !n.isRead) return false;
      if (!q) return true;
      return (
        String(n.title || '').toLowerCase().includes(q) ||
        String(n.desc || '').toLowerCase().includes(q)
      );
    });
  }, [notifications, filterTab, searchQuery]);

  const handleMarkAsRead = async (e, notif) => {
    e.stopPropagation();
    if (notif.isRead) return;
    await markDealerInAppNotificationAsRead(notif.id, activeDealerId, notif.isBackendInApp);
    setNotifications(getDealerNotifications(activeDealerId));
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    await markAllDealerNotificationsAsRead(activeDealerId);
    setNotifications(getDealerNotifications(activeDealerId));
  };

  const handleOpenNotification = async (notif) => {
    if (!notif.isRead) {
      await markDealerInAppNotificationAsRead(notif.id, activeDealerId, notif.isBackendInApp);
      setNotifications(getDealerNotifications(activeDealerId));
    }
    if (notif.actionUrl) navigate(notif.actionUrl);
  };

  return (
    <DealerLayout>
      <div className="flex flex-col w-full gap-6 max-w-7xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-[#DDE3DE]">
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-[26px] font-semibold text-[#0F1F18] tracking-[-0.02em]">
              Store Notifications
            </h1>
            <p className="text-xs sm:text-sm text-[#5A655E] mt-1">
              Review pending order alerts, low stock warnings, and admin support updates.
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={refreshAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DDE3DE] text-xs font-semibold text-[#0F1F18] hover:bg-[#F6F8F6] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A3325] hover:bg-[#07261B] text-white text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark All as Read</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DDE3DE] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'all', label: `All (${notifications.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
              { id: 'read', label: `Read (${notifications.length - unreadCount})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  filterTab === tab.id
                    ? 'bg-[#0A3325] text-white'
                    : 'bg-[#F6F8F6] text-[#5A655E] hover:text-[#0F1F18]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#5A655E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notifications..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#F6F8F6] border border-[#DDE3DE] text-xs text-[#0F1F18] placeholder:text-[#5A655E] focus:outline-none focus:border-[#0A3325] focus:bg-white"
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DDE3DE] divide-y divide-[#DDE3DE]/70 overflow-hidden">
          {filteredNotifications.length === 0 ? (
            <div className="py-14 text-center text-[#5A655E]">
              <Bell className="w-8 h-8 mx-auto text-neutral-300 mb-2 stroke-1" />
              <p className="text-sm font-semibold text-[#0F1F18]">No notifications found</p>
              <p className="text-xs text-[#5A655E] mt-0.5">
                {filterTab === 'unread' ? 'All notifications are marked as read.' : 'No notifications match your filter.'}
              </p>
            </div>
          ) : (
            filteredNotifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleOpenNotification(n)}
                className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-colors hover:bg-[#F6F8F6] ${
                  !n.isRead ? 'bg-[#F6F8F6]/70' : ''
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                      n.isRead ? 'bg-neutral-300' : n.type === 'warning' ? 'bg-amber-500' : 'bg-[#0A3325]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={`text-sm font-semibold ${n.isRead ? 'text-[#5A655E]' : 'text-[#0F1F18]'}`}>
                        {n.title}
                      </p>
                      {!n.isRead && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-[#0A3325] text-[10px] font-bold">
                          New
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5A655E] mt-1 leading-relaxed">{n.desc}</p>
                    <span className="text-[11px] text-neutral-400 mt-1 block">{n.time}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pl-5 sm:pl-0">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={(e) => handleMarkAsRead(e, n)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DDE3DE] bg-white hover:bg-[#EEF3EF] text-[11px] font-semibold text-[#0A3325] cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Mark read</span>
                    </button>
                  )}
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5A655E]">
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DealerLayout>
  );
}
