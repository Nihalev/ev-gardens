import "./Marquee.css";

export function Marquee() {
  const announcement =
    "Handpicked indoor plants • Care guidance with every plant • Savings shown on selected plants";

  return (
    <div className="announcement-bar" aria-label="Store announcements">
      <div className="marquee-container">
        <span>{announcement}</span>
      </div>
    </div>
  );
}