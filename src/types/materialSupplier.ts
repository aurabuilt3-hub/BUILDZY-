/**
 * Buildzy Material Supplier Marketplace Types
 *
 * Distinctly separates:
 * 1. Indicative Catalogue Reference: Public/mandi base index for budgeting.
 * 2. Confirmed Supplier Offer: Legally binding quote with minimum order quantity and delivery terms.
 */

export type MaterialAvailabilityStatus = 
  | 'in_stock_verified' 
  | 'procurement_on_order' 
  | 'quote_on_request' 
  | 'unverified_catalogue';

export type SupplierVerificationTier = 
  | 'verified_distributor' 
  | 'authorized_dealer' 
  | 'registered_trader' 
  | 'unverified';

export interface MaterialSupplierListing {
  id: string;
  productName: string;
  category: 'Cement' | 'Steel' | 'Sand' | 'Aggregate' | 'Bricks' | 'Paint' | 'Tiles' | 'Electrical' | 'Plumbing';
  brand: string;
  gradeSpecification: string;
  standardUnit: string;
  indicativeCatalogueRateINR: number;
  confirmedOfferRateINR?: number;
  currency: 'INR';
  supplierId: string;
  supplierName: string;
  operatingCities: string[];
  deliveryChargesINR: number;
  minimumOrderQuantity: number;
  availabilityStatus: MaterialAvailabilityStatus;
  supplierVerification: SupplierVerificationTier;
  gstin?: string;
  lastUpdated: string;
  deliveryLeadTimeDays: number;
  notes: string;
}

export interface SupplierInquiryRequest {
  materialId: string;
  projectId: string;
  customerOrContractorId: string;
  requiredQuantity: number;
  deliverySiteCity: string;
  targetDeliveryDate: string;
}
