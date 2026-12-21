import heroCourtImg from '../assets/hero-court.jpg';
import gallerySmashImg from '../assets/gallery-smash.jpg';
import galleryRallyImg from '../assets/gallery-rally.jpg';
import galleryFacilityImg from '../assets/gallery-facility.jpg';
import stadiumSpotlightImg from '../assets/stadium-spotlight.jpg';

export const COURT_IMAGES = {
  hero: heroCourtImg,
  smash: gallerySmashImg,
  rally: galleryRallyImg,
  facility: galleryFacilityImg,
  spotlight: stadiumSpotlightImg,
};

export const GALLERY_ITEMS = [
  {
    id: 'gal-1',
    title: 'Main Indoor Wooden Court',
    category: 'Indoor Court',
    description: 'Professional shock-absorbing maple hardwood court with crisp international boundary markings.',
    src: heroCourtImg,
  },
  {
    id: 'gal-2',
    title: 'Spacious Playing Hall & Seating',
    category: 'Playing Area',
    description: 'Well-ventilated indoor arena with side bench seating, gear cubbies, and generous run-off space.',
    src: galleryFacilityImg,
  },
  {
    id: 'gal-3',
    title: 'High-Intensity Singles & Doubles Rally',
    category: 'Action Shots',
    description: 'Bright anti-glare overhead LED fixtures ensure clear shuttle visibility during fast rallies.',
    src: galleryRallyImg,
  },
  {
    id: 'gal-4',
    title: 'Power Smash Practice Zone',
    category: 'Action Shots',
    description: 'High ceiling clearance built for effortless clears, lifts, and jump smashes.',
    src: gallerySmashImg,
  },
  {
    id: 'gal-5',
    title: 'Evening Stadium Lighting & Facilities',
    category: 'Court Facilities',
    description: 'Uniform tournament-grade illumination, shuttlecock & gear space for 5 AM – 11 PM sessions.',
    src: stadiumSpotlightImg,
  },
];

export const FACILITIES = [
  {
    title: 'Pro Wooden Court Surface',
    description: 'Cushioned indoor hardwood flooring engineered for grip, knee protection, and consistent bounce.',
    iconKey: 'layers',
  },
  {
    title: 'Anti-Glare Stadium LEDs',
    description: 'Bright overhead lighting positioned along court sidelines so shuttles never disappear in glare.',
    iconKey: 'sun',
  },
  {
    title: '5:00 AM – 11:00 PM Access',
    description: '18 daily 1-hour slots from early morning fitness sessions through late-evening matches.',
    iconKey: 'clock',
  },
  {
    title: 'Pay at Court Convenience',
    description: 'Instant online slot reservation with simple Pay at Court settlement via Cash or UPI QR.',
    iconKey: 'wallet',
  },
];

export const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/',
  facebook: 'https://www.facebook.com/',
  mapsQuery:
    'https://www.google.com/maps/search/?api=1&query=Jai+Shivaray+Kelivanam+Badminton+Court+Service+Road+Jain+Mandir+Gujral+Petrol+Pump+Dadawadi+Jalgaon',
  mapsEmbed:
    'https://maps.google.com/maps?q=Dadawadi%20Jalgaon%20Gujral%20Petrol%20Pump&t=&z=15&ie=UTF8&iwloc=&output=embed',
};
