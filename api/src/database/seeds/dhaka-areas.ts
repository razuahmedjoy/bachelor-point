/**
 * Starting set of Dhaka neighbourhoods popular with bachelors.
 *
 * Centres are approximate and boundaries are generated as circles of
 * `radiusM` metres around them (boundary_source = 'approximate'). Replace
 * them with real OpenStreetMap admin boundaries later
 * (see README "Area boundaries"); nothing else needs to change.
 *
 * Aliases feed the scraper's area detection: add common misspellings.
 */
export interface AreaSeed {
  slug: string;
  nameEn: string;
  nameBn: string;
  lng: number;
  lat: number;
  radiusM: number;
  aliases: string[];
}

export const DHAKA_AREAS: AreaSeed[] = [
  { slug: 'mirpur-1', nameEn: 'Mirpur 1', nameBn: 'মিরপুর ১', lng: 90.3537, lat: 23.7956, radiusM: 800, aliases: ['mirpur-1', 'mirpur 01', 'মিরপুর-১', 'মিরপুর ০১'] },
  { slug: 'mirpur-2', nameEn: 'Mirpur 2', nameBn: 'মিরপুর ২', lng: 90.3632, lat: 23.8051, radiusM: 700, aliases: ['mirpur-2', 'mirpur 02', 'মিরপুর-২'] },
  { slug: 'mirpur-10', nameEn: 'Mirpur 10', nameBn: 'মিরপুর ১০', lng: 90.3687, lat: 23.8069, radiusM: 800, aliases: ['mirpur-10', 'mirpur10', 'মিরপুর-১০'] },
  { slug: 'mirpur-11', nameEn: 'Mirpur 11', nameBn: 'মিরপুর ১১', lng: 90.3668, lat: 23.8186, radiusM: 700, aliases: ['mirpur-11', 'মিরপুর-১১'] },
  { slug: 'mirpur-12', nameEn: 'Mirpur 12', nameBn: 'মিরপুর ১২', lng: 90.3637, lat: 23.8279, radiusM: 700, aliases: ['mirpur-12', 'মিরপুর-১২'] },
  { slug: 'pallabi', nameEn: 'Pallabi', nameBn: 'পল্লবী', lng: 90.3641, lat: 23.8275, radiusM: 900, aliases: ['pollobi', 'pallabi'] },
  { slug: 'kazipara', nameEn: 'Kazipara', nameBn: 'কাজীপাড়া', lng: 90.3729, lat: 23.7972, radiusM: 600, aliases: ['kazi para', 'kazipara'] },
  { slug: 'shewrapara', nameEn: 'Shewrapara', nameBn: 'শেওড়াপাড়া', lng: 90.3755, lat: 23.7902, radiusM: 600, aliases: ['sewrapara', 'shewra para'] },
  { slug: 'agargaon', nameEn: 'Agargaon', nameBn: 'আগারগাঁও', lng: 90.3800, lat: 23.7779, radiusM: 900, aliases: ['agargaon', 'agargao'] },
  { slug: 'shyamoli', nameEn: 'Shyamoli', nameBn: 'শ্যামলী', lng: 90.3650, lat: 23.7740, radiusM: 700, aliases: ['shamoli', 'shyamoli'] },
  { slug: 'gabtoli', nameEn: 'Gabtoli', nameBn: 'গাবতলী', lng: 90.3438, lat: 23.7837, radiusM: 900, aliases: ['gabtali'] },
  { slug: 'mohammadpur', nameEn: 'Mohammadpur', nameBn: 'মোহাম্মদপুর', lng: 90.3589, lat: 23.7662, radiusM: 1400, aliases: ['mohammedpur', 'mohamadpur', 'মোহাম্মাদপুর'] },
  { slug: 'lalmatia', nameEn: 'Lalmatia', nameBn: 'লালমাটিয়া', lng: 90.3680, lat: 23.7550, radiusM: 600, aliases: ['lalmatia'] },
  { slug: 'dhanmondi', nameEn: 'Dhanmondi', nameBn: 'ধানমন্ডি', lng: 90.3742, lat: 23.7461, radiusM: 1300, aliases: ['dhanmondi', 'dhanmandi', 'ধানমণ্ডি'] },
  { slug: 'kalabagan', nameEn: 'Kalabagan', nameBn: 'কলাবাগান', lng: 90.3810, lat: 23.7495, radiusM: 500, aliases: ['kalabagan'] },
  { slug: 'farmgate', nameEn: 'Farmgate', nameBn: 'ফার্মগেট', lng: 90.3897, lat: 23.7577, radiusM: 700, aliases: ['farm gate', 'ফার্মগেইট'] },
  { slug: 'tejgaon', nameEn: 'Tejgaon', nameBn: 'তেজগাঁও', lng: 90.3925, lat: 23.7639, radiusM: 1000, aliases: ['tejgao', 'tejgaon'] },
  { slug: 'mohakhali', nameEn: 'Mohakhali', nameBn: 'মহাখালী', lng: 90.4006, lat: 23.7781, radiusM: 900, aliases: ['mohakhali', 'mahakhali'] },
  { slug: 'banani', nameEn: 'Banani', nameBn: 'বনানী', lng: 90.4029, lat: 23.7937, radiusM: 900, aliases: ['banani'] },
  { slug: 'gulshan-1', nameEn: 'Gulshan 1', nameBn: 'গুলশান ১', lng: 90.4167, lat: 23.7808, radiusM: 800, aliases: ['gulshan-1', 'গুলশান-১'] },
  { slug: 'gulshan-2', nameEn: 'Gulshan 2', nameBn: 'গুলশান ২', lng: 90.4144, lat: 23.7948, radiusM: 800, aliases: ['gulshan-2', 'গুলশান-২'] },
  { slug: 'baridhara', nameEn: 'Baridhara', nameBn: 'বারিধারা', lng: 90.4210, lat: 23.8000, radiusM: 800, aliases: ['baridhara'] },
  { slug: 'notun-bazar', nameEn: 'Notun Bazar', nameBn: 'নতুন বাজার', lng: 90.4240, lat: 23.7980, radiusM: 600, aliases: ['natun bazar', 'notunbazar'] },
  { slug: 'badda', nameEn: 'Badda', nameBn: 'বাড্ডা', lng: 90.4265, lat: 23.7806, radiusM: 900, aliases: ['badda', 'বাড্ডা'] },
  { slug: 'merul-badda', nameEn: 'Merul Badda', nameBn: 'মেরুল বাড্ডা', lng: 90.4255, lat: 23.7726, radiusM: 600, aliases: ['merul', 'merul badda'] },
  { slug: 'rampura', nameEn: 'Rampura', nameBn: 'রামপুরা', lng: 90.4214, lat: 23.7612, radiusM: 900, aliases: ['rampura'] },
  { slug: 'banasree', nameEn: 'Banasree', nameBn: 'বনশ্রী', lng: 90.4413, lat: 23.7633, radiusM: 900, aliases: ['banashree', 'bonosree', 'bonoshree'] },
  { slug: 'aftabnagar', nameEn: 'Aftabnagar', nameBn: 'আফতাবনগর', lng: 90.4467, lat: 23.7685, radiusM: 800, aliases: ['aftab nagar'] },
  { slug: 'bashundhara', nameEn: 'Bashundhara R/A', nameBn: 'বসুন্ধরা আ/এ', lng: 90.4526, lat: 23.8193, radiusM: 1500, aliases: ['bashundhara', 'basundhara', 'bashundhara ra', 'বসুন্ধরা'] },
  { slug: 'kuril', nameEn: 'Kuril', nameBn: 'কুড়িল', lng: 90.4210, lat: 23.8200, radiusM: 700, aliases: ['kuril', 'kuril bishwa road'] },
  { slug: 'khilkhet', nameEn: 'Khilkhet', nameBn: 'খিলক্ষেত', lng: 90.4210, lat: 23.8310, radiusM: 900, aliases: ['khilkhet'] },
  { slug: 'uttara', nameEn: 'Uttara', nameBn: 'উত্তরা', lng: 90.3795, lat: 23.8759, radiusM: 2500, aliases: ['uttara'] },
  { slug: 'moghbazar', nameEn: 'Moghbazar', nameBn: 'মগবাজার', lng: 90.4044, lat: 23.7489, radiusM: 700, aliases: ['mogbazar', 'maghbazar'] },
  { slug: 'malibagh', nameEn: 'Malibagh', nameBn: 'মালিবাগ', lng: 90.4126, lat: 23.7486, radiusM: 700, aliases: ['malibag'] },
  { slug: 'khilgaon', nameEn: 'Khilgaon', nameBn: 'খিলগাঁও', lng: 90.4256, lat: 23.7516, radiusM: 900, aliases: ['khilgao', 'khilgaon'] },
  { slug: 'shahbagh', nameEn: 'Shahbagh', nameBn: 'শাহবাগ', lng: 90.3958, lat: 23.7387, radiusM: 600, aliases: ['shahbag'] },
  { slug: 'nilkhet', nameEn: 'Nilkhet', nameBn: 'নীলক্ষেত', lng: 90.3850, lat: 23.7330, radiusM: 500, aliases: ['nilkhet', 'নিলক্ষেত'] },
  { slug: 'azimpur', nameEn: 'Azimpur', nameBn: 'আজিমপুর', lng: 90.3865, lat: 23.7270, radiusM: 600, aliases: ['azimpur'] },
  { slug: 'lalbagh', nameEn: 'Lalbagh', nameBn: 'লালবাগ', lng: 90.3882, lat: 23.7189, radiusM: 800, aliases: ['lalbag', 'old dhaka', 'পুরান ঢাকা'] },
  { slug: 'paltan', nameEn: 'Paltan', nameBn: 'পল্টন', lng: 90.4130, lat: 23.7340, radiusM: 600, aliases: ['purana paltan', 'naya paltan'] },
  { slug: 'motijheel', nameEn: 'Motijheel', nameBn: 'মতিঝিল', lng: 90.4172, lat: 23.7330, radiusM: 700, aliases: ['motijheel', 'motijhil'] },
  { slug: 'wari', nameEn: 'Wari', nameBn: 'ওয়ারী', lng: 90.4190, lat: 23.7180, radiusM: 600, aliases: ['wari'] },
  { slug: 'jatrabari', nameEn: 'Jatrabari', nameBn: 'যাত্রাবাড়ী', lng: 90.4349, lat: 23.7104, radiusM: 1000, aliases: ['jatrabari'] },
];

