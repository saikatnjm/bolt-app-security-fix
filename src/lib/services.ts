export interface Service {
  id: string;
  name: string;
  description: string;
  duration: string;
  price: number;
}

export const SERVICES: Service[] = [
  {
    id: 'haircut',
    name: 'Haircut & Styling',
    description: 'Consultation, precision cut and a finish with styling.',
    duration: '45 min',
    price: 350,
  },
  {
    id: 'color',
    name: 'Full Color',
    description: 'All-over color with gloss treatment for lasting shine.',
    duration: '90 min',
    price: 1200,
  },
  {
    id: 'highlights',
    name: 'Highlights',
    description: 'Foiled or balayage highlights, toner and blow-dry included.',
    duration: '120 min',
    price: 1800,
  },
  {
    id: 'trim-blowout',
    name: 'Blowout & Trim',
    description: 'Deep-conditioning wash, trim and a polished blowout.',
    duration: '40 min',
    price: 300,
  },
  {
    id: 'manicure',
    name: 'Classic Manicure',
    description: 'Shaping, cuticle care, hand massage and polish.',
    duration: '30 min',
    price: 220,
  },
  {
    id: 'pedicure',
    name: 'Spa Pedicure',
    description: 'Soak, scrub, callus care, massage and your choice of polish.',
    duration: '50 min',
    price: 320,
  },
  {
    id: 'facial',
    name: 'Deep-Cleansing Facial',
    description: 'Steam, extraction, mask and moisturizer for your skin type.',
    duration: '60 min',
    price: 550,
  },
  {
    id: 'bridal',
    name: 'Bridal Package',
    description: 'Trial plus day-of hair styling and makeup for the big day.',
    duration: '150 min',
    price: 2500,
  },
];

export const TIME_SLOTS = [
  '09:30', '10:30', '11:30', '12:30', '13:30',
  '14:30', '15:30', '16:30', '17:30', '18:30',
];

export function formatPrice(price: number): string {
  return `$${price.toLocaleString('en-US')}`;
}

export function formatTimeSlot(slot: string): string {
  const [h, m] = slot.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatDate(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00`);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}
