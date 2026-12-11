// ─── Single source of truth for all categories, subcategories, and tags ───────
// To add/edit categories, modify this file only.

export interface NicheCategory {
  label: string;
  subcategories: string[];
}

export const NICHE_CATEGORIES: NicheCategory[] = [
  {
    label: "Fashion & Apparel",
    subcategories: ["Women's Fashion", "Men's Fashion", "Kids' Fashion", "Activewear", "Streetwear", "Modest Fashion", "Abayas & Kaftans", "Uniforms", "Seasonal Collections"],
  },
  {
    label: "Luxury Fashion",
    subcategories: ["Designer Clothing", "Haute Couture", "Luxury Basics", "Premium Denim", "Evening Wear"],
  },
  {
    label: "Shoes & Footwear",
    subcategories: ["Women's Shoes", "Men's Shoes", "Kids' Shoes", "Sneakers", "Heels", "Sandals", "Boots", "Sports Shoes"],
  },
  {
    label: "Bags & Leather Goods",
    subcategories: ["Handbags", "Backpacks", "Wallets & Cardholders", "Belts", "Laptop Bags", "Travel Bags", "Luxury Bags"],
  },
  {
    label: "Jewelry & Accessories",
    subcategories: ["Gold Jewelry", "Silver Jewelry", "Diamond Jewelry", "Fashion Jewelry", "Rings", "Bracelets", "Necklaces", "Earrings", "Sunglasses", "Scarves & Shawls"],
  },
  {
    label: "Watches",
    subcategories: ["Luxury Watches", "Smart Watches", "Sports Watches", "Fashion Watches", "Kids Watches"],
  },
  {
    label: "Beauty & Cosmetics",
    subcategories: ["Makeup", "Foundations & Concealers", "Lipsticks", "Eye Makeup", "Nail Products", "Setting Sprays", "Makeup Tools"],
  },
  {
    label: "Skincare",
    subcategories: ["Face Serums", "Moisturizers", "Sunscreen", "Face Masks", "Eye Creams", "Toners", "Cleansers", "Acne Care", "Anti-Aging"],
  },
  {
    label: "Haircare",
    subcategories: ["Shampoo & Conditioner", "Hair Oils", "Hair Masks", "Styling Products", "Hair Growth", "Hair Extensions", "Wigs"],
  },
  {
    label: "Perfumes & Fragrances",
    subcategories: ["Oud & Arabian Perfumes", "Western Fragrances", "Unisex Fragrances", "Home Fragrances", "Body Mists", "Candles"],
  },
  {
    label: "Health & Wellness",
    subcategories: ["Vitamins & Minerals", "Protein & Fitness", "Herbal Products", "Essential Oils", "Mental Wellness", "Medical Devices"],
  },
  {
    label: "Supplements",
    subcategories: ["Protein Powder", "Pre-Workout", "Vitamins", "Weight Management", "Collagen", "Omega-3", "Probiotics"],
  },
  {
    label: "Pharmacy & Medical",
    subcategories: ["OTC Medicines", "Medical Equipment", "First Aid", "Dental Care", "Eye Care", "Diabetic Supplies"],
  },
  {
    label: "Food & Beverage",
    subcategories: ["Snacks", "Condiments & Sauces", "Ready-to-Eat", "Specialty Foods", "Organic Food", "Lebanese Cuisine", "International Cuisine"],
  },
  {
    label: "Olive Oil & Gourmet Foods",
    subcategories: ["Extra Virgin Olive Oil", "Infused Oils", "Zaatar & Spices", "Vinegars", "Honey", "Artisan Foods"],
  },
  {
    label: "Coffee & Tea",
    subcategories: ["Specialty Coffee", "Arabic Coffee", "Tea Blends", "Coffee Machines", "Coffee Accessories", "Subscriptions"],
  },
  {
    label: "Chocolate & Sweets",
    subcategories: ["Artisan Chocolate", "Lebanese Sweets", "Cookies & Cakes", "Gifting Boxes", "Vegan Sweets", "Sugar-Free"],
  },
  {
    label: "Home & Garden",
    subcategories: ["Home Accessories", "Bedding & Linens", "Curtains", "Rugs", "Lighting", "Candles & Diffusers", "Storage", "Garden Tools"],
  },
  {
    label: "Home Decor",
    subcategories: ["Wall Art", "Decorative Objects", "Mirrors", "Vases", "Photo Frames", "Indoor Plants", "Seasonal Decor"],
  },
  {
    label: "Furniture",
    subcategories: ["Living Room", "Bedroom", "Dining", "Office Furniture", "Outdoor Furniture", "Kids Furniture", "Modular Furniture"],
  },
  {
    label: "Kitchen & Dining",
    subcategories: ["Cookware", "Tableware", "Bakeware", "Kitchen Appliances", "Storage Containers", "Coffee & Tea Accessories"],
  },
  {
    label: "Electronics & Tech",
    subcategories: ["Smartphones", "Tablets", "Headphones", "Smart Home", "Cameras", "Drones", "Wearables"],
  },
  {
    label: "Mobile Accessories",
    subcategories: ["Phone Cases", "Screen Protectors", "Chargers & Cables", "Power Banks", "AirPods Cases", "Watch Bands"],
  },
  {
    label: "Computers & Accessories",
    subcategories: ["Laptops", "Monitors", "Keyboards & Mice", "Storage", "Webcams", "Desk Accessories"],
  },
  {
    label: "Gaming",
    subcategories: ["Gaming Accessories", "Controllers", "Gaming Chairs", "Headsets", "Merch", "Gaming PCs"],
  },
  {
    label: "Sports & Outdoors",
    subcategories: ["Team Sports", "Water Sports", "Cycling", "Hiking & Camping", "Yoga", "Boxing & Martial Arts"],
  },
  {
    label: "Fitness Equipment",
    subcategories: ["Home Gym", "Weights & Bars", "Resistance Bands", "Cardio Equipment", "Gym Accessories"],
  },
  {
    label: "Padel & Tennis",
    subcategories: ["Padel Rackets", "Tennis Rackets", "Balls", "Padel Bags", "Court Accessories", "Shoes"],
  },
  {
    label: "Pet Supplies",
    subcategories: ["Dog Supplies", "Cat Supplies", "Pet Food", "Pet Grooming", "Pet Accessories", "Aquarium"],
  },
  {
    label: "Baby & Kids",
    subcategories: ["Baby Clothing", "Diapers & Care", "Strollers & Car Seats", "Feeding", "Baby Monitors", "Kids' Accessories"],
  },
  {
    label: "Toys & Games",
    subcategories: ["Educational Toys", "Board Games", "Action Figures", "Dolls", "Building Sets", "Outdoor Toys"],
  },
  {
    label: "Books & Education",
    subcategories: ["Arabic Books", "Children Books", "Textbooks", "Self-Help", "Islamic Books", "Stationery"],
  },
  {
    label: "Office Supplies",
    subcategories: ["Stationery", "Printers & Ink", "Ergonomic Accessories", "Filing & Storage", "Whiteboards"],
  },
  {
    label: "Art & Crafts",
    subcategories: ["Painting", "Drawing", "Knitting & Sewing", "Handmade Gifts", "Craft Kits", "Calligraphy"],
  },
  {
    label: "Flowers & Gifts",
    subcategories: ["Fresh Flowers", "Dried Flowers", "Floral Arrangements", "Gift Hampers", "Seasonal Gifts"],
  },
  {
    label: "Personalized Gifts",
    subcategories: ["Engraved Items", "Custom Prints", "Photo Gifts", "Custom Jewelry", "Corporate Gifts", "Name Gifts"],
  },
  {
    label: "Wedding & Event Supplies",
    subcategories: ["Wedding Favors", "Decorations", "Invitations", "Bridal Accessories", "Table Settings", "Event Props"],
  },
  {
    label: "Automotive",
    subcategories: ["Engine Parts", "Tires & Wheels", "Fluids & Lubricants", "Detailing", "Lighting"],
  },
  {
    label: "Car Accessories",
    subcategories: ["Seat Covers", "Dash Cameras", "Car Organizers", "Phone Mounts", "Air Fresheners", "Roof Racks"],
  },
  {
    label: "Motorcycle Accessories",
    subcategories: ["Helmets", "Gloves", "Jackets", "Motorcycle Parts", "Luggage"],
  },
  {
    label: "Construction & Hardware",
    subcategories: ["Building Materials", "Plumbing", "Electrical", "Tiles & Flooring", "Paint & Coatings"],
  },
  {
    label: "Tools & Equipment",
    subcategories: ["Power Tools", "Hand Tools", "Measuring Tools", "Safety Equipment", "Tool Storage"],
  },
  {
    label: "Solar Equipment",
    subcategories: ["Solar Panels", "Inverters & Batteries", "Solar Lighting", "Solar Water Heaters", "Accessories"],
  },
  {
    label: "Security & CCTV",
    subcategories: ["IP Cameras", "DVR & NVR Systems", "Access Control", "Alarm Systems", "Smart Locks"],
  },
  {
    label: "Air Conditioning & HVAC",
    subcategories: ["AC Units", "Ventilation", "Filters", "Smart Thermostats", "Accessories"],
  },
  {
    label: "Restaurant Supplies",
    subcategories: ["Kitchen Equipment", "Tableware & Servingware", "Food Storage", "Disposables", "Bar Supplies"],
  },
  {
    label: "Packaging Supplies",
    subcategories: ["Boxes & Bags", "Eco Packaging", "Branded Packaging", "Bubble Wrap & Foam", "Labels & Tape"],
  },
  {
    label: "Cleaning Products",
    subcategories: ["Household Cleaners", "Industrial Cleaners", "Disinfectants", "Cleaning Tools", "Eco Cleaning"],
  },
  {
    label: "Household Essentials",
    subcategories: ["Tissues & Paper", "Detergents", "Air Fresheners", "Insect Control", "Water Dispensers"],
  },
  {
    label: "Travel & Luggage",
    subcategories: ["Suitcases", "Travel Accessories", "Neck Pillows", "Travel Organizers", "Luggage Tags"],
  },
  {
    label: "Subscription Boxes",
    subcategories: ["Beauty Boxes", "Food Boxes", "Book Clubs", "Coffee Subscriptions", "Wellness Boxes"],
  },
  {
    label: "Industrial & B2B",
    subcategories: ["Safety Equipment", "Machinery", "Raw Materials", "Wholesale Products", "Lab Supplies"],
  },
  {
    label: "Digital Products",
    subcategories: ["Templates", "E-books", "Online Courses", "Presets & Filters", "Fonts & Graphics", "Software"],
  },
  {
    label: "Services",
    subcategories: ["Consulting", "Design Services", "Marketing", "Photography", "Coaching"],
  },
  {
    label: "Other",
    subcategories: ["Miscellaneous", "Niche Collectibles", "Seasonal / Limited Edition"],
  },
];

