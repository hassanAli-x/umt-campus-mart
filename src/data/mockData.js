export const DEFAULT_CATEGORIES = [
  'All',
  'Electronics',
  'Books & Notes',
  'Fashion',
  'Accessories',
  'Sports',
  'Furniture',
  'Other',
]

export const UMT_MEETUP_SPOTS = [
  'UMT Library',
  'Main Building',
  'Main Building Cafe Shop',
  'SDT',
  'SEN Building',
  'CB1 Building',
  'CB2',
  'Masjid',
  'Main Gate',
]

export const CONDITIONS = ['Box Packed', 'Like New', 'Good', 'Fair']

export function formatPrice(amount) {
  const num = Number(amount)
  return `Rs. ${Number.isFinite(num) ? num.toLocaleString('en-PK') : '0'}`
}

export const INITIAL_PRODUCTS = [
  {
    id: 'p-1',
    title: 'Sony WH-CH520 Wireless Headphones',
    price: 8500,
    category: 'Electronics',
    condition: 'Like New',
    meetupSpot: 'Main Building Cafe Shop',
    description:
      '50-hour battery life, multipoint Bluetooth, USB-C fast charging. Barely used, comes with original charging cable.',
    sellerName: 'Hira Siddiqui',
    sellerDept: 'BS Media • 5th Sem',
    contact: '0312-5552299 (WhatsApp)',
    postedAt: '2h ago',
    imageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'p-2',
    title: 'Data Structures & Algorithms in C++ (4th Ed.)',
    price: 1400,
    category: 'Books & Notes',
    condition: 'Like New',
    meetupSpot: 'UMT Library',
    description:
      'Clean copy with zero highlighted pages. Used for CS-214 at UMT. Includes handwritten past-paper notes if needed.',
    sellerName: 'Hamza Tariq',
    sellerDept: 'BSCS • 5th Sem',
    contact: '0300-5551234 (WhatsApp)',
    postedAt: '3h ago',
    imageUrl:
      'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'p-3',
    title: 'UMT Varsity Fleece Hoodie (Navy, Large)',
    price: 1800,
    category: 'Fashion',
    condition: 'Like New',
    meetupSpot: 'SDT',
    description:
      'Heavyweight fleece campus hoodie, size L. Worn twice, zero fading or pilling.',
    sellerName: 'Omar Malik',
    sellerDept: 'BBA • 6th Sem',
    contact: 'omar.malik@umt.edu.pk',
    postedAt: '5h ago',
    imageUrl:
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'p-4',
    title: 'Minimalist Wooden Study Desk Lamp',
    price: 2200,
    category: 'Furniture',
    condition: 'Like New',
    meetupSpot: 'CB2',
    description:
      'Warm LED desk lamp with adjustable arm. Ideal for hostel study tables and late-night exam prep.',
    sellerName: 'Zainab Raza',
    sellerDept: 'BBA • 3rd Sem',
    contact: '0333-5554411 (WhatsApp)',
    postedAt: '1d ago',
    imageUrl:
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'p-5',
    title: '26-Inch Mountain Cycle (Disc Brakes)',
    price: 22000,
    category: 'Sports',
    condition: 'Good',
    meetupSpot: 'Main Gate',
    description:
      'Smooth gear shifting, recently serviced tires and brakes. Ideal for commuting around Johar Town and UMT.',
    sellerName: 'Usman Farooq',
    sellerDept: 'BSME • 7th Sem',
    contact: '0345-5557788 (WhatsApp)',
    postedAt: '1d ago',
    imageUrl:
      'https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'p-6',
    title: 'Logitech M331 Silent Wireless Mouse',
    price: 2600,
    category: 'Electronics',
    condition: 'Good',
    meetupSpot: 'SDT',
    description:
      'Super quiet clicks, great for library study sessions. Long battery life with nano USB receiver included.',
    sellerName: 'Bilal Ahmed',
    sellerDept: 'BSSE • 6th Sem',
    contact: '0321-5559876 (WhatsApp)',
    postedAt: '2d ago',
    imageUrl:
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'p-7',
    title: 'Canvas Campus Backpack (15.6" Laptop)',
    price: 3100,
    category: 'Accessories',
    condition: 'Like New',
    meetupSpot: 'CB1 Building',
    description:
      'Durable water-resistant canvas backpack with padded laptop sleeve and bottle pockets.',
    sellerName: 'Ayesha Khan',
    sellerDept: 'BSEE • 4th Sem',
    contact: 'ayesha.k@umt.edu.pk',
    postedAt: '3d ago',
    imageUrl:
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'p-8',
    title: 'Casio fx-991EX ClassWiz Calculator',
    price: 3800,
    category: 'Other',
    condition: 'Like New',
    meetupSpot: 'SEN Building',
    description:
      'Original Casio fx-991EX in box with slide cover. Allowed in all UMT engineering and math exams.',
    sellerName: 'Saad Mahmood',
    sellerDept: 'BS Math • 4th Sem',
    contact: 'saad.m@umt.edu.pk',
    postedAt: '4d ago',
    imageUrl:
      'https://images.unsplash.com/photo-1587145820266-a5951ee6f620?auto=format&fit=crop&w=900&q=80',
  },
]
