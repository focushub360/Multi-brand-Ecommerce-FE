import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Bookmark, 
  Upload, 
  Trash2, 
  Check, 
  Sparkles, 
  RefreshCw, 
  ChevronDown, 
  ChevronUp, 
  AlertCircle,
  Eye,
  Lock
} from 'lucide-react';
import DealerLayout from '../../components/dealer/DealerLayout';
import DealerProductExtraSections, { buildSpecsRecord, normalizeVariantsForPayload, getVariantPricingSummary } from '../../components/dealer/DealerProductExtraSections';
import { addDealerProduct, getDealerStoreSettings, isDealerKycVerified } from '../../services/dealerService';
import { getActiveDealerId, getStoredDealer } from '../../utils/auth';
import { RETURNABLE_TYPE_OPTIONS, RETURN_WINDOW_OPTIONS, GENERAL_RETURN_REASONS, DAMAGE_ONLY_RETURN_REASONS } from '../../utils/returnPolicy';
import { fetchLiveSubcategoriesForKey } from '../../utils/categoryRouting';
import { resolveDirectImageUrl, verifyImageLoadable } from '../../utils/imageUrl';

const SUBCATEGORIES_BY_CATEGORY = {
  'Agriculture & Farming': [
    'Hybrid Seeds',
    'Fertilizers & Soil Nutrition',
    'Crop Protection',
    'Irrigation & Drip Systems',
    'Solar Pumps',
    'Farm Machinery'
  ],
  'Electronics & Gadgets': [
    'Smart Sensors & IoT',
    'Drones & Robotics',
    'Audio & Headphones',
    'Laptops & Computers',
    'Wearables & Smartwatches',
    'Keyboards & Accessories'
  ],
  'Automotive & Spare Parts': [
    'Braking Systems',
    'Tires & Wheels',
    'Suspension & Steering',
    'Electrical & Battery',
    'Engine & Drivetrain',
    'Spares & Accessories'
  ],
  'Groceries': [
    'Fresh Produce & Vegetables',
    'Grains, Pulses & Rice',
    'Cold-Pressed Oils & Ghee',
    'Spices & Condiments',
    'Dairy & Pantry Staples'
  ]
};