// Flat list of all industry names for selects/filters
export const NICHES: string[] = NICHE_CATEGORIES.map((c) => c.label).sort((a, b) => a.localeCompare(b));

// Get subcategories for a given industry
export function getSubcategories(industry: string): string[] {
  return NICHE_CATEGORIES.find((c) => c.label === industry)?.subcategories ?? [];
}

// Predefined tags for the multi-select tag system
export const PREDEFINED_TAGS: string[] = [
  // Tier
  "Luxury",
  "Premium",
  "Mid-Range",
  "Budget",
  // Product type
  "One Product Store",
  "Multi Product Store",
  "Subscription",
  // Production
  "Handmade",
  "Made in Lebanon",
  "Locally Sourced",
  "Imported",
  // Sustainability
  "Organic",
  "Eco-Friendly",
  "Sustainable",
  "Vegan",
  // Business model
  "B2B",
  "B2C",
  "Wholesale",
  "Retail",
  "Dropshipping",
  // Order value
  "High AOV",
  "Low AOV",
  // Payments
  "Cash on Delivery",
  "International Shipping",
  "Lebanon Only",
  // Language
  "Arabic",
  "French",
  "English",
  "Bilingual",
  // Marketing channels
  "TikTok Brand",
  "Facebook Ads",
  "Google Ads",
  "Influencer Brand",
  "Organic SEO",
  // Store maturity
  "New Store",
  "Established",
  "Growing",
  // AI confidence markers
  "AI Detected",
];