/**
 * Added later: more neighbourhoods, and two broad "parent" areas (Mirpur,
 * Gulshan) for ads that only say "Mirpur" or "Gulshan". Area matching tries
 * the longest name first, so "Mirpur 10" still maps to Mirpur 10.
 */
export const DHAKA_AREAS_EXTRA: AreaSeed[] = [
  { slug: 'mirpur', nameEn: 'Mirpur', nameBn: 'মিরপুর', lng: 90.3654, lat: 23.8103, radiusM: 2800, aliases: ['mirpur', 'মিরপুর'] },
  { slug: 'gulshan', nameEn: 'Gulshan', nameBn: 'গুলশান', lng: 90.4152, lat: 23.788, radiusM: 1500, aliases: ['gulshan', 'গুলশান'] },
  { slug: 'vatara', nameEn: 'Vatara', nameBn: 'ভাটারা', lng: 90.429, lat: 23.802, radiusM: 900, aliases: ['bhatara', 'vatara', 'ভাটারা'] },
  { slug: 'adabor', nameEn: 'Adabor', nameBn: 'আদাবর', lng: 90.353, lat: 23.774, radiusM: 800, aliases: ['adabar', 'adabor'] },
  { slug: 'kafrul', nameEn: 'Kafrul', nameBn: 'কাফরুল', lng: 90.3875, lat: 23.7889, radiusM: 800, aliases: ['kafrul'] },
  { slug: 'bhashantek', nameEn: 'Bhashantek', nameBn: 'ভাষানটেক', lng: 90.39, lat: 23.813, radiusM: 700, aliases: ['vasantek', 'bhasantek'] },
  { slug: 'cantonment', nameEn: 'Dhaka Cantonment', nameBn: 'ঢাকা ক্যান্টনমেন্ট', lng: 90.4, lat: 23.82, radiusM: 1500, aliases: ['cantonment', 'ক্যান্টনমেন্ট'] },
  { slug: 'dakshinkhan', nameEn: 'Dakshinkhan', nameBn: 'দক্ষিণখান', lng: 90.43, lat: 23.855, radiusM: 1200, aliases: ['dakkhinkhan', 'dakshin khan'] },
  { slug: 'uttarkhan', nameEn: 'Uttarkhan', nameBn: 'উত্তরখান', lng: 90.44, lat: 23.885, radiusM: 1200, aliases: ['uttar khan'] },
  { slug: 'turag', nameEn: 'Turag', nameBn: 'তুরাগ', lng: 90.36, lat: 23.888, radiusM: 1500, aliases: ['turag', 'diabari', 'দিয়াবাড়ি'] },
  { slug: 'hazaribagh', nameEn: 'Hazaribagh', nameBn: 'হাজারীবাগ', lng: 90.36, lat: 23.735, radiusM: 900, aliases: ['hazaribag'] },
  { slug: 'shantinagar', nameEn: 'Shantinagar', nameBn: 'শান্তিনগর', lng: 90.414, lat: 23.7395, radiusM: 500, aliases: ['santinagar'] },
  { slug: 'basabo', nameEn: 'Basabo', nameBn: 'বাসাবো', lng: 90.431, lat: 23.742, radiusM: 700, aliases: ['bashabo', 'sabujbagh', 'সবুজবাগ'] },
  { slug: 'mugda', nameEn: 'Mugda', nameBn: 'মুগদা', lng: 90.43, lat: 23.73, radiusM: 700, aliases: ['mugdapara'] },
  { slug: 'demra', nameEn: 'Demra', nameBn: 'ডেমরা', lng: 90.49, lat: 23.71, radiusM: 1500, aliases: ['demra', 'staff quarter'] },
];

/** Extra spellings for areas seeded earlier (matched in scraped ads and in search suggestions). */
export const EXTRA_ALIASES: Record<string, string[]> = {
  agargaon: ['sher-e-bangla nagar', 'sher e bangla nagar', 'শেরেবাংলা নগর'],
  mohakhali: ['mohakhali dohs', 'মহাখালী ডিওএইচএস'],
  banani: ['banani dohs'],
  dhanmondi: ['jigatola', 'জিগাতলা'],
  mohammadpur: ['rayer bazar', 'rayerbazar', 'রায়ের বাজার'],
  tejgaon: ['kawran bazar', 'karwan bazar', 'কারওয়ান বাজার'],
  bashundhara: ['bashundhara r/a', 'বসুন্ধরা আবাসিক'],
  uttara: ['uttara sector', 'উত্তরা সেক্টর'],
};
