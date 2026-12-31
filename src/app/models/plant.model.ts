export interface Plant {
  id?: number;
  product_name: string;
  product_image: string | null;
  category?: string;
  light_requirement?: string;
  watering_frequency?: string;
  description?: string;
  next_watering_date?: string | null;
  last_watered_date?: string | null;
  next_fertilizing_date?: string | null;
  tags?: string[];
  inventory_status?: 'owned' | 'wishlist' | 'available' | 'archived';
  health_notes?: string;
  collection?: string;
  public_share_token?: string | null;
  purchase_price?: number | null;
  retail_price?: number | null;
  compare_at_price?: number | null;
  is_bestseller?: boolean;
  stock_quantity?: number;
  purchase_date?: string | null;
  location?: string;
  supplier_url?: string;
  wishlist_url?: string;
  scientific_name?: string;
  identification_confidence?: number | null;
}