export const COUNTRIES: string[] = [
  "Lebanon",
  "Saudi Arabia",
  "UAE",
  "Kuwait",
  "Qatar",
  "Bahrain",
  "Oman",
  "Jordan",
  "Egypt",
  "Iraq",
  "Syria",
  "Palestine",
  "Morocco",
  "Tunisia",
  "Algeria",
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "Germany",
  "France",
  "Netherlands",
  "Sweden",
  "Spain",
  "Italy",
  "Turkey",
  "Other",
].sort((a, b) => a.localeCompare(b));

export const TAG_GROUPS: Record<string, string[]> = {
  "Tier": ["Luxury", "Premium", "Mid-Range", "Budget"],
  "Product Type": ["One Product Store", "Multi Product Store", "Subscription"],
  "Production": ["Handmade", "Made in Lebanon", "Locally Sourced", "Imported"],
  "Sustainability": ["Organic", "Eco-Friendly", "Sustainable", "Vegan"],
  "Business Model": ["B2B", "B2C", "Wholesale", "Retail", "Dropshipping"],
  "Order Value": ["High AOV", "Low AOV"],
  "Payments": ["Cash on Delivery", "International Shipping", "Lebanon Only"],
  "Language": ["Arabic", "French", "English", "Bilingual"],
  "Marketing": ["TikTok Brand", "Facebook Ads", "Google Ads", "Influencer Brand", "Organic SEO"],
  "Maturity": ["New Store", "Established", "Growing"],
};
