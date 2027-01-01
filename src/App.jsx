import "./App.css";
import Header from "./app/header/Header.jsx";
import PlantsSection from "./app/plants/PlantsSection.jsx";
import Marquee from "./components/Marquee.jsx";

function App() {
  return (
    <div className="app">
      <Header />
      <main>
        <Marquee />
        <PlantsSection />
      </main>
    </div>
  );
}

export default App;