export default function AddProduct() {
  const navigate = useNavigate();
  const activeId = getActiveDealerId();
  const dealerSettings = getDealerStoreSettings(activeId);
  const storedDealer = getStoredDealer();
  const isKycVerified = isDealerKycVerified(activeId);

  // Determine authorized category
  const authorizedCategory = 
    storedDealer?.primaryCategoryName ||
    storedDealer?.primaryCategory ||
    dealerSettings?.businessCategory || 
    dealerSettings?.primaryCategory ||
    (storedDealer?.email?.includes('hub') ? 'Electronics & Gadgets' : 'Agriculture & Farming');

  const fallbackSubcategories =
    SUBCATEGORIES_BY_CATEGORY[authorizedCategory] || SUBCATEGORIES_BY_CATEGORY['Agriculture & Farming'];
  const [availableSubcategories, setAvailableSubcategories] = useState(fallbackSubcategories);

  useEffect(() => {
    let mounted = true;
    fetchLiveSubcategoriesForKey(authorizedCategory)
      .then(({ category, subcategories }) => {
        if (!mounted) return;
        if (subcategories.length > 0) {
          setAvailableSubcategories(subcategories);
          setFormData((prev) => ({
            ...prev,
            category: category?.name || prev.category,
            subcategory: subcategories.includes(prev.subcategory) ? prev.subcategory : subcategories[0]
          }));
        } else if (category?.name) {
          setFormData((prev) => ({ ...prev, category: category.name }));
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [authorizedCategory]);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: authorizedCategory,
    subcategory: availableSubcategories[0] || 'Hybrid Seeds',
    sellingPrice: '',
    mrpPrice: '',
    gstRate: '18',
    sku: '',
    stock: '',
    threshold: '10',
    status: 'active',
    isAcceptingOrders: true,
    brand: '',
    modelNumber: '',
    hsnCode: '',
    highlights: [],
    variants: [],
    inTheBox: '',
    countryOfOrigin: 'India',
    manufacturer: '',
    netWeight: '',
    customSpecs: [],
    deliveryDays: '3 - 5 Business Days',
    dispatchTime: 'Dispatched within 24 Hours',
    shippingFee: 'FREE Delivery',
    hasWarranty: false,
    warranty: '',
    returnType: 'RETURN_AND_REFUND',
    allowedReturnTypes: ['RETURN_AND_REFUND'],
    allowedReturnReasons: DAMAGE_ONLY_RETURN_REASONS,
    returnWindowDays: 7,
    images: []
  });

  const [specsOpen, setSpecsOpen] = useState(true);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [quickFillSuccess, setQuickFillSuccess] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imageUrlError, setImageUrlError] = useState('');
  const [isCheckingImageUrl, setIsCheckingImageUrl] = useState(false);
  const [failedPreviewUrls, setFailedPreviewUrls] = useState({});
  const fileInputRef = useRef(null);

  const handleAddImageUrl = async () => {
    const resolved = resolveDirectImageUrl(imageUrlInput);
    if (!resolved) return;
    setImageUrlError('');
    setIsCheckingImageUrl(true);
    try {
      await verifyImageLoadable(resolved);
      setFormData((prev) => ({
        ...prev,
        images: prev.images.includes(resolved) ? prev.images : [...prev.images, resolved]
      }));
      setFailedPreviewUrls((prev) => {
        const next = { ...prev };
        delete next[resolved];
        return next;
      });
      setImageUrlInput('');
    } catch (err) {
      setImageUrlError(err.message || 'Could not load image from this link.');
    } finally {
      setIsCheckingImageUrl(false);
    }
  };

  const handleQuickFill = () => {
    const isAgri = authorizedCategory.includes('Agri');
    const isElec = authorizedCategory.includes('Elect');
    const isAuto = authorizedCategory.includes('Auto');
    const rand = Math.floor(1000 + Math.random() * 9000);

    let sampleData;
    if (isElec) {
      sampleData = {
        name: 'Smart Precision Agri Telemetry Soil Moisture & Temp Sensor Hub',
        description: 'Solar-powered IoT multi-depth soil moisture, EC salinity, and ambient temperature telemetry probe with Bluetooth 5.0 and 4G GSM cloud uplink for real-time agronomy analytics.',
        category: authorizedCategory,
        subcategory: availableSubcategories[0] || 'Smart Sensors & IoT',
        sellingPrice: '6899',
        mrpPrice: '8500',
        gstRate: '18',
        sku: `SKU-EL-TEST-${rand}`,
        stock: '25',
        threshold: '5',
        status: 'active',
        isAcceptingOrders: true,
        brand: 'AgroPulse',
        modelNumber: `AP-IOT-${rand}`,
        hsnCode: '9027',
        highlights: ['Solar-powered IP67 weatherproof enclosure', '4G GSM & Bluetooth 5.0 real-time telemetry'],
        inTheBox: '1 Telemetry Probe, Solar Panel, Mounting Kit',
        countryOfOrigin: 'India',
        manufacturer: 'AgroPulse Smart Systems',
        netWeight: '1.2 kg',
        customSpecs: [
          { key: 'Material', value: 'Weatherproof Anodized Stainless Steel & UV-Stabilized ABS' },
          { key: 'Probe Depth', value: '300 mm' },
          { key: 'Connectivity', value: 'RS485 Modbus RTU / 4G GSM' }
        ],
        deliveryDays: '2 - 4 Business Days',
        dispatchTime: 'Dispatched within 24 Hours',
        shippingFee: 'FREE Express Delivery',
        hasWarranty: true,
        warranty: '1 Year Manufacturer Warranty',
        returnType: 'DAMAGED_ONLY',
        allowedReturnTypes: ['DAMAGED_ONLY', 'REPLACEMENT_ONLY'],
        allowedReturnReasons: DAMAGE_ONLY_RETURN_REASONS,
        returnWindowDays: 7,
        images: ['https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=500&q=80']
      };
    } else if (isAuto) {
      sampleData = {
        name: 'Heavy Duty Multi-Row Ceramic Clutch Plate Assembly 280mm',
        description: 'High-friction sintered ceramic commercial clutch disc with heavy-duty dual dampener springs engineered for multi-axle agricultural haulers and commercial tractors under maximum continuous load.',
        category: authorizedCategory,
        subcategory: availableSubcategories[0] || 'Braking Systems',
        sellingPrice: '4850',
        mrpPrice: '6200',
        gstRate: '18',
        sku: `SKU-AU-TEST-${rand}`,
        stock: '30',
        threshold: '8',
        status: 'active',
        isAcceptingOrders: true,
        brand: 'TorqueMaster OEM',
        modelNumber: `TM-280-${rand}`,
        hsnCode: '8708',
        highlights: ['High-friction sintered ceramic discs', 'Engineered for 750 Nm continuous torque'],
        inTheBox: '1 Clutch Plate Assembly',
        countryOfOrigin: 'India',
        manufacturer: 'TorqueMaster Auto Components',
        netWeight: '4.8 kg',
        customSpecs: [
          { key: 'Material', value: 'Sintered Ceramic & Forged Manganese Alloy' },
          { key: 'Diameter', value: '280 mm, 10 Splines' },
          { key: 'Max Torque', value: '750 Nm' }
        ],
        deliveryDays: '3 - 5 Business Days',
        dispatchTime: 'Dispatched within 24 Hours',
        shippingFee: 'FREE Delivery',
        hasWarranty: true,
        warranty: '1 Year Manufacturer Warranty',
        returnType: 'REPLACEMENT_ONLY',
        allowedReturnTypes: ['REPLACEMENT_ONLY'],
        allowedReturnReasons: DAMAGE_ONLY_RETURN_REASONS,
        returnWindowDays: 7,
        images: ['https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=500&q=80']
      };
    } else {
      sampleData = {
        name: 'TurboHarvest Pressure-Compensating Drip Irrigation Lateral Kit (16mm, 400m)',
        description: 'Commercial grade UV-stabilized virgin LLDPE drip irrigation lateral tubing with integrated 2.0 LPH non-draining pressure compensating emitters spaced at 40cm intervals for row crops and orchards.',
        category: authorizedCategory,
        subcategory: availableSubcategories[3] || availableSubcategories[0] || 'Irrigation & Drip Systems',
        sellingPrice: '3499',
        mrpPrice: '4200',
        gstRate: '18',
        sku: `SKU-AG-TEST-${rand}`,
        stock: '40',
        threshold: '10',
        status: 'active',
        isAcceptingOrders: true,
        brand: 'TurboHarvest',
        modelNumber: `TH-16-${rand}`,
        hsnCode: '8424',
        highlights: ['UV-stabilized virgin LLDPE lateral', '2.0 LPH pressure compensating emitters'],
        inTheBox: '400m Drip Lateral Coil, End Caps',
        countryOfOrigin: 'India',
        manufacturer: 'TurboHarvest Irrigation',
        netWeight: '14 kg',
        customSpecs: [
          { key: 'Material', value: '100% Virgin LLDPE Polymer' },
          { key: 'Pipe Size', value: '16 mm Outer Diameter' },
          { key: 'Flow Rate', value: '2.0 LPH per Emitter (0.8 - 3.5 Bar)' }
        ],
        deliveryDays: '3 - 5 Business Days',
        dispatchTime: 'Dispatched within 24 Hours',
        shippingFee: 'FREE Delivery',
        hasWarranty: true,
        warranty: '2 Years Manufacturer Warranty',
        returnType: 'RETURN_AND_REFUND',
        allowedReturnTypes: ['RETURN_AND_REFUND', 'REPLACEMENT_ONLY'],
        allowedReturnReasons: GENERAL_RETURN_REASONS,
        returnWindowDays: 7,
        images: ['/images/prod-drip.png']
      };
    }

    setFormData(sampleData);
    setErrors({});
    setQuickFillSuccess(true);
    setTimeout(() => setQuickFillSuccess(false), 3000);
  };

  const calculateDiscount = () => {
    const sp = parseFloat(formData.sellingPrice) || 0;
    const mrp = parseFloat(formData.mrpPrice) || 0;
    if (mrp > 0 && mrp > sp) {
      return Math.round(((mrp - sp) / mrp) * 100);
    }
    return 0;
  };

  const discountPercent = calculateDiscount();

  const handleGenerateSku = () => {
    const rand = Math.floor(1000 + Math.random() * 9000);
    const prefix = formData.category.startsWith('Agri') ? 'AGR' : formData.category.startsWith('Auto') ? 'AUT' : 'ELC';
    setFormData((prev) => ({ ...prev, sku: `${prefix}-GEN-${rand}` }));
  };

  const handleRemoveImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleSetPrimaryImage = (index) => {
    setFormData((prev) => {
      const target = prev.images[index];
      if (!target || index === 0) return prev;
      return {
        ...prev,
        images: [target, ...prev.images.filter((_, i) => i !== index)]
      };
    });
  };

  const compressImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const rawDataUrl = event.target.result;
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            const maxDim = 800;

            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
            resolve(dataUrl);
          } catch {
            resolve(rawDataUrl);
          }
        };
        img.onerror = () => resolve(rawDataUrl);
        img.src = rawDataUrl;
      };
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    });
  };

  const handleImageFiles = async (files) => {
    if (!files || !files.length) return;
    const validFiles = Array.from(files).filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|bmp|svg|jfif)$/i.test(f.name || '')
    );
    if (!validFiles.length) {
      setImageUrlError('Please select valid image files (PNG, JPG, JPEG, WEBP).');
      return;
    }

    setImageUrlError('');
    try {
      const compressedUrls = await Promise.all(validFiles.map(compressImage));
      setFormData((prev) => ({
        ...prev,
        images: [...prev.images, ...compressedUrls]
      }));
    } catch (err) {
      setImageUrlError(err.message || 'Unable to process selected image.');
    }
  };

  const handleFileChange = (e) => {
    handleImageFiles(e.target.files);
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer?.files) {
      handleImageFiles(e.dataTransfer.files);
    }
  };

  const variantSummary = getVariantPricingSummary(
    formData.variants,
    formData.sellingPrice,
    formData.mrpPrice,
    formData.stock
  );

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Product name is required';
    if (!formData.sku.trim()) errs.sku = 'SKU code is required';
    if (variantSummary.hasVariants) {
      const invalidVar = formData.variants.some((v) => !v.price || Number(v.price) <= 0);
      if (invalidVar) errs.sellingPrice = 'Every configured variant must have a valid selling price';
    } else {
      if (!formData.sellingPrice || Number(formData.sellingPrice) <= 0) {
        errs.sellingPrice = 'Valid selling price is required';
      }
      if (formData.mrpPrice && Number(formData.mrpPrice) < Number(formData.sellingPrice)) {
        errs.mrpPrice = 'MRP cannot be less than selling price';
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (publishStatus) => {
    setSaveError('');
    if (!validate()) return;
    setIsSubmitting(true);

    const defaultImg = formData.category.includes('Elect')
      ? 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=500&q=80'
      : formData.category.includes('Auto')
      ? '/images/prod-brakepads.png'
      : '/images/prod-drip.png';

    const builtSpecs = buildSpecsRecord(formData);
    const productPayload = {
      name: formData.name.trim(),
      brand: formData.brand?.trim() || undefined,
      description: formData.description.trim() || `${formData.name.trim()} - verified product listed on GROVE.`,
      category: formData.category,
      subcategory: formData.subcategory,
      price: variantSummary.price,
      mrp: variantSummary.mrp,
      originalPrice: variantSummary.mrp,
      discount: variantSummary.discount,
      gstRate: Number(formData.gstRate) || 18,
      sku: formData.sku.trim().toUpperCase(),
      stock: variantSummary.stock,
      threshold: Number(formData.threshold) || 10,
      status: publishStatus === 'draft' ? 'Draft' : 'Active',
      isAcceptingOrders: formData.isAcceptingOrders !== false,
      highlights: Array.isArray(formData.highlights) ? formData.highlights.filter(Boolean) : [],
      variants: normalizeVariantsForPayload(
        formData.variants,
        formData.sellingPrice,
        formData.mrpPrice,
        formData.stock
      ),
      warranty: formData.hasWarranty ? (formData.warranty || '').trim() : '',
      deliveryInfo: {
        standardDays: (formData.deliveryDays || '3 - 5 Business Days').trim(),
        dispatchTime: (formData.dispatchTime || 'Dispatched within 24 Hours').trim(),
        shippingFee: (formData.shippingFee || 'FREE Delivery').trim()
      },
      specs: builtSpecs,
      specifications: builtSpecs,
      returnPolicy: {
        returnType: (formData.allowedReturnTypes?.includes('NO_RETURN') ? 'NO_RETURN' : formData.allowedReturnTypes?.[0]) || formData.returnType || 'RETURN_AND_REFUND',
        allowedReturnTypes: formData.allowedReturnTypes?.length ? formData.allowedReturnTypes : [formData.returnType || 'RETURN_AND_REFUND'],
        allowedReturnReasons: formData.allowedReturnTypes?.includes('NO_RETURN') ? [] : (formData.allowedReturnReasons || []),
        returnWindowDays: formData.allowedReturnTypes?.includes('NO_RETURN') ? 0 : Number(formData.returnWindowDays || 7)
      },
      image: formData.images[0] || defaultImg,
      images: formData.images.length > 0 ? formData.images : [defaultImg]
    };

    try {
      await addDealerProduct(productPayload, getActiveDealerId());
      navigate('/dealer/products');
    } catch (err) {
      setSaveError(err?.data?.message || err?.message || 'Failed to save product. Please check your details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DealerLayout>
      <div className="flex flex-col w-full gap-6 relative">
        {/* Quick Fill Success Toast */}
        {quickFillSuccess && (
          <div className="fixed top-20 right-6 z-50 bg-[#012D1D] text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-semibold animate-fade-in border border-[#AEEECB]/40">
            <Sparkles className="w-4 h-4 text-[#AEEECB]" />
            <span>Test product fields autofilled for {formData.category}!</span>
          </div>
        )}

        {saveError && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {/* Top Action & Nav Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <Link
              to="/dealer/products"
              className="inline-flex items-center gap-1.5 text-[#2C694E] hover:text-[#012D1D] text-xs font-semibold group transition-colors"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
              <span>Back to Products</span>
            </Link>
            <div className="mt-0.5">
              <h1 className="text-xl sm:text-2xl font-bold text-[#151D18] tracking-tight">
                Add New Product
              </h1>
              <p className="text-xs sm:text-sm text-[#717973] mt-0.5">
                Add product information to your GROVE marketplace catalog.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            {/* Quick Fill Test Product Button */}
            <button
              type="button"
              onClick={handleQuickFill}
              className="h-10 px-3.5 rounded-xl bg-[#EDF6ED] border border-[#2C694E]/40 text-[#012D1D] hover:bg-[#AEEECB]/50 font-bold text-xs shadow-2xs active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
              title="Autofill realistic test product data for your locked category"
            >
              <Sparkles className="w-4 h-4 text-[#2C694E]" />
              <span className="hidden sm:inline">Quick Fill Test Product</span>
              <span className="sm:hidden">Quick Fill</span>
            </button>

            <button
              type="button"
              disabled={isSubmitting || !isKycVerified}
              onClick={() => handleSave('draft')}
              className="h-10 px-4 rounded-xl bg-white text-[#151D18] font-bold text-xs border border-[#C1C8C2]/60 shadow-2xs hover:bg-[#EDF6ED] transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#717973]" />
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              disabled={isSubmitting || !isKycVerified}
              onClick={() => handleSave('active')}
              className="h-10 px-5 rounded-xl bg-[#1B4332] text-white font-bold text-xs shadow-sm hover:bg-[#012D1D] active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>Publish Product</span>
            </button>
          </div>
        </div>

        {!isKycVerified && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>KYC Verification Required:</strong> You cannot publish or save products until your KYC &amp; bank verification is approved by GROVE Admin.
              </span>
            </div>
            <Link
              to="/dealer/products"
              className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-900 text-white font-bold hover:bg-amber-950 transition-colors"
            >
              Back to Products
            </Link>
          </div>
        )}

        {/* 2-Column Shopify-inspired Grid Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Primary Data (8 of 12 cols) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* a. Product Information */}
            <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#2C694E]" />
                  <h2 className="text-sm font-bold text-[#151D18]">Product Information</h2>
                </div>
                <span className="text-[10px] font-bold text-[#717973] uppercase tracking-wider">
                  Required
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="product-name" className="text-xs font-semibold text-[#151D18]">
                    Product Name <span className="text-red-500">*</span>
                  </label>
                  <span className="font-mono text-[10px] text-[#717973]">
                    {formData.name.length} / 120
                  </span>
                </div>
                <input
                  id="product-name"
                  type="text"
                  maxLength={120}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Precision Drip Irrigation Emitter Tube 16mm"
                  className={`w-full h-11 px-3.5 rounded-xl bg-[#EDF6ED] border text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white transition-all ${
                    errors.name ? 'border-red-500' : 'border-[#C1C8C2]/40 focus:border-[#2C694E]'
                  }`}
                />
                {errors.name && <span className="text-[11px] text-red-500 font-medium">{errors.name}</span>}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="product-desc" className="text-xs font-semibold text-[#151D18]">
                  Product Description
                </label>
                <textarea
                  id="product-desc"
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter detailed specifications, machinery usage, and agricultural applications..."
                  className="w-full p-3.5 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E] resize-y transition-colors leading-relaxed"
                />
              </div>
            </section>

            {/* b. Product Images */}
            <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#2C694E]" />
                  <h2 className="text-sm font-bold text-[#151D18]">Product Images</h2>
                </div>
                <span className="text-[10px] font-semibold text-[#717973]">
                  {formData.images.length} uploaded
                </span>
              </div>

              {/* Upload Dropzone with Local PC File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
              <div 
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`p-6 rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center text-center group ${
                  isDragging
                    ? 'border-[#2C694E] bg-[#EDF6ED] scale-[1.01]'
                    : 'border-[#C1C8C2]/80 bg-[#EDF6ED]/60 hover:bg-[#EDF6ED] hover:border-[#2C694E]'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-white shadow-2xs flex items-center justify-center text-[#2C694E] group-hover:scale-110 transition-transform">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="mt-2.5 flex flex-col gap-0.5">
                  <span className="text-xs font-bold text-[#151D18]">
                    Click or drag images to upload from your PC
                  </span>
                  <span className="text-[11px] text-[#717973]">
                    PNG, JPG, WEBP formats up to 10MB
                  </span>
                </div>
              </div>

              {/* Add Photo by Image URL / Link */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-[#151D18] block">
                  Or Add Photo by Image Link (URL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => {
                      setImageUrlInput(e.target.value);
                      if (imageUrlError) setImageUrlError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                    placeholder="https://example.com/product-photo.jpg"
                    className="flex-1 h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
                  />
                  <button
                    type="button"
                    disabled={isCheckingImageUrl}
                    onClick={handleAddImageUrl}
                    className="px-4 h-10 rounded-xl bg-[#012D1D] hover:bg-[#1B4332] text-white text-xs font-bold cursor-pointer shrink-0 transition-colors disabled:opacity-60"
                  >
                    {isCheckingImageUrl ? 'Checking...' : 'Add Link'}
                  </button>
                </div>
                {imageUrlError && (
                  <p className="text-[11px] text-red-600 font-medium">{imageUrlError}</p>
                )}
              </div>

              {/* Uploaded Previews */}
              <div className="grid grid-cols-3 gap-3 pt-1">
                {formData.images.map((img, idx) => (
                  <div key={idx} className="relative group rounded-xl overflow-hidden bg-neutral-100 border border-[#C1C8C2]/40 aspect-square">
                    {failedPreviewUrls[img] ? (
                      <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-rose-50 text-rose-700 text-[10px] font-semibold">
                        <span>Image link failed to load</span>
                      </div>
                    ) : (
                      <img
                        src={img}
                        alt={`Preview ${idx}`}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedPreviewUrls((prev) => ({ ...prev, [img]: true }))}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    {idx === 0 && (
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#012D1D] text-white text-[9px] font-bold uppercase tracking-wider">
                        Primary
                      </div>
                    )}
                    <div className="absolute inset-0 bg-[#012D1D]/45 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => handleSetPrimaryImage(idx)}
                          className="px-2 py-1 rounded-lg bg-white text-[#012D1D] hover:bg-[#EDF6ED] text-[10px] font-bold shadow-sm cursor-pointer"
                          title="Make primary photo"
                        >
                          Primary
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="w-7 h-7 rounded-lg bg-white text-red-600 hover:bg-red-50 flex items-center justify-center shadow-sm cursor-pointer"
                        title="Remove image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* c. Category & Specifications */}
            <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#2C694E]" />
                  <h2 className="text-sm font-bold text-[#151D18]">Category &amp; Specifications</h2>
                </div>
                <span className="text-[10px] font-mono text-[#717973]">B2B Taxonomy</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="main-cat" className="text-xs font-semibold text-[#151D18]">
                      Authorized Category
                    </label>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#2C694E] bg-[#EDF6ED] px-2 py-0.5 rounded-md">
                      <Lock className="w-2.5 h-2.5" />
                      Locked to Dealership
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="main-cat"
                      type="text"
                      readOnly
                      value={authorizedCategory}
                      className="w-full h-11 px-3.5 pr-8 rounded-xl bg-neutral-100 border border-[#C1C8C2]/60 text-xs sm:text-sm font-bold text-[#151D18] cursor-not-allowed select-none"
                    />
                    <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#717973] pointer-events-none" />
                  </div>
                  <p className="text-[11px] text-[#717973]">
                    Your verified dealership is authorized exclusively for <strong>{authorizedCategory}</strong>.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="sub-cat" className="text-xs font-semibold text-[#151D18]">
                    Subcategory <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="sub-cat"
                    value={formData.subcategory}
                    onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E] cursor-pointer"
                  >
                    {availableSubcategories.map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                  <p className="text-[11px] text-[#717973]">
                    Subcategory options tailored to {authorizedCategory}.
                  </p>
                </div>
              </div>

            </section>

            {/* Flipkart-Style Brand, Variants, Highlights, Specs, Delivery Period & Optional Warranty */}
            <DealerProductExtraSections formData={formData} setFormData={setFormData} showOrderControl={false} />

            {/* d. Pricing & Tax */}
            <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#2C694E]" />
                  <h2 className="text-sm font-bold text-[#151D18]">Pricing &amp; Tax</h2>
                </div>
                <span className="text-[11px] font-bold text-[#2C694E]">
                  {variantSummary.hasVariants ? `Priced by Variants (${variantSummary.defaultLabel})` : 'INR (₹)'}
                </span>
              </div>

              {variantSummary.hasVariants ? (
                <div className="p-4 rounded-xl bg-[#EDF6ED] border border-[#2C694E]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#012D1D]">
                      Pricing &amp; Stock are driven by your {formData.variants.length} Variants above
                    </p>
                    <p className="text-[11px] text-[#2C694E] mt-0.5">
                      Default Variant ({variantSummary.defaultLabel}): <strong>₹{variantSummary.price.toLocaleString('en-IN')}</strong>
                      {variantSummary.mrp > variantSummary.price ? ` (MRP ₹${variantSummary.mrp.toLocaleString('en-IN')}, -${variantSummary.discount}% OFF)` : ''} • Total Stock: <strong>{variantSummary.stock} units</strong>
                    </p>
                  </div>
                  {errors.sellingPrice && <p className="text-xs text-red-600 font-semibold">{errors.sellingPrice}</p>}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="selling-price" className="text-xs font-semibold text-[#151D18]">
                      Selling Price (₹) <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#717973]">₹</span>
                      <input
                        id="selling-price"
                        type="number"
                        value={formData.sellingPrice}
                        onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                        className="w-full h-11 pl-8 pr-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-sm font-bold text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="mrp-price" className="text-xs font-semibold text-[#151D18]">
                      MRP / List Price (₹)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#717973]">₹</span>
                      <input
                        id="mrp-price"
                        type="number"
                        value={formData.mrpPrice}
                        onChange={(e) => setFormData({ ...formData, mrpPrice: e.target.value })}
                        className="w-full h-11 pl-8 pr-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-sm font-medium text-[#717973] focus:outline-none focus:bg-white focus:border-[#2C694E]"
                      />
                    </div>
                  </div>

                  {/* Discount Badge */}
                  <div className="h-11 flex items-center px-4 rounded-xl bg-[#AEEECB]/40 border border-[#C1C8C2]/40 justify-between">
                    <span className="text-xs font-semibold text-[#0E5138]">Discount:</span>
                    <span className="font-bold text-xs text-[#2C694E] bg-white px-2.5 py-0.5 rounded-full shadow-2xs">
                      {discountPercent > 0 ? `-${discountPercent}% OFF` : '0% (At MRP)'}
                    </span>
                  </div>
                </div>
              )}

              {/* GST Rate */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#EDF6ED] border border-[#C1C8C2]/40 p-4 rounded-xl">
                <div>
                  <span className="text-xs font-bold text-[#151D18] block">GST Rate</span>
                  <span className="text-[11px] text-[#717973]">Applicable B2B tax tariff</span>
                </div>
                <div className="flex items-center gap-2">
                  {['5', '12', '18'].map((rate) => (
                    <label key={rate} className="cursor-pointer">
                      <input
                        type="radio"
                        name="gst_rate"
                        value={rate}
                        checked={formData.gstRate === rate}
                        onChange={(e) => setFormData({ ...formData, gstRate: e.target.value })}
                        className="sr-only peer"
                      />
                      <div className="px-3.5 py-1.5 rounded-xl bg-white text-[#151D18] border border-[#C1C8C2]/40 peer-checked:bg-[#012D1D] peer-checked:text-white font-bold text-xs transition-all shadow-2xs">
                        {rate}%
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </section>

            {/* e. Inventory */}
            <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#2C694E]" />
                  <h2 className="text-sm font-bold text-[#151D18]">Inventory &amp; Stock Tracking</h2>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="sku-input" className="text-xs font-semibold text-[#151D18]">
                      SKU Code <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleGenerateSku}
                      className="text-[10px] font-bold text-[#2C694E] hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <RefreshCw className="w-2.5 h-2.5" /> Auto-generate
                    </button>
                  </div>
                  <input
                    id="sku-input"
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    className="h-11 px-3.5 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs font-mono font-bold uppercase text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="stock-input" className="text-xs font-semibold text-[#151D18]">
                    Available Stock
                  </label>
                  <input
                    id="stock-input"
                    type="number"
                    min={0}
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="h-11 px-3.5 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs font-bold text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="threshold-input" className="text-xs font-semibold text-[#151D18]">
                    Low Stock Alert
                  </label>
                  <input
                    id="threshold-input"
                    type="number"
                    min={0}
                    value={formData.threshold}
                    onChange={(e) => setFormData({ ...formData, threshold: e.target.value })}
                    className="h-11 px-3.5 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs font-medium text-[#717973] focus:outline-none focus:bg-white focus:border-[#2C694E]"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Metadata & Buyer Preview (4 of 12 cols, sticky) */}
          <div className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-20">
            {/* a. Publishing Status card */}
            <div className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 shadow-2xs flex flex-col gap-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                <h3 className="text-xs font-bold text-[#151D18]">Publishing Status</h3>
                <label className="relative inline-flex items-center cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formData.status === 'active'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.checked ? 'active' : 'draft' })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2C694E]" />
                </label>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/30 text-xs">
                <span className="font-semibold text-[#151D18]">Catalog Status</span>
                <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                  formData.status === 'active' 
                    ? 'bg-[#AEEECB] text-[#0E5138]' 
                    : 'bg-neutral-200 text-neutral-700'
                }`}>
                  {formData.status === 'active' ? 'Active (Live)' : 'Draft (Hidden)'}
                </span>
              </div>
            </div>

            {/* Return & Replacement Policy card */}
            <div className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 shadow-2xs flex flex-col gap-3.5">
              <div className="pb-2 border-b border-neutral-100">
                <h3 className="text-xs font-bold text-[#151D18]">Return &amp; Replacement Policy</h3>
                <p className="text-[11px] text-[#717973] mt-0.5">Select one or more return options for buyers</p>
              </div>

              <div className="flex flex-col gap-2">
                {RETURNABLE_TYPE_OPTIONS.map((opt) => {
                  const selected = (formData.allowedReturnTypes || []).includes(opt.value);
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#EDF6ED] border-[#2C694E]/40 text-[#012D1D]'
                          : 'bg-neutral-50 border-neutral-200/70 text-neutral-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => {
                          const current = (formData.allowedReturnTypes || []).filter((t) => t !== 'NO_RETURN');
                          const next = selected
                            ? current.filter((t) => t !== opt.value)
                            : [...current, opt.value];
                          const finalTypes = next.length > 0 ? next : ['NO_RETURN'];
                          setFormData({
                            ...formData,
                            allowedReturnTypes: finalTypes,
                            returnType: finalTypes[0],
                            returnWindowDays: finalTypes.includes('NO_RETURN') ? 0 : (formData.returnWindowDays || 7)
                          });
                        }}
                        className="w-4 h-4 rounded border-neutral-300 text-[#1B4332] focus:ring-[#1B4332]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}

                <label
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    (formData.allowedReturnTypes || []).includes('NO_RETURN')
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-neutral-50 border-neutral-200/70 text-neutral-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={(formData.allowedReturnTypes || []).includes('NO_RETURN')}
                    onChange={(e) => {
                      const next = e.target.checked ? ['NO_RETURN'] : ['RETURN_AND_REFUND'];
                      setFormData({
                        ...formData,
                        allowedReturnTypes: next,
                        returnType: next[0],
                        returnWindowDays: e.target.checked ? 0 : 7
                      });
                    }}
                    className="w-4 h-4 rounded border-neutral-300 text-amber-700 focus:ring-amber-600"
                  />
                  <span>No Returns (Final Sale)</span>
                </label>
              </div>

              {!(formData.allowedReturnTypes || []).includes('NO_RETURN') && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-semibold text-[#717973]">Return Window (Days from Delivery)</label>
                    <select
                      value={formData.returnWindowDays}
                      onChange={(e) => setFormData({ ...formData, returnWindowDays: Number(e.target.value) })}
                      className="h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs font-semibold text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
                    >
                      {RETURN_WINDOW_OPTIONS.map((d) => (
                        <option key={d} value={d}>{d} Days</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5 pt-1">
                    <label className="text-[11px] font-semibold text-[#717973]">Allowed Return Reasons (Shown to Buyer)</label>
                    <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-1">
                      {GENERAL_RETURN_REASONS.map((reasonText) => {
                        const checked = (formData.allowedReturnReasons || []).includes(reasonText);
                        return (
                          <label
                            key={reasonText}
                            className={`flex items-center gap-2 p-2 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                              checked
                                ? 'bg-[#EDF6ED] border-[#2C694E]/40 text-[#012D1D]'
                                : 'bg-neutral-50 border-neutral-200/70 text-neutral-600'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const cur = formData.allowedReturnReasons || [];
                                const next = checked
                                  ? cur.filter((r) => r !== reasonText)
                                  : [...cur, reasonText];
                                if (next.length === 0) return;
                                setFormData({ ...formData, allowedReturnReasons: next });
                              }}
                              className="w-3.5 h-3.5 rounded border-neutral-300 text-[#1B4332] focus:ring-[#1B4332]"
                            />
                            <span>{reasonText}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* b. Live Product Preview card */}
            <div className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 shadow-2xs flex flex-col gap-4">
              <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                <div className="flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-[#2C694E]" />
                  <h3 className="text-xs font-bold text-[#151D18]">Live Buyer Preview</h3>
                </div>
                <span className="text-[10px] font-bold text-[#2C694E] uppercase">B2B View</span>
              </div>

              {/* Preview card */}
              <div className="rounded-2xl overflow-hidden bg-[#EDF6ED]/50 border border-[#C1C8C2]/40 shadow-2xs flex flex-col">
                <div className="relative h-44 bg-neutral-100 overflow-hidden">
                  <img
                    src={formData.images[0] || '/images/card-agri-clean.png'}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#012D1D] text-white text-[9px] font-bold tracking-wider">
                    GROVE VERIFIED
                  </span>
                </div>

                <div className="p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#2C694E]">
                    <span>{formData.category}</span>
                    <span className="text-[#717973] font-normal">{formData.stock} in stock</span>
                  </div>

                  <h4 className="text-sm font-bold text-[#151D18] line-clamp-2 leading-snug">
                    {formData.name || 'Untitled Product'}
                  </h4>

                  <div className="flex items-baseline gap-2 pt-1 border-t border-neutral-200/40">
                    <span className="text-base font-extrabold text-[#012D1D]">
                      ₹{Number(formData.sellingPrice || 0).toLocaleString('en-IN')}
                    </span>
                    {formData.mrpPrice > formData.sellingPrice && (
                      <span className="text-xs text-[#717973] line-through">
                        ₹{Number(formData.mrpPrice).toLocaleString('en-IN')}
                      </span>
                    )}
                    {discountPercent > 0 && (
                      <span className="text-[10px] font-bold text-[#2C694E] bg-[#AEEECB]/70 px-2 py-0.5 rounded-full ml-auto">
                        {discountPercent}% OFF
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DealerLayout>
  );
}

