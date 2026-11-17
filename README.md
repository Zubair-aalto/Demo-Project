# HallureDrop — 3D website

A 3D, single-page redesign of [halluredrop.com](https://halluredrop.com/) (Helsinki taxi & airport transfers). It uses all the content from the current site: services, fleet, per-km price tiers, fixed airport fares, hourly city-tour prices, FAQs, cancellation and waiting policies, and company details.

## Features
- **Photo-real 3D hero:** a real snowy Helsinki night photo (Kluuvi) with mouse and scroll parallax, three depth layers of WebGL snow (Three.js), and the HallureDrop branded taxi photo on a floating 3D card.
- **3D fleet carousel:** real photos of all 7 vehicle categories (Economy Sedan → Luxury Van) on a rotating 3D ring. Drag, swipe, use the arrow keys or click a tab; specs and prices update for each car.
- **3D route scene:** Helsinki Airport → city centre as a night map in WebGL, with a self-drawing gold route, a car light travelling along it, light beams over both pins and a lit city of towers. Drag to orbit.
- **Layered 3D depth:** floating hero cards at different depths that tilt with the mouse, tilt-and-lift on every card, 3D scroll entrances, and a reflective fleet showroom.
- **City tour:** uses the HallureDrop photo of Helsinki Cathedral and Senate Square.
- **Content:** all wording, prices and policies come from halluredrop.com, word for word.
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
js/hero.js      photo parallax + WebGL snow
js/fleet.js     3D photo carousel of the fleet
js/route.js     3D airport-to-city route scene
assets/img/     photos
js/app.js       price grids, estimator, booking dialog, navigation
```

## Photo credits
Unsplash License (free for commercial use): Helsinki night by Wassim Chouak; vehicles by Erik Mclean, Hyundai Motor Group, Madeline Liu, Václav Pechar, Dominik QN, Paolo Resteghini and William G. The taxi and Helsinki Cathedral photos are from halluredrop.com. The vehicle photos are examples of each category and are not HallureDrop's own cars.
