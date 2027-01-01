import "./plants.css";
import { PlantCard } from "../components/PlantCard.jsx";
import { plantsData } from "../../data/plants.js";

export function PlantsSection() {
  return (
    <section className="plants">
      <div className="container">
        <div className="catalog-heading">
          <span className="marketplace-eyebrow">The Verdant edit</span>
          <h2>Featured Plants</h2>
        </div>

        <div className="plant-grid">
          {plantsData.map((plant) => (
            <PlantCard key={plant.id} plant={plant} />
          ))}
        </div>
      </div>
    </section>
  );
}