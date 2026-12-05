# StyleRack — Online Fashion Showcase & Storefront

A responsive, single-page fashion e-commerce application built entirely with **HTML5**, **CSS3**, and **Vanilla JavaScript** (zero frameworks, zero external photos). Every garment illustration is generated procedurally as inline SVG with 4 interactive angles (`front`, `back`, `detail`, `styled`), dynamic shading, and 7 fabric patterns.

## Features
- **156 Curated Indian-Market Products** across Women, Men, Kids, Knitwear, Bags, Jewellery, Footwear, Innerwear, and Beauty.
- **Procedural SVG Garment Studio (`garmentSVG`)** supporting 60+ distinct garment silhouettes, colour switching, and pattern overlays.
- **Hash Routing (`#/`, `#/shop`, `#/product/:id`, `#/checkout`)** so your shopping bag never resets on navigation.
- **Real-Time Cart & Promo Engine** with free-shipping progress bar (`₹2,999`), GST calculation (`5%`), undo toast, and promo codes (`STYLE10`, `FESTIVE20`, `XMAS25`, `WELCOME5`).
- **Interactive Extras**: Christmas Eve countdown, magic outfit hero cards, spin-the-wheel coupon popup, style quiz, product comparison (up to 3 items), dark mode toggle, and concierge chat widget.

## Local Setup
1. Place all project files (`index.html`, `style.css`, `data.js`, `script.js`, `README.md`) in one folder.
2. Open `index.html` directly in any modern browser, or run a static server (e.g. VS Code Live Server or `python3 -m http.server 8080`).

## Git Setup & Push Commands
```bash
git init
git add .
git commit -m "Initial commit: StyleRack HTML5 CSS3 Vanilla JS storefront"
git branch -M main
git remote add origin https://github.com/<your-username>/stylerack-store.git
git push -u origin main