import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  Menu,
  ChevronDown,
  LogOut,
  ShieldCheck,
  Settings,
  Headphones,
  FileText,
  Activity,
  Store,
  Package,
  ShoppingCart,
  Check
} from 'lucide-react';
import { getStoredAdmin, isAdminAuthenticated, logoutAdmin } from '../../utils/adminAuth';
import { adminApi } from '../../services/apiClient';
import { getAdminProducts, getAdminOrders, syncAdminDataFromApi } from '../../services/adminService';
import { getAdminDealers } from '../../services/adminDealerService';

export default function AdminHeader({ onToggleMobile }) {
  const navigate = useNavigate();
  const admin = getStoredAdmin();
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);

  const adminName = admin?.name || 'GROVE Admin';
  const adminEmail = admin?.email || '';
  const adminRole = admin?.role || 'Super Admin';
  const adminDept = admin?.department || 'Platform Operations';
  const initials = admin?.avatar || 'GA';

  // Close dropdowns on outside click + Ctrl+K search focus shortcut
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchFocused(false);
      }
    }
    function handleKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const products = getAdminProducts() || [];
    const orders = getAdminOrders() || [];
    const dealers = getAdminDealers() || [];

    const matchedProducts = products
      .filter((p) =>
        String(p.sku || '').toLowerCase().includes(q) ||
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.brand || '').toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((p) => ({
        type: 'Product / SKU',
        label: p.name,
        meta: p.sku || p.categoryName || 'Catalog',
        path: `/admin/products?search=${encodeURIComponent(p.sku || p.name)}`,
        icon: Package
      }));

    const matchedOrders = orders
      .filter((o) =>
        String(o.orderNumber || o.id || '').toLowerCase().includes(q) ||
        String(o.customer?.name || o.customerName || '').toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((o) => ({
        type: 'Order',
        label: String(o.orderNumber || o.id || ''),
        meta: o.customer?.name || o.customerName || o.orderStatus || o.status || 'Order',
        path: `/admin/orders?search=${encodeURIComponent(String(o.orderNumber || o.id || ''))}`,
        icon: ShoppingCart
      }));

    const matchedDealers = dealers
      .filter((d) =>
        String(d.dealerCode || '').toLowerCase().includes(q) ||
        String(d.businessName || '').toLowerCase().includes(q) ||
        String(d.officialEmail || '').toLowerCase().includes(q)
      )
      .slice(0, 3)
      .map((d) => ({
        type: 'Dealer',
        label: d.businessName,
        meta: d.dealerCode || d.city || 'Partner',
        path: `/admin/dealers?search=${encodeURIComponent(d.dealerCode || d.businessName)}`,
        icon: Store
      }));

    return [...matchedProducts, ...matchedOrders, ...matchedDealers].slice(0, 8);
  }, [searchQuery]);

  const handleLogout = () => {
    setProfileDropdownOpen(false);
    logoutAdmin();
    navigate('/admin/login', { replace: true });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    setSearchFocused(false);
    if (searchResults.length > 0) {
      navigate(searchResults[0].path);
      return;
    }

    const q = trimmed.toLowerCase();
    if (q.startsWith('sku-') || q.startsWith('grov-')) {
      navigate(`/admin/products?search=${encodeURIComponent(trimmed)}`);
    } else if (q.startsWith('dealer_') || q.startsWith('dealer-')) {
      navigate(`/admin/dealers?search=${encodeURIComponent(trimmed)}`);
    } else if (q.includes('@')) {
      navigate(`/admin/users?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate(`/admin/orders?search=${encodeURIComponent(trimmed)}`);
    }
  };

  // State: Starts empty with 0 count (no hardcoded dummy items)
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch real notifications from the backend API
  useEffect(() => {
    let isMounted = true;

    async function loadNotifications() {
      if (!isAdminAuthenticated()) return;
      try {
        const res = await adminApi.getNotifications();
        if (isMounted) {
          const list = Array.isArray(res) ? res : res?.data || [];
          const formatted = list.map((item) => ({
            id: item._id || item.id,
            title: item.title,
            desc: item.message,
            time: item.createdAt 
              ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
              : 'Recently',
            urgent: item.priority === 'URGENT' || item.priority === 'CRITICAL',
            actionUrl: item.actionUrl || '/admin/support',
            isRead: item.isRead
          }));
          setNotifications(formatted);
          setUnreadCount(formatted.filter((n) => !n.isRead).length);
        }
      } catch (err) {
        if (isMounted) {
          setNotifications([]);
          setUnreadCount(0);
        }
      }
    }

    loadNotifications();
    const interval = setInterval(loadNotifications, 30000); // Poll every 30s
    const handleSyncEvent = () => loadNotifications();
    window.addEventListener('grove:admin-notifs-updated', handleSyncEvent);

    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener('grove:admin-notifs-updated', handleSyncEvent);
    };
  }, []);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.isRead),
    [notifications]
  );
  const latestUnread = useMemo(
    () => unreadNotifications.slice(0, 5),
    [unreadNotifications]
  );

  const handleMarkSingleRead = async (e, notif) => {
    e.stopPropagation();
    if (!notif?.id || notif.isRead) return;
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await adminApi.markNotificationAsRead(notif.id);
      window.dispatchEvent(new Event('grove:admin-notifs-updated'));
    } catch {
      // optimistic UI already updated
    }
  };

  const handleNotificationClick = async (notif) => {
    try {
      if (notif.id && !notif.isRead) {
        await adminApi.markNotificationAsRead(notif.id);
        window.dispatchEvent(new Event('grove:admin-notifs-updated'));
      }
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      setNotificationsOpen(false);
      if (notif.actionUrl) {
        navigate(notif.actionUrl);
      }
    } catch (e) {
      setNotificationsOpen(false);
      if (notif.actionUrl) navigate(notif.actionUrl);
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await adminApi.markAllNotificationsAsRead();
      window.dispatchEvent(new Event('grove:admin-notifs-updated'));
    } catch (e) {
      // already updated optimistically
    }
  };

  return (
    <header className="fixed top-0 left-0 md:left-64 right-0 h-16 bg-white/95 backdrop-blur-md border-b border-[#DDE3DE] z-30 px-4 sm:px-6 md:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile Toggle & Global Search Bar */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          type="button"
          onClick={onToggleMobile}
          className="p-2 -ml-1 text-neutral-600 hover:text-neutral-900 rounded-xl md:hidden cursor-pointer"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div ref={searchRef} className="relative flex-1">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5A655E] pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => {
                setSearchFocused(true);
                if (getAdminProducts().length === 0) {
                  syncAdminDataFromApi().catch(() => {});
                }
              }}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search SKUs, products, orders, dealers..."
              className="w-full h-10 pl-9 pr-14 rounded-xl bg-[#F6F8F6] border border-[#DDE3DE] text-[#0F1F18] placeholder:text-[#5A655E] text-xs sm:text-sm font-medium focus:outline-none focus:border-[#0A3325] focus:bg-white transition-all"
            />
            <span className="hidden min-[450px]:inline-block absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono bg-white px-1.5 py-0.5 rounded text-[#5A655E] border border-[#DDE3DE] pointer-events-none">
              Ctrl K
            </span>
          </form>

          {searchFocused && searchQuery.trim() !== '' && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-xl border border-[#DDE3DE] overflow-hidden z-50">
              {searchResults.length === 0 ? (
                <div className="px-4 py-3 text-xs text-[#5A655E]">
                  Press Enter to search for &ldquo;{searchQuery.trim()}&rdquo;
                </div>
              ) : (
                <div className="divide-y divide-[#DDE3DE]/60 max-h-80 overflow-y-auto">
                  {searchResults.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={`${item.type}-${idx}`}
                        type="button"
                        onClick={() => {
                          setSearchFocused(false);
                          navigate(item.path);
                        }}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F6F8F6] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 text-[#0A3325] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0F1F18] truncate">{item.label}</p>
                            <p className="text-[11px] text-[#5A655E] truncate">{item.meta}</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-semibold text-[#0A3325] bg-[#EEF3EF] px-2 py-0.5 rounded-md shrink-0">
                          {item.type}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">

        {/* Notification Bell with Dynamic Unread Counter */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotificationsOpen((prev) => !prev)}
            aria-label="Platform Notifications"
            className="relative p-2 text-[#414844] hover:text-[#151D18] hover:bg-[#F3FCF3] rounded-xl transition-colors border border-[#C1C8C2]/40 cursor-pointer shadow-2xs"
          >
            <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#BA1A1A] text-white text-[10px] flex items-center justify-center font-bold ring-2 ring-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Drawer */}
          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-88 bg-white rounded-2xl shadow-xl border border-[#C1C8C2]/60 p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#012D1D]" />
                  <span className="font-bold text-xs text-[#012D1D]">System Alerts &amp; Events</span>
                </div>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-[10px] font-semibold text-[#0E5138] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                  <span className="text-[10px] font-mono font-bold text-[#0E5138] bg-[#AEEECB] px-2 py-0.5 rounded-full">
                    {unreadCount} Unresolved
                  </span>
                </div>
              </div>

              {/* Notification List (Latest 5 Unread) */}
              <div className="divide-y divide-neutral-100 text-xs max-h-80 overflow-y-auto">
                {latestUnread.length === 0 ? (
                  <div className="py-8 text-center text-[#5A655E]">
                    <Bell className="w-7 h-7 mx-auto text-neutral-300 mb-2 stroke-1" />
                    <p className="font-semibold text-xs text-[#0F1F18]">All caught up</p>
                    <p className="text-[11px] text-[#5A655E] mt-0.5">No unread notifications</p>
                  </div>
                ) : (
                  latestUnread.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => handleNotificationClick(n)}
                      className="py-2.5 hover:bg-[#F6F8F6] rounded-lg px-2 transition-colors cursor-pointer bg-[#F6F8F6]/60"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className={`font-semibold text-xs leading-snug ${n.urgent ? 'text-red-700' : 'text-[#0F1F18]'}`}>
                          {n.title}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          {n.urgent && (
                            <span className="px-1.5 py-0.5 bg-red-100 text-red-700 text-[9px] font-bold rounded">
                              Urgent
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => handleMarkSingleRead(e, n)}
                            title="Mark as read"
                            aria-label="Mark as read"
                            className="p-1 rounded-md text-[#5A655E] hover:text-[#0A3325] hover:bg-[#E4ECE6] transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-[#5A655E] text-[11px] mt-1 leading-relaxed line-clamp-2">{n.desc}</p>
                      <span className="text-[10px] text-neutral-400 mt-1 block">{n.time}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-2.5 border-t border-neutral-100 flex items-center justify-between text-xs">
                <span className="text-[11px] text-[#5A655E]">
                  {unreadCount > 5 ? `Showing latest 5 of ${unreadCount} unread` : `${unreadCount} unread`}
                </span>
                <Link
                  to="/admin/notifications"
                  onClick={() => setNotificationsOpen(false)}
                  className="text-xs font-semibold text-[#0A3325] hover:underline"
                >
                  View All Notifications
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Super Admin Profile Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setProfileDropdownOpen((prev) => !prev)}
            className="flex items-center gap-2 pl-2 border-l border-[#C1C8C2]/40 cursor-pointer group focus:outline-none"
            aria-expanded={profileDropdownOpen}
          >
            <div className="w-8 h-8 rounded-full bg-[#012D1D] text-white flex items-center justify-center font-bold text-xs shadow-2xs ring-2 ring-[#AEEECB]/60">
              {initials}
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-[#151D18] leading-tight group-hover:text-[#012D1D] transition-colors">
                {adminName}
              </span>
              <span className="text-[10px] text-[#717973] leading-tight truncate max-w-[130px]">
                {adminRole}
              </span>
            </div>
            <ChevronDown className="w-4 h-4 text-[#717973] group-hover:text-[#151D18] transition-transform duration-200" />
          </button>

          {profileDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-[#C1C8C2]/60 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-4 py-2.5 border-b border-neutral-100">
                <span className="text-xs font-bold text-[#151D18] block">{adminName}</span>
                <span className="text-[11px] text-[#717973] block truncate">{adminEmail}</span>
                <div className="mt-1.5 flex items-center gap-1 text-[10px] font-bold text-[#0E5138] bg-[#AEEECB]/60 px-2 py-0.5 rounded-full w-fit">
                  <ShieldCheck className="w-3 h-3" />
                  <span>{adminDept}</span>
                </div>
              </div>

              <div className="py-1">
                <Link
                  to="/admin/settings"
                  onClick={() => setProfileDropdownOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-xs text-neutral-700 hover:bg-[#F3FCF3] hover:text-[#012D1D] transition-colors font-medium"
                >
                  <Settings className="w-3.5 h-3.5 text-[#717973]" />
                  <span>Platform Settings</span>
                </Link>
                <Link
                  to="/admin/reports"
                  onClick={() => setProfileDropdownOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-xs text-neutral-700 hover:bg-[#F3FCF3] hover:text-[#012D1D] transition-colors font-medium"
                >
                  <FileText className="w-3.5 h-3.5 text-[#717973]" />
                  <span>Reports &amp; Audit Logs</span>
                </Link>
                <Link
                  to="/admin/support"
                  onClick={() => setProfileDropdownOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 text-xs text-neutral-700 hover:bg-[#F3FCF3] hover:text-[#012D1D] transition-colors font-medium"
                >
                  <Headphones className="w-3.5 h-3.5 text-[#717973]" />
                  <span>Support &amp; Complaints</span>
                </Link>
              </div>

              <div className="pt-1 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors text-left cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Admin Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
