import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Truck,
  ShieldCheck,
  ListChecks,
  PauseCircle,
  Package,
  Tag,
  Layers
} from 'lucide-react';

export const SIZE_PRESETS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'];

export const COLOR_PRESETS = [
  { name: 'Black', hex: '#171717' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Red', hex: '#DC2626' },
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Forest Green', hex: '#1B4332' },
  { name: 'Yellow', hex: '#EAB308' },
  { name: 'Silver', hex: '#9CA3AF' }
];

export const VARIANT_PRESETS = [
  '500 g',
  '1 kg',
  '2 kg',
  '5 kg',
  '10 kg',
  '500 ml',
  '1 Litre',
  '5 Litres',
  'Pack of 2',
  'Pack of 5'
];

export const DELIVERY_PERIOD_PRESETS = [
  'Same Day / 1 - 2 Business Days',
  '2 - 4 Business Days',
  '3 - 5 Business Days',
  '5 - 7 Business Days',
  '7 - 10 Business Days'
];

export const DISPATCH_TIME_PRESETS = [
  'Dispatched within 12 Hours',
  'Dispatched within 24 Hours',
  'Dispatched within 48 Hours',
  'Made to Order (3 - 5 Days)'
];

export const SHIPPING_FEE_PRESETS = [
  'FREE Delivery',
  'FREE Express Delivery',
  '₹49 Standard Shipping',
  '₹99 Heavy Freight',
  'Calculated at Checkout'
];

export const WARRANTY_PRESETS = [
  '6 Months Manufacturer Warranty',
  '1 Year Manufacturer Warranty',
  '2 Years Manufacturer Warranty',
  '3 Years Manufacturer Warranty',
  '6 Months Replacement Warranty'
];

const RESERVED_SPEC_KEYS = new Set([
  'modelNumber',
  'hsnCode',
  'inTheBox',
  'countryOfOrigin',
  'manufacturer',
  'netWeight',
  'material',
  'pipeSize',
  'flowRate'
]);

export function extractFormFieldsFromSpecs(rawSpecs = {}) {
  const specsObj = rawSpecs && typeof rawSpecs === 'object' ? rawSpecs : {};
  const customSpecs = Object.entries(specsObj)
    .filter(([key, val]) => !RESERVED_SPEC_KEYS.has(key) && val !== undefined && val !== null && String(val).trim() !== '')
    .map(([key, value]) => ({ key, value: String(value) }));

  // Preserve legacy material/pipeSize/flowRate as editable custom specs if present
  if (specsObj.material) customSpecs.unshift({ key: 'Material', value: String(specsObj.material) });
  if (specsObj.pipeSize) customSpecs.push({ key: 'Size / Dimensions', value: String(specsObj.pipeSize) });
  if (specsObj.flowRate) customSpecs.push({ key: 'Capacity / Rating', value: String(specsObj.flowRate) });

  return {
    modelNumber: specsObj.modelNumber || '',
    hsnCode: specsObj.hsnCode || '',
    inTheBox: specsObj.inTheBox || '',
    countryOfOrigin: specsObj.countryOfOrigin || '',
    manufacturer: specsObj.manufacturer || '',
    netWeight: specsObj.netWeight || '',
    customSpecs
  };
}

export function buildSpecsRecord(formData) {
  const result = {};
  if (formData.modelNumber?.trim()) result.modelNumber = formData.modelNumber.trim();
  if (formData.hsnCode?.trim()) result.hsnCode = formData.hsnCode.trim();
  if (formData.inTheBox?.trim()) result.inTheBox = formData.inTheBox.trim();
  if (formData.countryOfOrigin?.trim()) result.countryOfOrigin = formData.countryOfOrigin.trim();
  if (formData.manufacturer?.trim()) result.manufacturer = formData.manufacturer.trim();
  if (formData.netWeight?.trim()) result.netWeight = formData.netWeight.trim();

  if (Array.isArray(formData.customSpecs)) {
    formData.customSpecs.forEach((row) => {
      const k = String(row?.key || '').trim();
      const v = String(row?.value || '').trim();
      if (k && v) {
        result[k] = v;
      }
    });
  }
  return result;
}

export function getVariantPricingSummary(variants, fallbackPrice, fallbackMrp, fallbackStock) {
  const list = Array.isArray(variants) ? variants : [];
  if (list.length === 0) {
    const price = Number(fallbackPrice) || 0;
    const mrp = Number(fallbackMrp || fallbackPrice) || price;
    const stock = Number(fallbackStock) || 0;
    const discount = mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
    return { hasVariants: false, price, mrp, stock, discount };
  }
  const def = list.find((v) => v.isDefault) || list[0];
  const price = Number(def?.price) || Number(fallbackPrice) || 0;
  const mrp = Number(def?.mrp || def?.price || fallbackMrp || price) || price;
  const stock = list.reduce((sum, v) => sum + (Number(v?.stock) || 0), 0);
  const discount = mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
  return { hasVariants: true, defaultLabel: def?.label || '', price, mrp, stock, discount };
}

export function normalizeVariantsForPayload(variants, basePrice, baseMrp, baseStock) {
  if (!Array.isArray(variants) || variants.length === 0) return [];
  const cleaned = variants
    .map((v) => {
      const color = String(v?.color || '').trim();
      const size = String(v?.size || '').trim();
      const explicitLabel = String(v?.label || '').trim();
      const label = explicitLabel || [color, size].filter(Boolean).join(' • ');
      return {
        label,
        color,
        colorHex: String(v?.colorHex || '').trim(),
        size,
        sku: String(v?.sku || '').trim().toUpperCase(),
        price: Number(v?.price) > 0 ? Number(v.price) : Number(basePrice) || 1,
        mrp: Number(v?.mrp) > 0 ? Number(v.mrp) : (Number(baseMrp || v?.price || basePrice) || 1),
        stock: Number.isFinite(Number(v?.stock)) && Number(v.stock) >= 0 ? Math.floor(Number(v.stock)) : (Number(baseStock) || 0),
        isDefault: Boolean(v?.isDefault)
      };
    })
    .filter((v) => v.label.length > 0);
  if (cleaned.length > 0 && !cleaned.some((v) => v.isDefault)) {
    cleaned[0].isDefault = true;
  }
  return cleaned;
}

export default function DealerProductExtraSections({ formData, setFormData, showOrderControl = true }) {
  const [newHighlight, setNewHighlight] = useState('');
  const [newSpecKey, setNewSpecKey] = useState('');
  const [newSpecValue, setNewSpecValue] = useState('');
  const [newVariantColor, setNewVariantColor] = useState('');
  const [newVariantColorHex, setNewVariantColorHex] = useState('#1B4332');
  const [newVariantSize, setNewVariantSize] = useState('');

  const highlights = Array.isArray(formData.highlights) ? formData.highlights : [];
  const customSpecs = Array.isArray(formData.customSpecs) ? formData.customSpecs : [];
  const variants = Array.isArray(formData.variants) ? formData.variants : [];

  const handleAddVariant = (presetSize, presetColor) => {
    const color = String(presetColor?.name ?? newVariantColor).trim();
    const colorHex = color ? String(presetColor?.hex ?? newVariantColorHex).trim() : '';
    const size = String(presetSize ?? newVariantSize).trim();
    const label = [color, size].filter(Boolean).join(' • ');
    if (!label) return;
    if (variants.some((v) => v.label.toLowerCase() === label.toLowerCase())) return;
    const isFirst = variants.length === 0;
    setFormData((prev) => ({
      ...prev,
      variants: [
        ...(prev.variants || []),
        {
          label,
          color,
          colorHex,
          size,
          price: prev.sellingPrice || '',
          mrp: prev.mrpPrice || prev.sellingPrice || '',
          stock: prev.stock || '10',
          sku: '',
          isDefault: isFirst
        }
      ]
    }));
    if (!presetSize && !presetColor) {
      setNewVariantSize('');
    }
  };

  const handleUpdateVariant = (idx, field, val) => {
    setFormData((prev) => ({
      ...prev,
      variants: (prev.variants || []).map((v, i) => {
        if (field === 'isDefault') {
          return { ...v, isDefault: i === idx };
        }
        if (i !== idx) return v;
        const next = { ...v, [field]: val };
        if (field === 'color' || field === 'size') {
          const composed = [next.color, next.size].map((s) => String(s || '').trim()).filter(Boolean).join(' • ');
          if (composed) next.label = composed;
        }
        return next;
      })
    }));
  };

  const handleRemoveVariant = (idx) => {
    setFormData((prev) => {
      const next = (prev.variants || []).filter((_, i) => i !== idx);
      if (next.length > 0 && !next.some((v) => v.isDefault)) {
        next[0] = { ...next[0], isDefault: true };
      }
      return { ...prev, variants: next };
    });
  };

  const handleAddHighlight = () => {
    const trimmed = newHighlight.trim();
    if (!trimmed) return;
    setFormData((prev) => ({
      ...prev,
      highlights: [...(prev.highlights || []), trimmed]
    }));
    setNewHighlight('');
  };

  const handleRemoveHighlight = (idx) => {
    setFormData((prev) => ({
      ...prev,
      highlights: (prev.highlights || []).filter((_, i) => i !== idx)
    }));
  };

  const handleAddSpecRow = () => {
    const k = newSpecKey.trim();
    const v = newSpecValue.trim();
    if (!k || !v) return;
    setFormData((prev) => ({
      ...prev,
      customSpecs: [...(prev.customSpecs || []), { key: k, value: v }]
    }));
    setNewSpecKey('');
    setNewSpecValue('');
  };

  const handleUpdateSpecRow = (idx, field, val) => {
    setFormData((prev) => ({
      ...prev,
      customSpecs: (prev.customSpecs || []).map((row, i) =>
        i === idx ? { ...row, [field]: val } : row
      )
    }));
  };

  const handleRemoveSpecRow = (idx) => {
    setFormData((prev) => ({
      ...prev,
      customSpecs: (prev.customSpecs || []).filter((_, i) => i !== idx)
    }));
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Brand, Model & Compliance (Flipkart Identity Fields) */}
      <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
        <div className="flex items-center gap-2 pb-2 border-b border-neutral-100">
          <Tag className="w-4 h-4 text-[#2C694E]" />
          <h2 className="text-sm font-bold text-[#151D18]">Brand, Model &amp; Compliance</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#151D18]">Brand Name</label>
            <input
              type="text"
              value={formData.brand || ''}
              onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
              placeholder="e.g. Bosch, Kirloskar, FreshFarm"
              className="w-full h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#151D18]">Model / Part Number</label>
            <input
              type="text"
              value={formData.modelNumber || ''}
              onChange={(e) => setFormData({ ...formData, modelNumber: e.target.value })}
              placeholder="e.g. TH-450X / OEM-992"
              className="w-full h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#151D18]">HSN Code</label>
            <input
              type="text"
              value={formData.hsnCode || ''}
              onChange={(e) => setFormData({ ...formData, hsnCode: e.target.value })}
              placeholder="e.g. 8424 / 8543"
              className="w-full h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
            />
          </div>
        </div>
      </section>

      {/* 1.5 Colours, Sizes & Pack Variants (Flipkart Style) */}
      <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
        <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#2C694E]" />
            <div>
              <h2 className="text-sm font-bold text-[#151D18]">Product Variants — Colour, Size &amp; Pack (Optional)</h2>
              <p className="text-[11px] text-[#717973]">
                Add colours, sizes (S/M/L), or pack sizes (500 g, 5 kg, 5 Litres) with individual pricing &amp; stock.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-[#2C694E]">{variants.length} configured</span>
        </div>

        {/* Colour Swatch Presets */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold text-[#151D18] uppercase tracking-wider">1. Colour (Optional)</span>
          <div className="flex flex-wrap items-center gap-2">
            {COLOR_PRESETS.map((c) => {
              const selected = newVariantColor.toLowerCase() === c.name.toLowerCase();
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => {
                    if (selected) {
                      setNewVariantColor('');
                    } else {
                      setNewVariantColor(c.name);
                      setNewVariantColorHex(c.hex);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#012D1D] bg-[#E9F3ED] text-[#012D1D] ring-1 ring-[#012D1D]'
                      : 'border-neutral-200 bg-white hover:bg-neutral-50 text-[#151D18]'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-neutral-300 shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span>{c.name}</span>
                </button>
              );
            })}
            <div className="inline-flex items-center gap-1.5">
              <input
                type="color"
                value={newVariantColorHex}
                onChange={(e) => setNewVariantColorHex(e.target.value)}
                title="Pick custom colour swatch"
                className="w-7 h-7 p-0.5 rounded border border-neutral-200 bg-white cursor-pointer"
              />
              <input
                type="text"
                value={newVariantColor}
                onChange={(e) => setNewVariantColor(e.target.value)}
                placeholder="Custom colour..."
                className="h-7 w-28 px-2 rounded-lg bg-[#EDF6ED] border border-[#C1C8C2]/40 text-[11px] text-[#151D18] focus:outline-none focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Size & Pack Presets */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold text-[#151D18] uppercase tracking-wider">2. Quick Add Size / Pack / Weight</span>
          <div className="flex flex-wrap gap-1.5">
            {[...SIZE_PRESETS, ...VARIANT_PRESETS].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleAddVariant(preset)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-neutral-200 bg-[#F8FAF8] hover:bg-[#EDF6ED] text-[#151D18] transition-colors cursor-pointer"
              >
                + {newVariantColor ? `${newVariantColor} • ${preset}` : preset}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Size / Pack Input */}
        <div className="flex gap-2">
          <input
            type="text"
            value={newVariantSize}
            onChange={(e) => setNewVariantSize(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddVariant();
              }
            }}
            placeholder="Custom size or pack (e.g. 25 kg Bag, 42 EU, 2.5 Litres) — or leave blank for colour-only"
            className="flex-1 h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
          />
          <button
            type="button"
            onClick={() => handleAddVariant()}
            className="px-4 h-10 rounded-xl bg-[#012D1D] hover:bg-[#1B4332] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Variant</span>
          </button>
        </div>

        {/* Configured Variants List */}
        {variants.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t border-neutral-100">
            {variants.map((v, idx) => (
              <div
                key={`${idx}-${v.label}`}
                className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#F8FAF8] border border-neutral-200/80"
              >
                <div className="col-span-6 sm:col-span-2">
                  <label className="text-[10px] font-bold text-[#717973] uppercase block mb-0.5">Colour</label>
                  <div className="flex items-center gap-1">
                    {v.colorHex && (
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-neutral-300 shrink-0"
                        style={{ backgroundColor: v.colorHex }}
                      />
                    )}
                    <input
                      type="text"
                      value={v.color || ''}
                      placeholder="Optional"
                      onChange={(e) => handleUpdateVariant(idx, 'color', e.target.value)}
                      className="w-full h-8 px-2 rounded-lg bg-white border border-neutral-200 text-xs text-[#151D18]"
                    />
                  </div>
                </div>
                <div className="col-span-6 sm:col-span-2">
                  <label className="text-[10px] font-bold text-[#717973] uppercase block mb-0.5">Size / Pack</label>
                  <input
                    type="text"
                    value={v.size !== undefined ? v.size : v.label}
                    placeholder="e.g. L / 5 kg"
                    onChange={(e) => handleUpdateVariant(idx, 'size', e.target.value)}
                    className="w-full h-8 px-2 rounded-lg bg-white border border-neutral-200 text-xs font-bold text-[#151D18]"
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <label className="text-[10px] font-bold text-[#717973] uppercase block mb-0.5">Price (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={v.price}
                    onChange={(e) => handleUpdateVariant(idx, 'price', e.target.value)}
                    className="w-full h-8 px-2 rounded-lg bg-white border border-neutral-200 text-xs font-semibold text-[#151D18]"
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <label className="text-[10px] font-bold text-[#717973] uppercase block mb-0.5">MRP (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={v.mrp}
                    onChange={(e) => handleUpdateVariant(idx, 'mrp', e.target.value)}
                    className="w-full h-8 px-2 rounded-lg bg-white border border-neutral-200 text-xs text-[#151D18]"
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <label className="text-[10px] font-bold text-[#717973] uppercase block mb-0.5">Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={v.stock}
                    onChange={(e) => handleUpdateVariant(idx, 'stock', e.target.value)}
                    className="w-full h-8 px-2 rounded-lg bg-white border border-neutral-200 text-xs text-[#151D18]"
                  />
                </div>
                <div className="col-span-8 sm:col-span-1 flex items-center gap-1 pt-3 sm:pt-4">
                  <input
                    type="radio"
                    name="defaultVariant"
                    checked={Boolean(v.isDefault)}
                    onChange={() => handleUpdateVariant(idx, 'isDefault', true)}
                    title="Default variant"
                    className="accent-[#012D1D] cursor-pointer"
                  />
                  <span className="text-[10px] font-semibold text-[#151D18]">Def</span>
                </div>
                <div className="col-span-4 sm:col-span-1 flex justify-end pt-3 sm:pt-4">
                  <button
                    type="button"
                    onClick={() => handleRemoveVariant(idx)}
                    className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                    title="Remove variant"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Key Highlights (Flipkart Bullet Points) */}
      <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
        <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
          <div className="flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-[#2C694E]" />
            <h2 className="text-sm font-bold text-[#151D18]">Product Highlights</h2>
          </div>
          <span className="text-[11px] font-semibold text-[#717973]">{highlights.length} added</span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newHighlight}
            onChange={(e) => setNewHighlight(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddHighlight();
              }
            }}
            placeholder="Add a key highlight (e.g. Weatherproof IP67 Body, 100% Organic)"
            className="flex-1 h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
          />
          <button
            type="button"
            onClick={handleAddHighlight}
            className="px-4 h-10 rounded-xl bg-[#012D1D] hover:bg-[#1B4332] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>

        {highlights.length > 0 && (
          <ul className="space-y-2">
            {highlights.map((item, idx) => (
              <li
                key={`${idx}-${item}`}
                className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-[#F8FAF8] border border-neutral-200/70 text-xs text-[#151D18]"
              >
                <span className="truncate">• {item}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveHighlight(idx)}
                  className="text-neutral-400 hover:text-red-600 p-1 cursor-pointer shrink-0"
                  title="Remove highlight"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 3. Packaging, Origin & Dynamic Technical Specifications */}
      <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
        <div className="flex items-center gap-2 pb-2 border-b border-neutral-100">
          <Package className="w-4 h-4 text-[#2C694E]" />
          <h2 className="text-sm font-bold text-[#151D18]">Packaging &amp; Technical Specifications</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#151D18]">In the Box / Pack Contents</label>
            <input
              type="text"
              value={formData.inTheBox || ''}
              onChange={(e) => setFormData({ ...formData, inTheBox: e.target.value })}
              placeholder="e.g. 1 Unit, User Manual, Calibration Certificate"
              className="w-full h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#151D18]">Net Weight / Pack Size</label>
            <input
              type="text"
              value={formData.netWeight || ''}
              onChange={(e) => setFormData({ ...formData, netWeight: e.target.value })}
              placeholder="e.g. 1.5 kg / 500 g / 1 Litre"
              className="w-full h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#151D18]">Country of Origin</label>
            <input
              type="text"
              value={formData.countryOfOrigin || ''}
              onChange={(e) => setFormData({ ...formData, countryOfOrigin: e.target.value })}
              placeholder="e.g. India"
              className="w-full h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#151D18]">Manufacturer / Packer</label>
            <input
              type="text"
              value={formData.manufacturer || ''}
              onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
              placeholder="e.g. AgroTech India Pvt Ltd"
              className="w-full h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
            />
          </div>
        </div>

        {/* Custom Key-Value Specifications */}
        <div className="pt-3 border-t border-neutral-100 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#151D18]">Additional Specifications (Key : Value)</span>
            <span className="text-[11px] text-[#717973]">{customSpecs.length} rows</span>
          </div>

          {customSpecs.map((row, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center">
              <input
                type="text"
                value={row.key}
                onChange={(e) => handleUpdateSpecRow(idx, 'key', e.target.value)}
                placeholder="Attribute (e.g. Voltage)"
                className="col-span-5 h-9 px-2.5 rounded-lg bg-white border border-[#C1C8C2]/60 text-xs text-[#151D18] focus:outline-none focus:border-[#2C694E]"
              />
              <input
                type="text"
                value={row.value}
                onChange={(e) => handleUpdateSpecRow(idx, 'value', e.target.value)}
                placeholder="Value (e.g. 220V AC)"
                className="col-span-6 h-9 px-2.5 rounded-lg bg-white border border-[#C1C8C2]/60 text-xs text-[#151D18] focus:outline-none focus:border-[#2C694E]"
              />
              <button
                type="button"
                onClick={() => handleRemoveSpecRow(idx)}
                className="col-span-1 h-9 flex items-center justify-center text-neutral-400 hover:text-red-600 cursor-pointer"
                title="Remove specification"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          <div className="grid grid-cols-12 gap-2 items-center">
            <input
              type="text"
              value={newSpecKey}
              onChange={(e) => setNewSpecKey(e.target.value)}
              placeholder="Spec name (e.g. Shelf Life, Power)"
              className="col-span-5 h-9 px-2.5 rounded-lg bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
            />
            <input
              type="text"
              value={newSpecValue}
              onChange={(e) => setNewSpecValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSpecRow();
                }
              }}
              placeholder="Spec value (e.g. 12 Months, 500W)"
              className="col-span-5 h-9 px-2.5 rounded-lg bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
            />
            <button
              type="button"
              onClick={handleAddSpecRow}
              className="col-span-2 h-9 rounded-lg bg-[#012D1D] hover:bg-[#1B4332] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4. Delivery Period & Dispatch Schedule */}
      <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
        <div className="flex items-center gap-2 pb-2 border-b border-neutral-100">
          <Truck className="w-4 h-4 text-[#2C694E]" />
          <h2 className="text-sm font-bold text-[#151D18]">Delivery Period &amp; Dispatch Schedule</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#151D18]">Estimated Delivery Period</label>
            <select
              value={DELIVERY_PERIOD_PRESETS.includes(formData.deliveryDays) ? formData.deliveryDays : '__custom__'}
              onChange={(e) => {
                if (e.target.value !== '__custom__') {
                  setFormData({ ...formData, deliveryDays: e.target.value });
                }
              }}
              className="w-full h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
            >
              {DELIVERY_PERIOD_PRESETS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
              <option value="__custom__">Custom Delivery Window</option>
            </select>
            <input
              type="text"
              value={formData.deliveryDays || ''}
              onChange={(e) => setFormData({ ...formData, deliveryDays: e.target.value })}
              placeholder="e.g. 2 - 4 Business Days"
              className="w-full h-9 px-3 rounded-lg bg-white border border-[#C1C8C2]/50 text-xs text-[#151D18] focus:outline-none focus:border-[#2C694E]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#151D18]">Dispatch Time</label>
            <select
              value={DISPATCH_TIME_PRESETS.includes(formData.dispatchTime) ? formData.dispatchTime : '__custom__'}
              onChange={(e) => {
                if (e.target.value !== '__custom__') {
                  setFormData({ ...formData, dispatchTime: e.target.value });
                }
              }}
              className="w-full h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
            >
              {DISPATCH_TIME_PRESETS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
              <option value="__custom__">Custom Dispatch Time</option>
            </select>
            <input
              type="text"
              value={formData.dispatchTime || ''}
              onChange={(e) => setFormData({ ...formData, dispatchTime: e.target.value })}
              placeholder="e.g. Dispatched within 24 Hours"
              className="w-full h-9 px-3 rounded-lg bg-white border border-[#C1C8C2]/50 text-xs text-[#151D18] focus:outline-none focus:border-[#2C694E]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-[#151D18]">Shipping Fee Label</label>
            <select
              value={SHIPPING_FEE_PRESETS.includes(formData.shippingFee) ? formData.shippingFee : '__custom__'}
              onChange={(e) => {
                if (e.target.value !== '__custom__') {
                  setFormData({ ...formData, shippingFee: e.target.value });
                }
              }}
              className="w-full h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
            >
              {SHIPPING_FEE_PRESETS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
              <option value="__custom__">Custom Shipping Label</option>
            </select>
            <input
              type="text"
              value={formData.shippingFee || ''}
              onChange={(e) => setFormData({ ...formData, shippingFee: e.target.value })}
              placeholder="e.g. FREE Delivery"
              className="w-full h-9 px-3 rounded-lg bg-white border border-[#C1C8C2]/50 text-xs text-[#151D18] focus:outline-none focus:border-[#2C694E]"
            />
          </div>
        </div>
      </section>

      {/* 5. Optional Warranty Details */}
      <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col gap-4">
        <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#2C694E]" />
            <div>
              <h2 className="text-sm font-bold text-[#151D18]">Warranty Details (Optional)</h2>
              <p className="text-[11px] text-[#717973]">
                Enable only if this product carries a warranty. Leave off for groceries, seeds, or consumables.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(formData.hasWarranty)}
              onChange={(e) => {
                const checked = e.target.checked;
                setFormData({
                  ...formData,
                  hasWarranty: checked,
                  warranty: checked ? (formData.warranty || '1 Year Manufacturer Warranty') : ''
                });
              }}
              className="w-4 h-4 accent-[#012D1D] rounded cursor-pointer"
            />
            <span className="text-xs font-bold text-[#151D18]">
              {formData.hasWarranty ? 'Warranty Included' : 'No Warranty'}
            </span>
          </label>
        </div>

        {formData.hasWarranty && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#151D18]">Warranty Preset</label>
              <select
                value={WARRANTY_PRESETS.includes(formData.warranty) ? formData.warranty : '__custom__'}
                onChange={(e) => {
                  if (e.target.value !== '__custom__') {
                    setFormData({ ...formData, warranty: e.target.value });
                  }
                }}
                className="w-full h-10 px-3 rounded-xl bg-[#EDF6ED] border border-[#C1C8C2]/40 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:bg-white focus:border-[#2C694E]"
              >
                {WARRANTY_PRESETS.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
                <option value="__custom__">Custom Warranty Text</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#151D18]">Warranty Summary Shown to Buyers</label>
              <input
                type="text"
                value={formData.warranty || ''}
                onChange={(e) => setFormData({ ...formData, warranty: e.target.value })}
                placeholder="e.g. 1 Year Manufacturer Warranty (Onsite Service)"
                className="w-full h-10 px-3 rounded-xl bg-white border border-[#C1C8C2]/60 text-xs sm:text-sm text-[#151D18] focus:outline-none focus:border-[#2C694E]"
              />
            </div>
          </div>
        )}
      </section>

      {/* 6. Order Acceptance Control (Edit Mode / Existing Products Only) */}
      {showOrderControl && (
        <section className="bg-white border border-[#C1C8C2]/40 rounded-2xl p-5 sm:p-6 shadow-2xs flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <PauseCircle className={`w-5 h-5 mt-0.5 shrink-0 ${formData.isAcceptingOrders === false ? 'text-rose-600' : 'text-[#2C694E]'}`} />
            <div>
              <h2 className="text-sm font-bold text-[#151D18]">Accept Customer Orders</h2>
              <p className="text-xs text-[#717973] mt-0.5">
                Turn off to temporarily stop new orders for this product while keeping the listing visible.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none shrink-0">
            <input
              type="checkbox"
              checked={formData.isAcceptingOrders !== false}
              onChange={(e) => setFormData({ ...formData, isAcceptingOrders: e.target.checked })}
              className="w-4 h-4 accent-[#012D1D] rounded cursor-pointer"
            />
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
              formData.isAcceptingOrders === false
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}>
              {formData.isAcceptingOrders === false ? 'Orders Stopped' : 'Accepting Orders'}
            </span>
          </label>
        </section>
      )}
    </div>
  );
}
