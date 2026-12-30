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
}
