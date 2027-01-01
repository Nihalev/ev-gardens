import "./PlantCard.css";
import { BestsellerBadge, DiscountBadge, LowStockBadge } from "./Badges.jsx";
import { useState } from "react";

export function PlantCard({ plant }) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className="plant-card"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="plant-image">
        {plant.image ? (
          <img src={plant.image} alt={plant.name} />
        ) : (
          <div className="plant-image placeholder">No image</div>
        )}
      </div>

      <div className="plant-info">
        <h3 className="plant-name">{plant.name}</h3>

        <div className="plant-meta">
          {plant.discount && (
            <span className="compare-price">${plant.originalPrice}</span>
          )}
          <span className="price">${plant.price}</span>
          <span className="category">{plant.category}</span>
        </div>

        <div className="plant-actions">
          <button className="btn btn-add">Add to bag</button>
          <button
            className="btn btn-wishlist"
            aria-label={`Add to wishlist, ${plant.name}`}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5.09C9.07.78 11.29.17 12.55 1.06l1.46 1.32c.07.07.08.16.08.25v5.4l-.96 2.18c-.04.1.08.22.17.25l1.5 1.82c.09.12.14.23.16.35.06.05.08.08.08.13v4.28l2.03-1.38c.28-.18.4-.41.44-.59l.12-.12.03-.06a13.97 13.97 0 0 1 1.58 1.08l.12.06c.03.03.06.05.09.08l1.32 1.46c.11.12.17.25.18.37zM3.5 18.23C2.39 15.8 1.5 12.34 1.5 8.5 1.5 5.69 3.05 3 5.5 3c1.19 0 2.34.46 3.22 1.26l-1.08 1.01.06.02a14.07 14.07 0 0 1 2.05 1.71l.03.01.04.01a12.81 12.81 0 0 1 1.06.05l.05.02a11.75 11.75 0 0 1 1.1 1.07l-.02.02.02.03c.57.2 1.09.5 1.56.89l.01.0.0.01a7.91 7.91 0 0 1 1.02.07l.04.01.03.02a5.77 5.77 0 0 1 .1.12l.01.0z" />
            </svg>
          </button>
        </div>

        <p className="plant-stock">
          {plant.stock > 0 ? "In stock" : "Sold out"}
        </p>
      </div>

      {plant.isBestseller && <BestsellerBadge />}

      {plant.discount && <DiscountBadge />}

      {plant.stock < 5 && <LowStockBadge stock={plant.stock} />}
    </div>
  );
}