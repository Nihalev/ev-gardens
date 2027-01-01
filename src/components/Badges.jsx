export function BestsellerBadge() {
  return (
    <span className="badge-bestseller">Bestseller</span>
  );
}

export function DiscountBadge() {
  return (
    <span className="badge-discount">Discount</span>
  );
}

export function LowStockBadge({ stock }) {
  return (
    <span className="badge-low-stock">
      Only {stock} left
    </span>
  );
}