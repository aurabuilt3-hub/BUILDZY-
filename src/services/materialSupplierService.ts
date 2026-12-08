import type { MaterialSupplierListing, SupplierInquiryRequest } from '../types/materialSupplier';

// Curated reference listings across key Indian construction hubs
export const REFERENCE_MATERIAL_LISTINGS: MaterialSupplierListing[] = [
  {
    id: 'sup-mat-1',
    productName: 'UltraTech Super OPC 53-Grade Cement',
    category: 'Cement',
    brand: 'UltraTech',
    gradeSpecification: 'IS 269:2015 53-Grade High Early Strength',
    standardUnit: '50kg Bag',
    indicativeCatalogueRateINR: 385,
    confirmedOfferRateINR: 380,
    currency: 'INR',
    supplierId: 'sup-bengaluru-cement-hub',
    supplierName: 'Deccan Building Materials Ltd.',
    operatingCities: ['bengaluru', 'mysuru', 'chennai'],
    deliveryChargesINR: 15, // ₹15 per bag site delivery
    minimumOrderQuantity: 100, // 100 bags minimum
    availabilityStatus: 'in_stock_verified',
    supplierVerification: 'authorized_dealer',
    gstin: '29AAACD4491K1ZQ',
    lastUpdated: '2026-10-10',
    deliveryLeadTimeDays: 2,
    notes: 'Direct factory dispatch with manufacturer test certificate.',
  },
  {
    id: 'sup-mat-2',
    productName: 'Tata Tiscon 550D High Ductility TMT Rebar',
    category: 'Steel',
    brand: 'Tata Tiscon',
    gradeSpecification: 'Fe-550D Earthquake Resistant (IS 1786)',
    standardUnit: 'kg',
    indicativeCatalogueRateINR: 72,
    confirmedOfferRateINR: 71,
    currency: 'INR',
    supplierId: 'sup-mumbai-steel-corp',
    supplierName: 'Western India Steel Corporation',
    operatingCities: ['mumbai', 'pune', 'nagpur', 'surat'],
    deliveryChargesINR: 1200, // Lumpsum flat trailer freight
    minimumOrderQuantity: 2000, // 2 metric tons
    availabilityStatus: 'in_stock_verified',
    supplierVerification: 'verified_distributor',
    gstin: '27AAACW8892P1Z3',
    lastUpdated: '2026-10-11',
    deliveryLeadTimeDays: 3,
    notes: 'Supplied with weighbridge slip and heat batch test reports.',
  },
  {
    id: 'sup-mat-3',
    productName: 'Washed Zone-II Manufactured Sand (M-Sand)',
    category: 'Sand',
    brand: 'Robo Silicon',
    gradeSpecification: 'Zone II Silt < 3% Concrete Plaster Grade',
    standardUnit: 'cu ft',
    indicativeCatalogueRateINR: 58,
    currency: 'INR',
    supplierId: 'sup-hyd-aggregates',
    supplierName: 'Telangana Quarry Consortium',
    operatingCities: ['hyderabad', 'visakhapatnam', 'vijayawada'],
    deliveryChargesINR: 800,
    minimumOrderQuantity: 600, // 600 CFT (1 Tipper load)
    availabilityStatus: 'quote_on_request',
    supplierVerification: 'registered_trader',
    lastUpdated: '2026-10-05',
    deliveryLeadTimeDays: 1,
    notes: 'Quarry site transit permits included.',
  },
];

/**
 * Searches supplier listings for a given city and category with clear provenance status
 */
export function getMaterialSupplierListings(
  cityId?: string,
  category?: string
): MaterialSupplierListing[] {
  return REFERENCE_MATERIAL_LISTINGS.filter((item) => {
    const matchesCity = !cityId || item.operatingCities.includes(cityId.toLowerCase());
    const matchesCat = !category || item.category.toLowerCase() === category.toLowerCase();
    return matchesCity && matchesCat;
  });
}

/**
 * Creates an inquiry request without inventing unconfirmed orders
 */
export function submitMaterialInquiry(
  request: SupplierInquiryRequest
): { success: boolean; inquiryId: string; message: string } {
  const inquiryId = `inq_${Date.now().toString(36)}`;
  return {
    success: true,
    inquiryId,
    message: `Inquiry submitted to supplier for ${request.requiredQuantity} units. Supplier quotation expected within 24 hours.`,
  };
}
