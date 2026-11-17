# HallureDrop — 3D website

A 3D, single-page redesign of [halluredrop.com](https://halluredrop.com/) (Helsinki taxi & airport transfers). It uses all the content from the current site: services, fleet, per-km price tiers, fixed airport fares, hourly city-tour prices, FAQs, cancellation and waiting policies, and company details.

## Features
- **Full-page 3D scene (Three.js):** a HallureDrop taxi drives through a snowy Helsinki night with lit city blocks, street lamps, a cathedral landmark, an aircraft on approach to HEL and an aurora. The camera moves between viewpoints as you scroll, with bloom on desktop.
- **3D fleet showroom:** all 7 vehicle categories (Economy Sedan → Luxury Van) on a turntable you can drag to rotate, with specs and prices for each.
- **Live fare estimator:** distance rides (one per-km rate for the whole trip by length band, plus minimum fare), fixed airport → city-centre fares, hourly city tours, child seats (€10) and return trips.
- **Booking request:** a form that sends the ride details to HallureDrop on WhatsApp (+358 45 1166306) or by email, with a link to book and pay online on the current site.
- Responsive, keyboard accessible and respects `prefers-reduced-motion`. No build step.

## Run locally
```bash
python3 -m http.server 8000
# open http://localhost:8000
```
It must be served over HTTP, because ES modules don't load from `file://`. Three.js loads from jsDelivr.

## Structure
```
index.html      page markup and content
css/style.css   styles
js/data.js      vehicles, prices and contact details (edit prices here)
js/car.js       procedural 3D vehicle builder
js/hero.js      scroll-driven background scene
js/fleet.js     3D fleet showroom
js/app.js       price grids, estimator, booking dialog, navigation
```
