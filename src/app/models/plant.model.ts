export interface Plant {
  id?: number;
  product_name: string;
  product_image: string | null;
  category?: string;
  light_requirement?: string;
  watering_frequency?: string;
  description?: string;
  next_watering_date?: string | null;
}
