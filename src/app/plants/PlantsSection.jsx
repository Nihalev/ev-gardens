import "./plants.css";
import { plantsData } from "../../data/plants.js";

export function PlantsSection() {
  return (
    <section className="plants-section">
      {/* ugaoo.com EXACT Section Heading */}
      <div className="section-heading">
        <span className="eyebrow">The Verdant edit</span>
        <h2>Featured Plants</h2>
        <p>A short selection from the current catalog.</p>
      </div>

      {/* ugaoo.com EXACT Trust Strip */}
      <div className="trust-strip">
        <div className="container">
          <div className="trust-item">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 22c1.1 0 2-.9 2-2h-4l-1.76-5.48a1 1 0 0 0-1.4-.68l-1.39 2.14a1 1 0 0 0-.19.98l1.56 5.78c.07.26.08.53.08.8l0 3zM12 2c.83 0 1.5.43 2 .98l3.06 5.68a1 1 0 0 1-.28 1.35L19 21l-5.68 3.05a1 1 0 0 1-1.01-.07L5.45 15.29 2.38 12.15a1 1 0 0 1-.72-1.25L2 9.5 5.06 3.61a1 1 0 0 1 1.19-1.02l3.55 2.05a1 1 0 0 1 .6 1.08l-1.88 5.86z" />
            </svg>
            <span>Handpicked & inspected</span>
          </div>
          <div className="trust-item">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 2L1 5l5 7 5-7 5 7h5L12 2z" />
            </svg>
            <span>Free delivery over $50</span>
          </div>
          <div className="trust-item">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 6.83l5.35 2.98a1 1 0 0 1-.49 1.3l-3.08 1.68a1 1 0 0 1-1.13-.08L3 10.28l3.72-5.67a1 1 0 0 1 1.07-.52L12 6.83zM12 18l5.5 2.75L17 9l-3.5-3.5L12 15l-3.5-3.5L6.5 9l3.5-3.5L2 12l5.5 3.5z" />
            </svg>
            <span>30-day return</span>
          </div>
        </div>
      </div>

      {/* ugaoo.com EXACT Catalog Heading */}
      <div className="section-heading">
        <span className="eyebrow">The Verdant edit</span>
        <h2>Featured Plants</h2>
      </div>

      {/* ugaoo.com EXACT Plant Grid */}
      <div className="plants-grid">
        {plantsData.map((plant) => (
          <div key={plant.id} className="plant-card">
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

              {plant.isBestseller && <BestsellerBadge />}
              {plant.discount && <DiscountBadge />}

              {plant.stock < 5 && <LowStockBadge stock={plant.stock} />}

              <p className="plant-stock">
                {plant.stock > 0 ? "In stock" : "Sold out"}
              </p>
            </div>

            <div className="plant-actions">
              <button className="btn btn-add">Add to bag</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}