// All business data and wording taken from halluredrop.com (fetched 17 Nov 2026).
export const CONTACT = {
  company: 'HallureDrop Oy',
  businessId: '3354281-8',
  address: 'Kaikukatu 8 i79, 87700 Kajaani, Finland',
  email: 'info@halluredrop.com',
  whatsappDisplay: '+358 45 1166306',
  whatsapp: '358451166306',
  bookingUrl: 'https://halluredrop.com/',
};

export const CHILD_SEAT = 10;
export const MIN_FARE_KM = 6;

// tiers: €/km for up to 30 km, 31–80 km, over 80 km (whole trip charged at one rate)
export const VEHICLES = [
  {
    id: 'eco', photo: 'assets/img/car-eco.jpg', credit: 'Erik Mclean', name: 'Economy Sedan', model: 'Hyundai Ioniq or similar',
    pax: 4, bags: 2, hand: 1, tiers: [2.39, 1.85, 1.33], min: 35, airport: 50, hourly: 50,
    desc: 'A comfortable, budget-friendly sedan such as a Hyundai Ioniq or similar. Room for up to 4 passengers with 2 large suitcases and 1 carry-on bag. Your driver helps with your bags and takes the most direct route, so you can sit back and relax.',
  },
  {
    id: 'xl', photo: 'assets/img/car-xl.jpg', credit: 'Hyundai Motor Group', name: 'Economy XL', model: 'Toyota Prius+ or similar',
    pax: 4, bags: 4, hand: 0, tiers: [3.06, 2.05, 1.55], min: 40, airport: 60, hourly: 55,
    desc: 'A roomier economy car such as a Toyota Prius+ or similar, with extra space for luggage. Room for up to 4 passengers and up to 4 large suitcases, for a relaxed ride wherever you are going.',
  },
  {
    id: 'bus', photo: 'assets/img/car-bus.jpg', credit: 'Madeline Liu', name: 'Business Sedan', model: 'Tesla Model 3 or similar',
    pax: 2, bags: 2, hand: 1, tiers: [3.61, 2.45, 1.75], min: 45, airport: 75, hourly: 70,
    desc: 'Quiet, premium comfort in a Tesla Model 3 or similar. Room for up to 2 passengers, 2 large suitcases and 1 carry-on bag, with a professional driver and a calm, smooth ride so you can work, take calls or simply relax on the way.',
  },
  {
    id: 'suv', photo: 'assets/img/car-suv.jpg', credit: 'Václav Pechar', name: 'SUV', model: 'Mercedes-Benz or similar',
    pax: 4, bags: 4, hand: 4, tiers: [3.78, 2.55, 1.95], min: 45, airport: 80, hourly: 75,
    desc: 'A spacious premium Mercedes-Benz or similar with room for up to 4 passengers, 4 large suitcases and 4 carry-on bags. A relaxed choice for any journey when you need plenty of luggage space.',
  },
  {
    id: 'van', photo: 'assets/img/car-van.jpg', credit: 'Dominik QN', name: 'Standard Van', model: 'Volkswagen Transporter or similar',
    pax: 7, bags: 6, hand: 4, tiers: [3.78, 2.55, 1.95], min: 45, airport: 80, hourly: 80,
    desc: 'A spacious van such as a Volkswagen Transporter or similar, with room for up to 7 passengers, 6 large suitcases and 4 carry-on bags. Everyone travels together in one comfortable vehicle.',
  },
  {
    id: 'bvan', photo: 'assets/img/car-bvan.jpg', credit: 'Paolo Resteghini', name: 'Business Van', model: 'Mercedes-Benz Vito or similar',
    pax: 6, bags: 5, hand: 3, tiers: [4.06, 2.65, 2.05], min: 45, airport: 90, hourly: 85,
    desc: 'A Mercedes-Benz Vito or similar with extra comfort and legroom. Room for up to 6 passengers, 5 large suitcases and 3 carry-on bags, with comfortable seating, climate control and a professional driver.',
  },
  {
    id: 'lux', photo: 'assets/img/car-lux.jpg', credit: 'William G', name: 'Luxury Van', model: 'Mercedes-Benz V-Class or similar',
    pax: 7, bags: 7, hand: 4, tiers: [4.89, 2.95, 2.30], min: 50, airport: 100, hourly: 100,
    desc: 'Our top-tier Mercedes-Benz V-Class or similar: quiet, spacious and finished to a premium standard. Room for up to 7 passengers, 7 large suitcases and 4 carry-on bags, with a smooth, refined ride.',
  },
];

export function rateFor(v, km) {
  if (km <= 30) return v.tiers[0];
  if (km <= 80) return v.tiers[1];
  return v.tiers[2];
}

export function distanceFare(v, km) {
  if (km <= MIN_FARE_KM) return v.min;
  return Math.max(v.min, km * rateFor(v, km));
}

export const eur = (n) =>
  '€' + (Math.round(n * 100) / 100).toLocaleString('en-IE', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
