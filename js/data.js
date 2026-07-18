/* ==========================================================================
   PlantVerse — shared plant catalogue
   Single source of truth consumed by home.html, plants.html, care-guide.html
   ========================================================================== */
const PLANT_DATA = [
  {
    id: "monstera",
    name: "Monstera Deliciousa",
    latin: "Swiss Cheese Plant",
    tag: "Popular",
    blurb: "A tropical indoor plant famous for its dramatic split leaves.",
    desc: "A popular tropical evergreen vine native to Central American rainforests. Renowned for its large, glossy leaves and natural leaf holes (fenestrations), it is easy to care for and highly prized as an indoor houseplant.",
    light: "Bright, indirect light",
    water: "Water when top 2 inches are dry",
    humidity: "60% or higher",
    temp: "18 to 30 \u00b0C",
    pet: "No",
    color: "#2e6b2a",
    img: "assets/images/monstera.jpg",
  },
  {
    id: "snake-plant",
    name: "Snake Plant",
    latin: "Dracaena trifasciata",
    tag: "Low Maintenance",
    blurb: "A hardy, low-maintenance plant with striking upright leaves.",
    desc: "A hardy, low-maintenance plant with striking upright, sword-like leaves banded in green and yellow. Tolerant of low light and irregular watering, it is one of the most forgiving houseplants around.",
    light: "Low to bright, indirect light",
    water: "Water every 2-3 weeks",
    humidity: "30% - 50%",
    temp: "15 to 29 \u00b0C",
    pet: "No",
    color: "#1f5c46",
    img: "assets/images/snake.jpg",
  },
  {
    id: "peace-lily",
    name: "Peace Lily",
    latin: "Spathiphyllum",
    tag: "Air Purifying",
    blurb: "An elegant flowering houseplant known for white blooms.",
    desc: "An elegant flowering houseplant known for its glossy leaves and elegant white blooms. It is prized for its air-purifying qualities and thrives in shaded, humid corners of the home.",
    light: "Low to medium, indirect light",
    water: "Keep soil lightly moist",
    humidity: "50% or higher",
    temp: "18 to 27 \u00b0C",
    pet: "No",
    color: "#356b31",
    img: "assets/images/peace.jpg",
  },
  {
    id: "aloe-vera",
    name: "Aloe Vera",
    latin: "Aloe barbadensis miller",
    tag: "Succulent",
    blurb: "A succulent with thick, fleshy leaves valued for its gel.",
    desc: "A succulent with thick, fleshy leaves valued for its soothing gel. A sun-loving desert native, it stores water in its leaves and needs very little attention to thrive on a bright windowsill.",
    light: "Bright, direct to indirect light",
    water: "Water every 3 weeks, let soil dry fully",
    humidity: "30% - 40%",
    temp: "13 to 27 \u00b0C",
    pet: "No",
    color: "#4c8a3f",
    img: "assets/images/aloe.jpg",
  },
  {
    id: "aglaonema",
    name: "Aglaonema",
    latin: "Chinese Evergreen",
    tag: "Colourful",
    blurb: "A vibrant foliage plant with attractive variegated leaves.",
    desc: "A vibrant foliage plant with attractive variegated leaves in shades of green, silver and pink. Extremely adaptable, it tolerates low light and irregular care, making it ideal for offices.",
    light: "Low to medium, indirect light",
    water: "Water when top inch is dry",
    humidity: "40% or higher",
    temp: "18 to 26 \u00b0C",
    pet: "No",
    color: "#3a7a4d",
    img: "assets/images/algaonema.jpg",
  },
  {
    id: "jade-plant",
    name: "Jade Plant",
    latin: "Crassula ovata",
    tag: "Succulent",
    blurb: "A compact succulent with thick green leaves.",
    desc: "A compact succulent with thick, glossy green leaves said to bring good fortune. Easy to propagate and slow growing, it makes a long-lived companion on a sunny desk or windowsill.",
    light: "Bright, direct light",
    water: "Water every 2-3 weeks",
    humidity: "30% - 40%",
    temp: "15 to 24 \u00b0C",
    pet: "No",
    color: "#2f6b3d",
    img: "assets/images/jade.jpg",
  },
  {
    id: "spring-of-turtles",
    name: "Spring of Turtles",
    latin: "Peperomia orba",
    tag: "Trailing",
    blurb: "A charming trailing plant with round, coin-like leaves.",
    desc: "A charming trailing plant with round, coin-like leaves that cascade beautifully from hanging baskets. Compact and slow growing, it suits small spaces and shelves.",
    light: "Medium, indirect light",
    water: "Water when top inch is dry",
    humidity: "40% or higher",
    temp: "18 to 27 \u00b0C",
    pet: "Yes",
    color: "#3c7a3a",
    img: "assets/images/spring.webp",
  },
  {
    id: "pothos",
    name: "Golden Pothos",
    latin: "Epipremnum aureum",
    tag: "Beginner Friendly",
    blurb: "A fast-growing trailing vine that thrives almost anywhere.",
    desc: "A fast-growing trailing vine with heart-shaped, golden-splashed leaves. Nearly indestructible, it adapts to almost any light condition and is a favourite for first-time plant parents.",
    light: "Low to bright, indirect light",
    water: "Water when top 2 inches are dry",
    humidity: "40% or higher",
    temp: "18 to 29 \u00b0C",
    pet: "No",
    color: "#2e7d32",
    img: "assets/images/golden.jpg",
  },
];

/* Simple leaf-shaped SVG generator so every plant gets a unique illustrated
   thumbnail without needing external image assets (demonstrates inline SVG). */
function plantSVG(color) {
  return `
  <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <ellipse cx="100" cy="175" rx="55" ry="10" fill="${color}" opacity="0.15"/>
    <path d="M100 170 L100 90" stroke="${color}" stroke-width="6" stroke-linecap="round"/>
    <path d="M100 130 C60 120 40 80 55 40 C90 55 110 90 100 130 Z" fill="${color}" opacity="0.9"/>
    <path d="M100 110 C140 100 160 65 148 30 C112 42 95 78 100 110 Z" fill="${color}" opacity="0.7"/>
    <path d="M100 150 C70 148 48 120 52 90 C82 96 100 118 100 150 Z" fill="${color}" opacity="0.55"/>
  </svg>`;
}
