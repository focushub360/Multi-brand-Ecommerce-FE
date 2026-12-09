import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Plus, 
  Search, 
  RotateCcw, 
  Edit3, 
  Trash2, 
  Download, 
  CheckCircle2, 
  AlertCircle,
  Eye
} from 'lucide-react';
import DealerLayout from '../../components/dealer/DealerLayout';
import DealerPageHeader from '../../components/dealer/DealerPageHeader';
import AdminPagination from '../../components/admin/AdminPagination';
import ProductInspectReviewsModal from '../../components/shared/ProductInspectReviewsModal';
import { getDealerProducts, deleteDealerProduct, updateDealerProduct, syncDealerDataFromApi, isDealerKycVerified } from '../../services/dealerService';
import { getActiveDealerId } from '../../utils/auth';

export default function DealerProducts() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') || '';

  const [products, setProducts] = useState([]);
  const [isKycVerified, setIsKycVerified] = useState(() => isDealerKycVerified(getActiveDealerId()));
  const [searchTerm, setSearchTerm] = useState(urlSearch);
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [toastMessage, setToastMessage] = useState('');
  const [inspectProduct, setInspectProduct] = useState(null);

  const loadData = () => {
    const activeId = getActiveDealerId();
    setProducts(getDealerProducts(activeId));
    setIsKycVerified(isDealerKycVerified(activeId));
  };

  useEffect(() => {
    document.title = 'Product Management | GROVE Dealer Portal';
    window.scrollTo(0, 0);
    loadData();
    const activeId = getActiveDealerId();
    syncDealerDataFromApi(activeId, true).then(() => {
      loadData();
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (urlSearch) {
      setSearchTerm(urlSearch);
    }
  }, [urlSearch]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedStatus]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2500);
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to remove "${name}" from your dealer catalog?`)) {
      const activeId = getActiveDealerId();
      const remaining = await deleteDealerProduct(id, activeId);
      setProducts(remaining);
      showToast(`Product "${name}" deleted.`);
    }
  };

  const handleToggleStatus = async (prod) => {
    const activeId = getActiveDealerId();
    const newStatus = prod.status === 'active' ? 'draft' : 'active';
    const updated = await updateDealerProduct(prod._id || prod.id, { status: newStatus }, activeId);
    if (updated) {
      loadData();
      showToast(`Status updated to ${newStatus === 'active' ? 'Active' : 'Draft'}`);
    }
  };

  const handleToggleAcceptingOrders = async (prod) => {
    const activeId = getActiveDealerId();
    const nextAccepting = prod.isAcceptingOrders === false;
    const updated = await updateDealerProduct(
      prod._id || prod.id,
      { isAcceptingOrders: nextAccepting },
      activeId
    );
    if (updated) {
      loadData();
      showToast(
        nextAccepting
          ? `Orders resumed for "${prod.name}".`
          : `Orders paused for "${prod.name}".`
      );
    }
  };

  const handleExportCSV = () => {
    const headers = ['ID', 'Name', 'SKU', 'Category', 'Price', 'Stock', 'Status'];
    const rows = products.map((p) => [
      p.id,
      `"${p.name.replace(/"/g, '""')}"`,
      p.sku,
      `"${p.category}"`,
      p.price,
      p.stock,
      p.status
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `grove_dealer_products_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Catalog CSV exported successfully.');
  };

  // Filtered Products
  const filteredProducts = products.filter((p) => {
    if (!p) return false;
    if (p.status === 'archived' || p.status === 'Archived') return false;
    const matchSearch = 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()));
    
    let matchStatus = true;
    if (selectedStatus === 'Active') matchStatus = p.status === 'active';
    if (selectedStatus === 'Draft') matchStatus = p.status === 'draft';
    if (selectedStatus === 'Out of Stock') matchStatus = p.stock === 0;

    return matchSearch && matchStatus;
  });

  return (
    <DealerLayout>
      <div className="flex flex-col w-full gap-6 max-w-7xl">
        <DealerPageHeader
          title="Products"
          subtitle="Manage product listings, wholesale catalog pricing, and inventory availability across GROVE."
          actions={
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#0F1F18] text-xs font-semibold hover:bg-[#F6F8F6] transition-colors border border-[#DDE3DE] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#5A655E]" />
                <span>Export CSV</span>
              </button>

              {isKycVerified ? (
                <Link
                  to="/dealer/products/add"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A3325] text-white text-xs font-semibold hover:bg-[#07261B] transition-all active:scale-95"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add Product</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled
                title="Complete KYC verification to add products"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B4332]/40 text-white/80 text-xs font-bold cursor-not-allowed opacity-60"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add Product</span>
              </button>
            )}
          </div>
          }
        />

        {!isKycVerified && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-2.5 text-xs">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>KYC Verification Pending:</strong> Adding new products is disabled until your onboarding and KYC verification are approved by GROVE Admin.
            </span>
          </div>
        )}

        {/* Filter and Search Bar */}
        <div className="p-3 bg-white rounded-2xl border border-[#C1C8C2]/40 shadow-2xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Input */}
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

          {/* Filters - Status Only */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="h-10 px-3 rounded-xl bg-[#EDF6ED] text-[#151D18] text-xs font-semibold focus:outline-none cursor-pointer border-r-8 border-transparent"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Draft">Draft</option>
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

        {/* Products Table */}
        <div className="bg-white rounded-2xl border border-[#C1C8C2]/40 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#EDF6ED]/70 border-b border-[#C1C8C2]/40 text-[#717973] uppercase tracking-wider font-semibold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Price &amp; MRP</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Catalog Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize).length > 0 ? (
                  filteredProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((p) => (
                    <tr key={p.id} className="hover:bg-[#EDF6ED]/60 transition-colors">
                      {/* Product Column */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-11 h-11 rounded-xl object-cover bg-neutral-100 border border-[#C1C8C2]/40 shrink-0"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = '/images/card-agri-clean.png';
                            }}
                          />
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-[#151D18] truncate max-w-[240px]">
                              {p.name}
                            </span>
                            <span className="text-[11px] text-[#717973] truncate max-w-[240px]">
                              {p.category} {p.subcategory ? `• ${p.subcategory}` : ''}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* SKU */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-[#012D1D] bg-[#EDF6ED] px-2 py-0.5 rounded text-[11px]">
                          {p.sku}
                        </span>
                      </td>

                      {/* Price */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-mono font-bold text-[#151D18] text-xs">
                            ₹{p.price.toLocaleString('en-IN')}
                          </span>
                          {p.mrp && p.mrp > p.price && (
                            <span className="text-[10px] text-[#717973] line-through">
                              MRP ₹{p.mrp.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Stock */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className={`font-mono font-bold ${p.stock <= p.threshold ? 'text-red-700' : 'text-[#151D18]'}`}>
                            {p.stock} units
                          </span>
                          <span className="text-[10px] text-[#717973]">
                            Min alert: {p.threshold || 10}
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(p)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold text-[11px] transition-colors cursor-pointer ${
                              p.status === 'active'
                                ? 'bg-[#AEEECB] text-[#0E5138]'
                                : 'bg-neutral-100 text-neutral-600'
                            }`}
                            title="Click to toggle listing status"
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${p.status === 'active' ? 'bg-[#2C694E]' : 'bg-neutral-400'}`} />
                            <span>{p.status === 'active' ? 'Active' : 'Draft'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleAcceptingOrders(p)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold text-[10px] border transition-colors cursor-pointer ${
                              p.isAcceptingOrders === false
                                ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            }`}
                            title="Click to pause or resume customer orders for this product"
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${p.isAcceptingOrders === false ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                            <span>{p.isAcceptingOrders === false ? 'Orders Stopped' : 'Accepting Orders'}</span>
                          </button>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectProduct(p)}
                            className="p-1.5 text-neutral-500 hover:text-[#012D1D] hover:bg-[#EDF6ED] rounded-lg transition-colors cursor-pointer"
                            title="Inspect Product & Reviews"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <Link
                            to={`/dealer/products/edit/${p._id || p.id}`}
                            className="p-1.5 text-[#2C694E] hover:bg-[#EDF6ED] rounded-lg transition-colors inline-flex items-center gap-1 text-xs font-semibold"
                            title="Edit Product"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Edit</span>
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleDelete(p._id || p.id, p.name)}
                            className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-[#717973]">
                      <AlertCircle className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
                      <p className="font-semibold text-sm">No products found</p>
                      <p className="text-xs text-neutral-500 mt-1">Try adjusting your filters or search keywords.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <AdminPagination
            currentPage={currentPage}
            totalItems={filteredProducts.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#012D1D] text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
            <CheckCircle2 className="w-4 h-4 text-[#AEEECB]" />
            <span>{toastMessage}</span>
          </div>
        )}

        <ProductInspectReviewsModal
          isOpen={Boolean(inspectProduct)}
          product={inspectProduct}
          mode="dealer"
          onClose={() => setInspectProduct(null)}
        />
      </div>
    </DealerLayout>
  );
}

