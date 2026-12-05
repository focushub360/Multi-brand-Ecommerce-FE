import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowRight, 
  Plus, 
  AlertTriangle, 
  Store, 
  CheckCircle2, 
  Clock, 
  Package
} from 'lucide-react';
import DealerLayout from '../../components/dealer/DealerLayout';
import { getStoredDealer, getActiveDealerId } from '../../utils/auth';
import { 
  getDealerDashboardMetrics, 
  getDealerStoreSettings, 
  saveDealerStoreSettings,
  syncDealerDataFromApi,
  isDealerKycVerified
} from '../../services/dealerService';

export default function DealerDashboard() {
  const user = getStoredDealer();

  const [metrics, setMetrics] = useState(() => getDealerDashboardMetrics(getActiveDealerId(), '30D'));
  const [settings, setSettings] = useState(() => getDealerStoreSettings(getActiveDealerId()));
  const [isKycVerified, setIsKycVerified] = useState(() => isDealerKycVerified(getActiveDealerId()));

  const refreshData = () => {
    const activeId = getActiveDealerId();
    const updatedMetrics = getDealerDashboardMetrics(activeId, '30D');
    setMetrics(updatedMetrics);
    setSettings(getDealerStoreSettings(activeId));
    setIsKycVerified(isDealerKycVerified(activeId));
  };

  useEffect(() => {
    document.title = 'Overview | GROVE Dealer Portal';
    window.scrollTo(0, 0);
    refreshData();
    const activeId = getActiveDealerId();
    syncDealerDataFromApi(activeId).then(() => {
      refreshData();
    }).catch(() => {});
  }, []);

  const handleToggleStore = async () => {
    const activeId = getActiveDealerId();
    const prevSettings = settings;
    const nextOpen = !(settings.storeOpen !== false && settings.isOpen !== false);
    const updated = { ...settings, storeOpen: nextOpen, isOpen: nextOpen };
    setSettings(updated);
    try {
      await saveDealerStoreSettings(updated, activeId);
      refreshData();
    } catch {
      setSettings(prevSettings);
    }
  };

  const dealerName = metrics?.dealerName || user?.businessName || user?.name || 'Dealer Store';
  const lowStockItems = metrics?.lowStockItems || [];
  const recentOrders = metrics?.recentOrders || [];
  const returnRequests = metrics?.returnRequests || [];
  const pendingCount = metrics?.pendingDispatchCount ?? 0;

  return (
    <DealerLayout>
      <div className="flex flex-col w-full gap-6 max-w-7xl">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[#DDE3DE]">
          <div className="flex flex-col gap-1">
            <h1 className="text-xl sm:text-2xl lg:text-[26px] font-semibold text-[#0F1F18] tracking-[-0.02em]">
              Overview
            </h1>
            <p className="text-xs sm:text-sm text-[#5A655E]">
              Daily operations and order fulfillment queue for <strong className="text-[#0F1F18] font-semibold">{dealerName}</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/dealer/analytics"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-neutral-200 text-neutral-700 text-xs font-semibold hover:bg-neutral-50 transition-colors"
            >
              <span>View Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            {isKycVerified ? (
              <Link
                to="/dealer/products/add"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F291E] text-white text-xs font-bold hover:bg-[#1B4332] transition-all shadow-xs active:scale-95"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add Product</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled
                title="Complete KYC verification to add products"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-200 text-neutral-500 text-xs font-bold cursor-not-allowed"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add Product</span>
              </button>
            )}
          </div>
        </div>

        {/* 4 Operational KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 flex flex-col justify-between border border-neutral-200/80 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-500">Pending Dispatch</span>
              <Clock className={`w-4 h-4 ${pendingCount > 0 ? 'text-amber-600' : 'text-neutral-400'}`} />
            </div>
            <div className="mt-3 flex flex-col gap-0.5">
              <div className="text-2xl font-extrabold text-[#0F291E] tracking-tight">{pendingCount}</div>
              <span className={`text-[11px] font-medium ${pendingCount > 0 ? 'text-amber-700' : 'text-neutral-500'}`}>
                {pendingCount > 0 ? 'Orders awaiting dispatch' : 'All caught up'}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 flex flex-col justify-between border border-neutral-200/80 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-500">Active Listings</span>
              <Package className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="mt-3 flex flex-col gap-0.5">
              <div className="text-2xl font-extrabold text-[#0F291E] tracking-tight">
                {metrics?.activeListingsCount ?? 0}
              </div>
              <span className="text-[11px] text-neutral-500">Published catalog items</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 flex flex-col justify-between border border-neutral-200/80 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-500">Low Stock Alerts</span>
              <AlertTriangle className={`w-4 h-4 ${lowStockItems.length > 0 ? 'text-red-500' : 'text-neutral-400'}`} />
            </div>
            <div className="mt-3 flex flex-col gap-0.5">
              <div className="text-2xl font-extrabold text-[#0F291E] tracking-tight">{lowStockItems.length}</div>
              <span className="text-[11px] text-neutral-500">SKUs at or below threshold</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 flex flex-col justify-between border border-neutral-200/80 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-500">Return Requests</span>
              <AlertTriangle className={`w-4 h-4 ${returnRequests.length > 0 ? 'text-amber-600' : 'text-emerald-700'}`} />
            </div>
            <div className="mt-3 flex flex-col gap-0.5">
              <div className="text-2xl font-extrabold text-[#0F291E] tracking-tight">{returnRequests.length}</div>
              <span className="text-[11px] text-neutral-500">
                {returnRequests.length > 0 ? 'Customer returns needing review' : 'No active return requests'}
              </span>
            </div>
          </div>
        </div>

        {/* Two-Column Operations Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column (8 cols): Recent Orders */}
          <div className="lg:col-span-8 flex flex-col gap-5 min-w-0">
            <div className="bg-white rounded-2xl p-5 shadow-2xs border border-neutral-200/80 flex flex-col gap-4">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <div>
                  <h2 className="text-base font-bold text-[#0F291E]">Recent Orders</h2>
                  <p className="text-xs text-neutral-500">Latest incoming orders requiring action or tracking</p>
                </div>
                <Link 
                  to="/dealer/orders"
                  className="text-xs text-[#2C694E] hover:text-[#012D1D] font-bold flex items-center gap-1 transition-colors"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Minimal Responsive Data Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#EDF6ED] text-[#717973] uppercase tracking-wider font-semibold text-[11px]">
                      <th className="py-2.5 px-3 rounded-l-lg">Order ID</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3">Amount</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right rounded-r-lg">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {recentOrders.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-neutral-500 font-medium">
                          No customer purchase orders found in database.
                        </td>
                      </tr>
                    ) : (
                      recentOrders.map((order) => {
                        const customerInitials = (order.customer?.name || 'Customer')
                          .split(' ')
                          .map((w) => w[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase();

                        return (
                          <tr key={order.id} className="hover:bg-[#EDF6ED]/60 transition-colors">
                            <td className="py-3 px-3">
                              <span className="font-mono font-bold text-[#012D1D]">#{order.id}</span>
                              <div className="text-[10px] text-[#717973] font-mono mt-0.5">
                                {(order.placedAt || '').split(',')[0]}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-neutral-100 flex items-center justify-center font-bold text-[#151D18] text-[10px] shrink-0">
                                  {customerInitials}
                                </div>
                                <div className="flex flex-col min-w-0">
                                  <span className="font-bold text-[#151D18] truncate max-w-[140px]">
                                    {order.customer?.name || 'Customer'}
                                  </span>
                                  <span className="text-[10px] text-[#717973] truncate">
                                    {order.customer?.city || 'Pune'}, {order.customer?.state || 'MH'}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 font-mono font-bold text-[#151D18]">
                              ₹{(order.amount || 0).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3 px-3">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                                order.orderStatus === 'Placed'
                                  ? 'bg-[#AEEECB] text-[#0E5138]'
                                  : order.orderStatus === 'Processing'
                                  ? 'bg-amber-100 text-amber-800'
                                  : order.orderStatus === 'Shipped'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-neutral-100 text-neutral-700'
                              }`}>
                                {order.orderStatus}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <Link
                                to={`/dealer/orders/${order.id}`}
                                className="font-bold text-[#2C694E] hover:text-[#012D1D] hover:underline"
                              >
                                View
                              </Link>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column (35% width -> 4 cols) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            {/* Return Requests Card */}
            <div className="bg-white rounded-2xl p-5 shadow-2xs border border-[#C1C8C2]/40 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-[#151D18]">Return Requests</span>
                <Link to="/dealer/orders" className="text-xs font-bold text-[#2C694E] hover:underline">
                  Manage
                </Link>
              </div>
              {returnRequests.length === 0 ? (
                <div className="py-4 text-center text-xs text-[#717973] bg-[#F8FAF8] rounded-xl border border-[#C1C8C2]/30">
                  No customer return requests right now.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {returnRequests.slice(0, 4).map((retOrder) => {
                    const retItem = (retOrder.items || []).find((i) => i.returnStatus && i.returnStatus !== 'None') || retOrder.product;
                    return (
                      <Link
                        key={retOrder.id}
                        to={`/dealer/orders/${retOrder.id}`}
                        className="p-3 rounded-xl bg-amber-50/70 hover:bg-amber-50 border border-amber-200/70 flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#151D18] truncate">
                            {retItem?.name || 'Returned Product'}
                          </div>
                          <div className="text-[11px] text-amber-900 truncate mt-0.5">
                            #{retOrder.id} • {retItem?.returnReason || retOrder.orderStatus}
                          </div>
                        </div>
                        <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-mono text-[10px] font-bold">
                          {retOrder.orderStatus}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Low Stock Alerts Card */}
            <div className="bg-white rounded-2xl p-5 shadow-2xs border border-[#C1C8C2]/40 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                  <span className="text-base font-bold text-[#151D18]">Low Stock Alerts</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-mono text-[10px] font-bold">
                  {lowStockItems.length} Critical
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {lowStockItems.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#717973] font-medium bg-[#EDF6ED]/40 rounded-xl border border-[#C1C8C2]/30">
                    All inventory levels are healthy. No items below critical threshold.
                  </div>
                ) : (
                  lowStockItems.map((item) => (
                    <div 
                      key={item.id} 
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#EDF6ED]/70 hover:bg-[#EDF6ED] transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img 
                          src={item.image} 
                          alt={item.name} 
                          className="w-10 h-10 rounded-lg object-cover bg-white border border-[#C1C8C2]/40 shrink-0" 
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-semibold text-[#151D18] truncate max-w-[130px]">
                            {item.name}
                          </span>
                          <span className="text-[10px] font-mono text-[#717973]">
                            SKU: {item.sku}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0 ml-2">
                        <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-700 font-mono text-[10px] font-bold">
                          {item.stock} units left
                        </span>
                        <Link 
                          to="/dealer/inventory"
                          className="text-[#2C694E] text-[11px] font-bold hover:underline"
                        >
                          Restock
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Store Status Summary Card */}
            <div className="bg-white rounded-2xl p-5 shadow-2xs border border-[#C1C8C2]/40 flex flex-col gap-4">
              <div className="flex items-center justify-between pb-1 border-b border-neutral-100">
                <div className="flex flex-col gap-0.5">
                  <span className="text-base font-bold text-[#151D18]">Store Status</span>
                  <span className="text-xs text-[#717973]">Availability and dispatch compliance</span>
                </div>
                <span className={`w-2.5 h-2.5 rounded-full ${settings.storeOpen ? 'bg-[#2C694E] ring-4 ring-[#AEEECB]' : 'bg-red-500 ring-4 ring-red-100'}`} />
              </div>

              {/* Toggle Switch Container */}
              <div className="p-3 bg-[#EDF6ED] rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-[#2C694E] shadow-2xs">
                    <Store className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-[#151D18] leading-tight">
                      {settings.storeOpen ? 'Store Open' : 'Store Paused'}
                    </span>
                    <span className="text-[11px] text-[#717973]">
                      {settings.storeOpen ? 'Accepting wholesale orders' : 'Orders temporarily paused'}
                    </span>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.storeOpen}
                    onChange={handleToggleStore}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-neutral-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2C694E]" />
                </label>
              </div>

              {/* Metric on Fulfillment SLA */}
              <div className="flex flex-col gap-1.5 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#717973]">Fulfillment SLA (30D)</span>
                  <span className="font-mono font-bold text-[#2C694E]">{settings.fulfillmentSLA || metrics?.fulfillmentSLA || 99.1}% on-time</span>
                </div>
                {/* Linear Meter */}
                <div className="w-full h-2 rounded-full bg-neutral-200 overflow-hidden">
                  <div 
                    className="h-full bg-[#2C694E] rounded-full transition-all duration-500" 
                    style={{ width: `${settings.fulfillmentSLA || metrics?.fulfillmentSLA || 99.1}%` }} 
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#717973] pt-0.5">
                  <span>Target: &gt;98.0%</span>
                  <span className="text-[#2C694E] font-semibold">Top Tier Dealer</span>
                </div>
              </div>

              {/* Operational Hub Mini Specs */}
              <div className="pt-1 grid grid-cols-2 gap-2 text-xs">
                <div className="bg-[#EDF6ED] p-2.5 rounded-xl flex flex-col">
                  <span className="text-[11px] text-[#717973]">Avg Dispatch</span>
                  <span className="font-mono font-bold text-[#151D18] mt-0.5 text-sm">{settings.avgDispatchHours || metrics?.avgDispatchHours || 4.2} hrs</span>
                </div>
                <div className="bg-[#EDF6ED] p-2.5 rounded-xl flex flex-col">
                  <span className="text-[11px] text-[#717973]">Return Rate</span>
                  <span className="font-mono font-bold text-[#2C694E] mt-0.5 text-sm">{settings.returnRatePercent || metrics?.returnRatePercent || 0.42}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DealerLayout>
  );
}

