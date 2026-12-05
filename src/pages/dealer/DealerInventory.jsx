import React, { useState, useEffect, useMemo } from 'react';
import { 
  Boxes, 
  AlertTriangle, 
  AlertOctagon, 
  Search, 
  Download, 
  Plus, 
  Minus, 
  Check, 
  RotateCcw, 
  CheckCircle2
} from 'lucide-react';
import DealerLayout from '../../components/dealer/DealerLayout';
import DealerPageHeader from '../../components/dealer/DealerPageHeader';
import AdminPagination from '../../components/admin/AdminPagination';
import { getDealerInventory, updateStockBySku, syncDealerDataFromApi } from '../../services/dealerService';
import { getActiveDealerId } from '../../utils/auth';

export default function DealerInventory() {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Inline stock edits tracking
  const [editingStock, setEditingStock] = useState({});
  const [savingSku, setSavingSku] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    document.title = 'Warehouse Inventory & Logistics | GROVE Dealer Portal';
    window.scrollTo(0, 0);
    loadProducts();
    const activeId = getActiveDealerId();
    syncDealerDataFromApi(activeId).then(() => {
      loadProducts();
    }).catch(() => {});
  }, []);

  const loadProducts = () => {
    const activeId = getActiveDealerId();
    const list = getDealerInventory(activeId);
    setProducts(list);
    const initialEdits = {};
    list.forEach((p) => {
      initialEdits[p.sku] = p.stock;
    });
    setEditingStock(initialEdits);
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2500);
  };

  // Inline step count
  const handleStepStock = (sku, delta) => {
    setEditingStock((prev) => {
      const current = prev[sku] ?? 0;
      return { ...prev, [sku]: Math.max(0, current + delta) };
    });
  };

  const handleSaveStock = async (sku) => {
    const activeId = getActiveDealerId();
    const val = editingStock[sku];
    setSavingSku(sku);
    try {
      await updateStockBySku(sku, val, activeId);
      loadProducts();
      showToast(`Stock updated to ${val} units`);
    } finally {
      setSavingSku(null);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Product', 'SKU', 'Available Stock', 'Min Threshold', 'Location', 'Status'];
    const rows = products.map((p) => [
      `"${p.name.replace(/"/g, '""')}"`,
      p.sku,
      p.stock,
      p.threshold || 10,
      `"${p.location || 'Depot A • Bay 01'}"`,
      p.stock === 0 ? 'Out of Stock' : p.stock <= (p.threshold || 10) ? 'Low Stock' : 'In Stock'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `grove_inventory_ledger_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Inventory ledger CSV exported.');
  };

  // Filtered & paginated
  const filtered = useMemo(() => products.filter((p) => {
    const matchSearch = 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      p.sku.toLowerCase().includes(searchTerm.toLowerCase());

    const isOutOfStock = p.stock === 0;
    const isLowStock = p.stock > 0 && p.stock <= (p.threshold || 10);
    const isInStock = p.stock > (p.threshold || 10);

    let matchStatus = true;
    if (selectedStatus === 'In Stock') matchStatus = isInStock;
    if (selectedStatus === 'Low Stock') matchStatus = isLowStock;
    if (selectedStatus === 'Out of Stock') matchStatus = isOutOfStock;

    return matchSearch && matchStatus;
  }), [products, searchTerm, selectedStatus]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedStatus, pageSize]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const totalStockCount = products.reduce((acc, p) => acc + (p.stock || 0), 0);
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= (p.threshold || 10)).length;
  const outOfStockCount = products.filter((p) => p.stock === 0).length;

  return (
    <DealerLayout>
      <div className="flex flex-col w-full gap-6 max-w-7xl">
        <DealerPageHeader
          title="Inventory"
          subtitle="Centralized warehouse logistics & stock parity control."
          actions={
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0F1F18] text-xs font-semibold hover:bg-[#F6F8F6] transition-colors border border-[#DDE3DE] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#5A655E]" />
              <span>Export CSV</span>
            </button>
          }
        />

        {/* 3 KPI Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Total Stock */}
          <div className="p-5 rounded-2xl bg-white shadow-2xs border border-[#C1C8C2]/40 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#717973] uppercase tracking-wider">Total Stock</span>
              <div className="w-8 h-8 rounded-lg bg-[#EDF6ED] flex items-center justify-center text-[#012D1D]">
                <Boxes className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-[#151D18] tracking-tight">
                {totalStockCount.toLocaleString('en-IN')}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#AEEECB] text-[#0E5138] font-mono text-[11px] font-bold">
                Live
              </span>
            </div>
            <span className="text-xs text-[#717973] mt-1">Total aggregated warehouse units</span>
          </div>

          {/* Low Stock Alert */}
          <div className="p-5 rounded-2xl bg-white shadow-2xs border border-[#C1C8C2]/40 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#717973] uppercase tracking-wider">Low Stock Alert</span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-700">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-[#151D18] tracking-tight">
                {lowStockCount}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-mono text-[11px] font-bold">
                Reorder suggested
              </span>
            </div>
            <span className="text-xs text-[#717973] mt-1">Falling below safe reorder thresholds</span>
          </div>

          {/* Out of Stock */}
          <div className="p-5 rounded-2xl bg-white shadow-2xs border border-[#C1C8C2]/40 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#717973] uppercase tracking-wider">Out of Stock</span>
              <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center text-red-700">
                <AlertOctagon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-[#151D18] tracking-tight">
                {outOfStockCount}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-mono text-[11px] font-bold">
                Urgent action
              </span>
            </div>
            <span className="text-xs text-[#717973] mt-1">SKUs with 0 available inventory</span>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="p-3 bg-white rounded-2xl border border-[#C1C8C2]/40 shadow-2xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#717973] pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by product name or SKU..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#EDF6ED] text-[#151D18] text-xs sm:text-sm placeholder:text-[#717973] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#2C694E] transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="h-10 px-3 rounded-xl bg-[#EDF6ED] text-[#151D18] text-xs font-semibold focus:outline-none cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>

            {(searchTerm || selectedStatus !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedStatus('All');
                }}
                className="h-10 px-3 text-[#717973] hover:text-[#151D18] text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Inventory Table */}
        <div className="bg-white rounded-2xl border border-[#C1C8C2]/40 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#EDF6ED]/70 border-b border-[#C1C8C2]/40 text-[#717973] uppercase tracking-wider font-semibold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Available Stock</th>
                  <th className="py-3 px-4">Min Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Quick Stock Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {paginatedItems.map((prod) => {
                  const isOut = prod.stock === 0;
                  const isLow = prod.stock > 0 && prod.stock <= (prod.threshold || 10);
                  const currentEditVal = editingStock[prod.sku] ?? prod.stock;

                  return (
                    <tr key={prod.id} className="hover:bg-[#EDF6ED]/60 transition-colors">
                      {/* Product */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <img
                            src={prod.image}
                            alt={prod.name}
                            className="w-11 h-11 rounded-xl object-cover bg-neutral-100 border border-[#C1C8C2]/40 shrink-0"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = '/images/card-agri-clean.png';
                            }}
                          />
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-[#151D18] truncate max-w-[240px]">
                              {prod.name}
                            </span>
                            <span className="text-[11px] text-[#717973] truncate max-w-[240px]">
                              {prod.category} • {prod.subcategory}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* SKU */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-[#151D18] bg-[#EDF6ED] px-2 py-0.5 rounded text-[11px]">
                          {prod.sku}
                        </span>
                      </td>

                      {/* Available Stock & Location */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className={`font-mono font-bold text-sm ${isOut ? 'text-red-700' : isLow ? 'text-amber-800' : 'text-[#151D18]'}`}>
                            {prod.stock}
                          </span>
                          <span className="text-[10px] text-[#717973]">
                            {prod.location || 'Depot A • Bay 14'}
                          </span>
                        </div>
                      </td>

                      {/* Min Stock */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono font-medium text-[#414844]">
                          {prod.threshold || 10} units
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold text-[11px] ${
                          isOut 
                            ? 'bg-red-100 text-red-800' 
                            : isLow 
                            ? 'bg-amber-100 text-amber-900' 
                            : 'bg-[#AEEECB] text-[#0E5138]'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isOut ? 'bg-red-600' : isLow ? 'bg-amber-600' : 'bg-[#2C694E]'}`} />
                          <span>{isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}</span>
                        </span>
                      </td>

                      {/* Quick Stock Action */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Inline Step Counter */}
                          <div className="flex items-center bg-[#EDF6ED] rounded-xl p-0.5 shadow-2xs border border-[#C1C8C2]/40">
                            <button
                              type="button"
                              onClick={() => handleStepStock(prod.sku, -1)}
                              className="w-7 h-7 flex items-center justify-center text-[#717973] hover:text-[#151D18] hover:bg-white rounded-lg transition-colors cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              value={currentEditVal}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10) || 0;
                                setEditingStock({ ...editingStock, [prod.sku]: Math.max(0, val) });
                              }}
                              className="w-12 h-7 text-center font-mono font-bold bg-transparent text-[#151D18] text-xs focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleStepStock(prod.sku, 1)}
                              className="w-7 h-7 flex items-center justify-center text-[#717973] hover:text-[#151D18] hover:bg-white rounded-lg transition-colors cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={savingSku === prod.sku}
                              onClick={() => handleSaveStock(prod.sku)}
                              title="Save Stock Count"
                              className="px-2.5 h-7 flex items-center justify-center gap-1 bg-[#0F291E] text-white hover:bg-[#1B4332] rounded-lg text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Check className="w-3 h-3 stroke-[2.5]" />
                              <span>{savingSku === prod.sku ? '...' : 'Save'}</span>
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <AdminPagination
            currentPage={currentPage}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>

        {/* Toast */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#012D1D] text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
            <CheckCircle2 className="w-4 h-4 text-[#AEEECB]" />
            <span>{toastMessage}</span>
          </div>
        )}
      </div>
    </DealerLayout>
  );
}

