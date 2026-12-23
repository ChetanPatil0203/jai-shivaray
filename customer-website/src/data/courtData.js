import heroCourtImg from '../assets/hero-court.jpg';
import heroStadiumImg from '../assets/hero-stadium.jpg';
import playerActionImg from '../assets/player-action.jpg';
import gallerySmashImg from '../assets/gallery-smash.jpg';
import galleryRallyImg from '../assets/gallery-rally.jpg';
import galleryFacilityImg from '../assets/gallery-facility.jpg';
import stadiumSpotlightImg from '../assets/stadium-spotlight.jpg';
import realCourt1Img from '../assets/real-court-1.jpg';
import realCourt2Img from '../assets/real-court-2.jpg';
import realEntranceImg from '../assets/real-entrance.webp';
import realCourtTourVideo from '../assets/real-court-tour.mp4';

export const COURT_IMAGES = {
  hero: heroCourtImg,
  stadium: heroStadiumImg,
  playerAction: playerActionImg,
  smash: gallerySmashImg,
  rally: galleryRallyImg,
  facility: galleryFacilityImg,
  spotlight: stadiumSpotlightImg,
  realCourt1: realCourt1Img,
  realCourt2: realCourt2Img,
  realEntrance: realEntranceImg,
  tourVideo: realCourtTourVideo,
};

export const GALLERY_ITEMS = [
  {
    id: 'gal-1',
    title: 'Jai Shivaray Kelivanam Indoor Court',
    category: 'Our Court',
    featured: true,
    description:
      'Original view of our green tournament-grade indoor court, bright LED lighting, and high-ceiling hall.',
    src: realCourt1Img,
  },
  {
    id: 'gal-2',
    title: 'Playing Area & Sideline Deck',
    category: 'Playing Area',
    description:
      'Full court view featuring crisp boundary lines, regulation net, and comfortable player benches.',
    src: realCourt2Img,
  },
  {
    id: 'gal-3',
    title: 'JSK Sports Main Entrance (Dadawadi)',
    category: 'Facilities',
    description:
      'Exterior view of Jai Shivaray Kelivanam · JSK Sports Badminton Court on Service Road, Dadawadi, Jalgaon.',
    src: realEntranceImg,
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
  instagram: 'https://www.instagram.com/jsk.sportsacademy/',
  facebook: 'https://www.facebook.com/',
  mapsQuery:
    'https://www.google.com/maps/search/?api=1&query=Jai+Shivaray+Kelivanam+Badminton+Court+Service+Road+Jain+Mandir+Gujral+Petrol+Pump+Dadawadi+Jalgaon',
  mapsEmbed:
    'https://maps.google.com/maps?q=Dadawadi%20Jalgaon%20Gujral%20Petrol%20Pump&t=&z=15&ie=UTF8&iwloc=&output=embed',
};
