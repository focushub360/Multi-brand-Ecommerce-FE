import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  TrendingUp, 
  BarChart3, 
  Download, 
  ChevronRight, 
  ArrowUpRight, 
  Receipt, 
  Eye, 
  ShieldCheck, 
  Activity, 
  Clock, 
  Users, 
  RefreshCw,
  Package
} from 'lucide-react';
import DealerLayout from '../../components/dealer/DealerLayout';
import AdminPagination from '../../components/admin/AdminPagination';
import {
  getDealerAnalytics,
  fetchDealerAnalytics,
  getDealerOrders,
  syncDealerDataFromApi
} from '../../services/dealerService';
import { getActiveDealerId } from '../../utils/auth';
import { dealerApi } from '../../services/apiClient';

export default function DealerAnalytics() {
  const [timeRange, setTimeRange] = useState('30D');
  const [activeChartTab, setActiveChartTab] = useState('revenue');
  const [analyticsData, setAnalyticsData] = useState(() => getDealerAnalytics(getActiveDealerId(), '30D'));
  const [isLoading, setIsLoading] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [skuPage, setSkuPage] = useState(1);
  const [skuPageSize, setSkuPageSize] = useState(10);

  useEffect(() => {
    document.title = 'Analytics & Insights | GROVE Dealer Portal';
    window.scrollTo(0, 0);
    const activeId = getActiveDealerId();
    
    // 1. Instant local render
    setAnalyticsData(getDealerAnalytics(activeId, timeRange));

    // 2. Fetch live data from backend MongoDB
    let isMounted = true;
    setIsLoading(true);
    fetchDealerAnalytics(activeId, timeRange)
      .then((live) => {
        if (isMounted && live) {
          setAnalyticsData(live);
        }
      })
      .catch((err) => {
        console.warn('Live analytics fetch warning:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    dealerApi.getProfile()
      .then((res) => {
        if (!isMounted) return;
        const profile = res?.dealer || res?.data || res;
        if (profile?.lastAnalyticsSyncedAt) {
          setLastSyncedAt(new Date(profile.lastAnalyticsSyncedAt));
        }
      })
      .catch(() => {});

    return () => { isMounted = false; };
  }, [timeRange]);

  const handleRefresh = async () => {
    const activeId = getActiveDealerId();
    setIsLoading(true);
    try {
      await syncDealerDataFromApi(activeId, true);
      const live = await fetchDealerAnalytics(activeId, timeRange);
      if (live) {
        setAnalyticsData(live);
      } else {
        setAnalyticsData(getDealerAnalytics(activeId, timeRange));
      }
      const syncRes = await dealerApi.recordSync('analytics');
      const persisted = syncRes?.lastAnalyticsSyncedAt || syncRes?.data?.lastAnalyticsSyncedAt;
      setLastSyncedAt(persisted ? new Date(persisted) : new Date());
    } catch {
      setLastSyncedAt(new Date());
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = () => {
    const activeId = getActiveDealerId();
    const allOrders = getDealerOrders(activeId);
    let days = 30;
    if (timeRange === '7D') days = 7;
    else if (timeRange === '90D') days = 90;
    else if (timeRange === '1Y') days = 365;

    const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
    const orders = allOrders.filter((o) => {
      if (!o.createdAt && !o.placedAt) return true;
      const t = new Date(o.createdAt || o.placedAt).getTime();
      return !isNaN(t) ? t >= cutoff : true;
    });

    const headers = [
      'Order ID',
      'Placed Date',
      'Customer Name',
      'City',
      'State',
      'Product Name',
      'SKU',
      'Category',
      'Qty',
      'Subtotal (INR)',
      'Status',
      'Payment'
    ];

    const rows = [headers.join(',')];
    orders.forEach((o) => {
      const items = o.items && o.items.length > 0 ? o.items : [o.product];
      items.forEach((item) => {
        rows.push([
          o.orderNumber || o.id,
          `"${o.placedAt || ''}"`,
          `"${(o.customer?.name || '').replace(/"/g, '""')}"`,
          `"${(o.customer?.city || '').replace(/"/g, '""')}"`,
          `"${(o.customer?.state || '').replace(/"/g, '""')}"`,
          `"${(item?.name || '').replace(/"/g, '""')}"`,
          item?.sku || '',
          `"${item?.category || ''}"`,
          item?.quantity || 1,
          item?.subtotal || item?.price || o.amount,
          o.orderStatus,
          o.paymentStatus
        ].join(','));
      });
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent(rows.join('\r\n'));
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', `grove_dealer_analytics_${activeId}_${timeRange}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const kpis = analyticsData?.kpis || [];
  const monthlyData = analyticsData?.monthlyRevenueData || [];
  const categoryBreakdown = analyticsData?.categoryBreakdown || [];
  const topProducts = analyticsData?.topProducts || [];
  const slaHealth = analyticsData?.slaHealth || {
    compliance: '0%',
    avgDispatchHours: '—',
    repeatBuyers: '0%',
    inventoryParity: '0 Products'
  };

  const maxRev = Math.max(...monthlyData.map(d => d.revenue || 0), 1);
  const maxOrders = Math.max(...monthlyData.map(d => d.orders || 0), 1);

  return (
    <DealerLayout>
      <div className="flex flex-col w-full gap-6 max-w-7xl">
        {/* Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-[#DDE3DE]">
          <div className="flex flex-col gap-1">
            <h1 className="text-xl sm:text-2xl lg:text-[26px] font-semibold text-[#0F1F18] tracking-[-0.02em]">
              Analytics
            </h1>
            <p className="text-xs sm:text-sm text-[#5A655E]">
              Revenue trends, category velocity, and fulfillment SLAs.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 self-start md:self-auto flex-wrap">
            {lastSyncedAt && (
              <span className="text-[11px] font-medium text-[#5A655E] bg-white border border-[#DDE3DE] px-2.5 py-1.5 rounded-xl tabular-nums">
                Last synced {lastSyncedAt.toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
              </span>
            )}
            {/* Time range selector */}
            <div className="bg-white border border-[#DDE3DE] rounded-xl p-1 flex items-center">
              {['7D', '30D', '90D', '1Y'].map((range) => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    timeRange === range
                      ? 'bg-[#0A3325] text-white'
                      : 'text-[#5A655E] hover:text-[#0F1F18]'
                  }`}
                  type="button"
                >
                  {range}
                </button>
              ))}
            </div>

            <button
              onClick={handleRefresh}
              disabled={isLoading}
              title="Sync live analytics from database"
              className="h-10 px-3.5 rounded-xl border border-[#DDE3DE] bg-white hover:bg-[#F6F8F6] text-[#0F1F18] text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50"
              type="button"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#0A3325]' : 'text-[#5A655E]'}`} />
              <span>{isLoading ? 'Syncing...' : 'Live Sync'}</span>
            </button>

            <button
              onClick={handleExport}
              title="Download RFC-4180 CSV export of orders and revenue metrics"
              className="h-10 px-4 rounded-xl border border-[#C1C8C2]/60 bg-white hover:bg-[#EDF6ED] text-[#012D1D] text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 shadow-2xs cursor-pointer active:scale-95"
              type="button"
            >
              <Download className="w-4 h-4 text-[#717973]" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* 4 Performance KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {kpis.map((kpi, idx) => {
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl p-5 sm:p-6 flex flex-col justify-between shadow-2xs border border-[#C1C8C2]/40 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <span className="text-xs sm:text-sm font-semibold text-[#717973]">{kpi.title}</span>
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#AEEECB]/60 text-[#0E5138] font-mono text-xs font-bold">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    {kpi.change}
                  </span>
                </div>
                <div className="mt-4 flex flex-col gap-1">
                  <div className="text-2xl sm:text-3xl font-extrabold text-[#151D18] tracking-tight">
                    {typeof kpi.value === 'string' ? kpi.value.replace(/%%+/g, '%') : kpi.value}
                  </div>
                  <span className="text-xs text-[#717973]">{kpi.subtext}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Revenue Velocity Chart + Fulfillment SLAs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Visual Chart (8 cols) */}
          <div className="lg:col-span-8 bg-white rounded-2xl p-5 sm:p-6 shadow-2xs border border-[#C1C8C2]/40 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#C1C8C2]/30">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#151D18]">Revenue & Order Trajectory</h2>
                <p className="text-xs text-[#717973] mt-0.5">
                  {timeRange === '7D' && 'Daily gross sales trajectory over the past 7 days'}
                  {timeRange === '30D' && 'Weekly gross sales trajectory over the past 30 days'}
                  {timeRange === '90D' && 'Monthly gross sales trajectory over the past 90 days'}
                  {timeRange === '1Y' && 'Monthly gross sales trajectory over the past year'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveChartTab('revenue')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    activeChartTab === 'revenue'
                      ? 'bg-[#AEEECB] text-[#0E5138]'
                      : 'bg-[#F3FCF3] text-[#717973] hover:text-[#151D18]'
                  }`}
                >
                  Revenue (₹)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveChartTab('orders')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    activeChartTab === 'orders'
                      ? 'bg-[#AEEECB] text-[#0E5138]'
                      : 'bg-[#F3FCF3] text-[#717973] hover:text-[#151D18]'
                  }`}
                >
                  Order Count
                </button>
              </div>
            </div>

            {/* Bar Chart Visualization */}
            <div className="pt-2 flex flex-col gap-4">
              <div className="flex items-end justify-between gap-1 sm:gap-3 h-56 pt-6 px-2 overflow-x-auto">
                {monthlyData.map((d, index) => {
                  const heightPercent = activeChartTab === 'revenue'
                    ? Math.round((d.revenue / maxRev) * 100)
                    : Math.round(((d.orders || 0) / maxOrders) * 100);

                  const isLatest = index === monthlyData.length - 1;

                  return (
                    <div key={`${d.month}-${index}`} className="flex-1 min-w-[32px] max-w-[56px] flex flex-col items-center gap-2 h-full justify-end group">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity font-mono text-[11px] font-bold text-[#012D1D] bg-[#AEEECB] px-2 py-0.5 rounded shadow-2xs mb-1 whitespace-nowrap">
                        {activeChartTab === 'revenue' 
                          ? (d.revenue >= 100000 ? `₹${(d.revenue / 100000).toFixed(2)}L` : `₹${Number(d.revenue || 0).toLocaleString('en-IN')}`)
                          : `${d.orders || 0} orders`}
                      </div>
                      <div className="w-full bg-[#F3FCF3] rounded-t-xl overflow-hidden flex flex-col justify-end h-full">
                        <div
                          style={{ height: `${Math.max(4, heightPercent)}%` }}
                          className={`w-full rounded-t-xl transition-all duration-500 ${
                            isLatest ? 'bg-[#012D1D]' : 'bg-[#2C694E] hover:bg-[#012D1D]'
                          }`}
                        ></div>
                      </div>
                      <span className={`font-mono text-[10px] sm:text-xs truncate max-w-full text-center ${isLatest ? 'text-[#012D1D] font-bold' : 'text-[#717973]'}`}>
                        {d.month}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-4 border-t border-[#C1C8C2]/30 text-[#717973] text-xs gap-2">
                <span>
                  Top revenue category:{' '}
                  <strong className="text-[#151D18] font-semibold">
                    {analyticsData?.fastestCategory?.name || categoryBreakdown[0]?.name || 'No orders yet'}
                    {analyticsData?.fastestCategory?.share ? ` (${analyticsData.fastestCategory.share})` : ''}
                  </strong>
                </span>
                <span className="font-mono text-[#2C694E] font-bold">
                  Active Filter: {timeRange}
                </span>
              </div>
            </div>
          </div>

          {/* Fulfillment & SLA Reliability (4 cols) */}
          <div className="lg:col-span-4 bg-white rounded-2xl p-5 sm:p-6 shadow-2xs border border-[#C1C8C2]/40 flex flex-col gap-4">
            <h2 className="text-base sm:text-lg font-bold text-[#151D18] pb-3 border-b border-[#C1C8C2]/30">
              Operations & SLA Health
            </h2>

            <div className="flex flex-col gap-3">
              <div className="p-3.5 rounded-xl bg-[#F3FCF3] border border-[#C1C8C2]/30 flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#717973] uppercase tracking-wider block font-semibold">Dispatch Compliance</span>
                  <span className="text-xl sm:text-2xl font-bold text-[#012D1D]">{slaHealth.compliance}</span>
                </div>
                <span className={`px-2.5 py-1 rounded-full font-mono text-xs font-bold ${
                  analyticsData?.isVerified
                    ? 'bg-[#AEEECB] text-[#0E5138]'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {analyticsData?.isVerified ? 'Verified' : 'Pending KYC'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F3FCF3] border border-[#C1C8C2]/30 flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#717973] uppercase tracking-wider block font-semibold">Avg Handover SLA</span>
                  <span className="text-xl sm:text-2xl font-bold text-[#151D18]">{slaHealth.avgDispatchHours}</span>
                </div>
                <Clock className="w-5 h-5 text-[#2C694E]" />
              </div>

              <div className="p-3.5 rounded-xl bg-[#F3FCF3] border border-[#C1C8C2]/30 flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#717973] uppercase tracking-wider block font-semibold">B2B Repeat Buyers</span>
                  <span className="text-xl sm:text-2xl font-bold text-[#151D18]">{slaHealth.repeatBuyers}</span>
                </div>
                <Users className="w-5 h-5 text-[#2C694E]" />
              </div>

              <div className="p-3.5 rounded-xl bg-[#F3FCF3] border border-[#C1C8C2]/30 flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#717973] uppercase tracking-wider block font-semibold">Inventory Parity</span>
                  <span className="text-xl sm:text-2xl font-bold text-[#151D18]">{slaHealth.inventoryParity}</span>
                </div>
                <RefreshCw className="w-5 h-5 text-[#2C694E]" />
              </div>
            </div>
          </div>
        </div>

        {/* Top Selling Products */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-2xs border border-[#C1C8C2]/40 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#C1C8C2]/30">
            <h2 className="text-base sm:text-lg font-bold text-[#151D18]">Top Performing Catalog SKUs</h2>
            <Link to="/dealer/products" className="text-[#2C694E] text-xs font-bold hover:underline">
              View Full Catalog
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead className="bg-[#EDF6ED]/70 border-b border-[#C1C8C2]/40 text-[#414844] text-[11px] sm:text-xs font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Product</th>
                  <th className="py-2.5 px-3">Units Sold</th>
                  <th className="py-2.5 px-3">Gross Revenue</th>
                  <th className="py-2.5 px-3 text-right">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C1C8C2]/30">
                {topProducts.slice((skuPage - 1) * skuPageSize, skuPage * skuPageSize).map((p) => (
                  <tr key={p.sku} className="hover:bg-[#F3FCF3]/60">
                    <td className="py-3 px-3">
                      <div className="flex flex-col">
                        <span className="font-semibold text-xs sm:text-sm text-[#151D18] truncate max-w-[220px]">
                          {p.name}
                        </span>
                        <span className="font-mono text-[11px] text-[#717973]">{p.sku}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-[#151D18]">
                      {p.unitsSold}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-[#012D1D]">
                      {p.revenue}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold ${
                        p.stockLeft < 10
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-[#EDF6ED] text-[#151D18]'
                      }`}>
                        {p.stockLeft} units
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <AdminPagination
            currentPage={skuPage}
            totalItems={topProducts.length}
            pageSize={skuPageSize}
            onPageChange={setSkuPage}
            onPageSizeChange={(size) => {
              setSkuPageSize(size);
              setSkuPage(1);
            }}
          />
        </div>
      </div>
    </DealerLayout>
  );
}
