import { db, usersTable, propertiesTable, roomsTable, bookingsTable, policiesTable, loyaltyTiersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
// @ts-ignore â€” bcryptjs types not in catalog, seed-only script
import bcrypt from "bcryptjs";

async function seed() {
  console.log("ðŸŒ± Seeding Diwan Stays databaseâ€¦");

  // â”€â”€ Users â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const hash = (pw: string) => bcrypt.hash(pw, 10);

  let [admin] = await db.insert(usersTable).values({
    name: "Diwan Admin",
    email: "admin@diwan.om",
    passwordHash: await hash("admin123"),
    role: "super_admin",
    status: "active",
    phone: "+96890000001",
  }).onConflictDoNothing().returning();

  let [owner1] = await db.insert(usersTable).values({
    name: "Mohammed Al Balushi",
    email: "owner1@diwan.om",
    passwordHash: await hash("owner123"),
    role: "owner",
    status: "active",
    phone: "+96891111111",
  }).onConflictDoNothing().returning();

  let [owner2] = await db.insert(usersTable).values({
    name: "Fatima Al Rashdi",
    email: "owner2@diwan.om",
    passwordHash: await hash("owner123"),
    role: "owner",
    status: "active",
    phone: "+96892222222",
  }).onConflictDoNothing().returning();

  let [customer1] = await db.insert(usersTable).values({
    name: "Ahmed Al Siyabi",
    email: "customer1@diwan.om",
    passwordHash: await hash("customer123"),
    role: "customer",
    status: "active",
    phone: "+96893333333",
  }).onConflictDoNothing().returning();

  let [customer2] = await db.insert(usersTable).values({
    name: "Layla Al Harthi",
    email: "customer2@diwan.om",
    passwordHash: await hash("customer123"),
    role: "customer",
    status: "active",
    phone: "+96894444444",
  }).onConflictDoNothing().returning();

  console.log("âœ… Users seeded");
  console.log(`   Admin:      admin@diwan.om / admin123`);
  console.log(`   Owner 1:    owner1@diwan.om / owner123`);
  console.log(`   Owner 2:    owner2@diwan.om / owner123`);
  console.log(`   Customer 1: customer1@diwan.om / customer123`);
  console.log(`   Customer 2: customer2@diwan.om / customer123`);

  // â”€â”€ Default Platform Policies â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  await db.insert(policiesTable).values([
    { slug: "checkin_time",      category: "checkin",      sortOrder: 0,  isMandatory: true,  isHostEditable: true,  titleEn: "Check-in Time",        titleAr: "ÙˆÙ‚Øª ØªØ³Ø¬ÙŠÙ„ Ø§Ù„ÙˆØµÙˆÙ„",     descriptionEn: "From 3:00 PM",                                                       descriptionAr: "Ù…Ù† Ø§Ù„Ø³Ø§Ø¹Ø© 3:00 Ù…Ø³Ø§Ø¡Ù‹" },
    { slug: "checkout_time",     category: "checkin",      sortOrder: 1,  isMandatory: true,  isHostEditable: true,  titleEn: "Check-out Time",       titleAr: "ÙˆÙ‚Øª ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ù…ØºØ§Ø¯Ø±Ø©",   descriptionEn: "Before 12:00 PM",                                                    descriptionAr: "Ù‚Ø¨Ù„ Ø§Ù„Ø³Ø§Ø¹Ø© 12:00 Ø¸Ù‡Ø±Ù‹Ø§" },
    { slug: "early_checkin",     category: "checkin",      sortOrder: 2,  isMandatory: false, isHostEditable: true,  titleEn: "Flexible Timing",      titleAr: "ØªÙˆÙ‚ÙŠØª Ù…Ø±Ù†",             descriptionEn: "Early check-in or late check-out may be arranged with the host.",     descriptionAr: "ÙŠÙ…ÙƒÙ† ØªØ±ØªÙŠØ¨ Ø§Ù„ÙˆØµÙˆÙ„ Ø§Ù„Ù…Ø¨ÙƒØ± Ø£Ùˆ Ø§Ù„Ù…ØºØ§Ø¯Ø±Ø© Ø§Ù„Ù…ØªØ£Ø®Ø±Ø© Ù…Ø¹ Ø§Ù„Ù…Ø¶ÙŠÙ." },
    { slug: "res_instant",       category: "reservation",  sortOrder: 10, isMandatory: true,  isHostEditable: false, titleEn: "Instant Confirmation", titleAr: "ØªØ£ÙƒÙŠØ¯ ÙÙˆØ±ÙŠ",            descriptionEn: "Instant confirmation upon successful payment â€” no waiting period.",   descriptionAr: "ØªØ£ÙƒÙŠØ¯ ÙÙˆØ±ÙŠ Ø¹Ù†Ø¯ Ø¥ØªÙ…Ø§Ù… Ø§Ù„Ø¯ÙØ¹ â€” Ø¨Ø¯ÙˆÙ† ÙØªØ±Ø© Ø§Ù†ØªØ¸Ø§Ø±." },
    { slug: "res_payment",       category: "reservation",  sortOrder: 11, isMandatory: true,  isHostEditable: false, titleEn: "Payment Secures Dates",titleAr: "Ø§Ù„Ø¯ÙØ¹ ÙŠØ¤Ù…Ù‘Ù† Ø§Ù„ØªÙˆØ§Ø±ÙŠØ®",  descriptionEn: "Dates are secured only after full payment is received.",              descriptionAr: "ØªÙØ­Ø¬Ø² Ø§Ù„ØªÙˆØ§Ø±ÙŠØ® Ø­ØµØ±ÙŠÙ‹Ø§ Ø¨Ø¹Ø¯ Ø§Ø³ØªÙ„Ø§Ù… Ø§Ù„Ø¯ÙØ¹ Ø§Ù„ÙƒØ§Ù…Ù„." },
    { slug: "res_non_transfer",  category: "reservation",  sortOrder: 12, isMandatory: true,  isHostEditable: false, titleEn: "Non-Transferable",     titleAr: "ØºÙŠØ± Ù‚Ø§Ø¨Ù„ Ù„Ù„ØªØ­ÙˆÙŠÙ„",      descriptionEn: "Reservations are non-transferable to other guests or dates.",         descriptionAr: "Ù„Ø§ ÙŠÙ…ÙƒÙ† ØªØ­ÙˆÙŠÙ„ Ø§Ù„Ø­Ø¬Ø² Ù„Ø¶ÙŠÙˆÙ Ø£Ùˆ ØªÙˆØ§Ø±ÙŠØ® Ø£Ø®Ø±Ù‰." },
    { slug: "res_id_required",   category: "reservation",  sortOrder: 13, isMandatory: false, isHostEditable: true,  titleEn: "ID Required",          titleAr: "Ù‡ÙˆÙŠØ© Ù…Ø·Ù„ÙˆØ¨Ø©",           descriptionEn: "A valid ID may be required at check-in.",                            descriptionAr: "Ù‚Ø¯ ÙŠÙØ·Ù„Ø¨ Ø¨Ø·Ø§Ù‚Ø© Ù‡ÙˆÙŠØ© Ø³Ø§Ø±ÙŠØ© Ø¹Ù†Ø¯ ØªØ³Ø¬ÙŠÙ„ Ø§Ù„ÙˆØµÙˆÙ„." },
    { slug: "cancel_full",       category: "cancellation", sortOrder: 20, isMandatory: true,  isHostEditable: false, titleEn: "Full Refund",          titleAr: "Ø§Ø³ØªØ±Ø¯Ø§Ø¯ ÙƒØ§Ù…Ù„",          descriptionEn: "More than 7 days before check-in: Full refund, no questions asked.", descriptionAr: "Ø£ÙƒØ«Ø± Ù…Ù† 7 Ø£ÙŠØ§Ù… Ù‚Ø¨Ù„ Ø§Ù„ÙˆØµÙˆÙ„: Ø§Ø³ØªØ±Ø¯Ø§Ø¯ ÙƒØ§Ù…Ù„ Ø¨Ø¯ÙˆÙ† Ø£ÙŠ Ø£Ø³Ø¦Ù„Ø©." },
    { slug: "cancel_partial",    category: "cancellation", sortOrder: 21, isMandatory: true,  isHostEditable: false, titleEn: "Partial Refund",       titleAr: "Ø§Ø³ØªØ±Ø¯Ø§Ø¯ Ø¬Ø²Ø¦ÙŠ",          descriptionEn: "3 â€“ 7 days before check-in: 50% refund of the total booking amount.", descriptionAr: "3 â€“ 7 Ø£ÙŠØ§Ù… Ù‚Ø¨Ù„ Ø§Ù„ÙˆØµÙˆÙ„: Ø§Ø³ØªØ±Ø¯Ø§Ø¯ 50% Ù…Ù† Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ù…Ø¨Ù„Øº Ø§Ù„Ø­Ø¬Ø²." },
    { slug: "cancel_none",       category: "cancellation", sortOrder: 22, isMandatory: true,  isHostEditable: false, titleEn: "No Refund",            titleAr: "Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø§Ø³ØªØ±Ø¯Ø§Ø¯",       descriptionEn: "Less than 3 days before check-in: No refund â€” the full amount is charged.", descriptionAr: "Ø£Ù‚Ù„ Ù…Ù† 3 Ø£ÙŠØ§Ù… Ù‚Ø¨Ù„ Ø§Ù„ÙˆØµÙˆÙ„: Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø§Ø³ØªØ±Ø¯Ø§Ø¯ â€” ÙŠÙØ®ØµÙ… Ø§Ù„Ù…Ø¨Ù„Øº ÙƒØ§Ù…Ù„Ù‹Ø§." },
    { slug: "cancel_service_fee",category: "cancellation", sortOrder: 23, isMandatory: true,  isHostEditable: false, titleEn: "Service Fee",          titleAr: "Ø±Ø³ÙˆÙ… Ø§Ù„Ø®Ø¯Ù…Ø©",           descriptionEn: "Service fees are non-refundable in all cases.",                      descriptionAr: "Ø±Ø³ÙˆÙ… Ø§Ù„Ø®Ø¯Ù…Ø© ØºÙŠØ± Ù‚Ø§Ø¨Ù„Ø© Ù„Ù„Ø§Ø³ØªØ±Ø¯Ø§Ø¯ ÙÙŠ Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø£Ø­ÙˆØ§Ù„." },
  ]).onConflictDoNothing();
  console.log("âœ… Default policies seeded");

  await db.insert(loyaltyTiersTable).values([
    {
      slug: "member",
      nameEn: "Member",
      nameAr: "Ø¹Ø¶Ùˆ",
      rewardPercentage: 2,
      maxRedemptionPercentage: 10,
      color: "#2563eb",
      icon: "sparkles",
      sortOrder: 0,
      benefits: [{ en: "Earn credit on paid bookings", ar: "Ø§ÙƒØ³Ø¨ Ø±ØµÙŠØ¯Ø§ Ø¹Ù„Ù‰ Ø§Ù„Ø­Ø¬ÙˆØ²Ø§Øª Ø§Ù„Ù…Ø¯ÙÙˆØ¹Ø©" }],
    },
    {
      slug: "silver",
      nameEn: "Silver",
      nameAr: "ÙØ¶ÙŠ",
      requiredCompletedBookings: 3,
      requiredYearlySpend: 250,
      requiredLifetimeSpend: 500,
      rewardPercentage: 3,
      maxRedemptionPercentage: 12,
      color: "#64748b",
      icon: "medal",
      sortOrder: 10,
      benefits: [{ en: "Higher earning rate", ar: "Ù†Ø³Ø¨Ø© Ù…ÙƒØ§ÙØ¢Øª Ø£Ø¹Ù„Ù‰" }],
    },
    {
      slug: "gold",
      nameEn: "Gold",
      nameAr: "Ø°Ù‡Ø¨ÙŠ",
      requiredCompletedBookings: 7,
      requiredYearlySpend: 750,
      requiredLifetimeSpend: 1500,
      rewardPercentage: 5,
      maxRedemptionPercentage: 15,
      color: "#ca8a04",
      icon: "crown",
      sortOrder: 20,
      benefits: [{ en: "Premium earning rate", ar: "Ù†Ø³Ø¨Ø© Ù…ÙƒØ§ÙØ¢Øª Ù…Ù…ÙŠØ²Ø©" }],
    },
    {
      slug: "platinum",
      nameEn: "Platinum",
      nameAr: "Ø¨Ù„Ø§ØªÙŠÙ†ÙŠ",
      requiredCompletedBookings: 15,
      requiredYearlySpend: 2000,
      requiredLifetimeSpend: 5000,
      rewardPercentage: 7,
      maxRedemptionPercentage: 20,
      color: "#0f766e",
      icon: "gem",
      sortOrder: 30,
      benefits: [{ en: "Top earning rate", ar: "Ø£Ø¹Ù„Ù‰ Ù†Ø³Ø¨Ø© Ù…ÙƒØ§ÙØ¢Øª" }],
    },
  ]).onConflictDoNothing();
  console.log("âœ… Loyalty tiers seeded");

  if (!admin) [admin] = await db.select().from(usersTable).where(eq(usersTable.email, "admin@diwan.om"));
  if (!owner1) [owner1] = await db.select().from(usersTable).where(eq(usersTable.email, "owner1@diwan.om"));
  if (!owner2) [owner2] = await db.select().from(usersTable).where(eq(usersTable.email, "owner2@diwan.om"));
  if (!customer1) [customer1] = await db.select().from(usersTable).where(eq(usersTable.email, "customer1@diwan.om"));
  if (!customer2) [customer2] = await db.select().from(usersTable).where(eq(usersTable.email, "customer2@diwan.om"));

  const [propertyCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(propertiesTable);

  if ((propertyCount?.count ?? 0) > 0) {
    console.log("Properties already exist - skipping property + booking seed.");
    return;
  }

  if (!owner1 || !owner2 || !customer1 || !customer2) {
    console.log("Required demo users are missing - skipping property + booking seed.");
    return;
  }

  // â”€â”€ Properties â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // All prices in OMR. Realistic Oman market rates.

  const [prop1] = await db.insert(propertiesTable).values({
    ownerId: owner1.id,
    name: "Rose Valley Chalet",
    nameAr: "Ø´Ø§Ù„ÙŠÙ‡ ÙˆØ§Ø¯ÙŠ Ø§Ù„ÙˆØ±ÙˆØ¯",
    description: "A stunning mountain chalet in Jebel Akhdar with panoramic rose terrace views. The perfect retreat for couples and families seeking cool mountain air and authentic Omani hospitality.",
    type: "chalet",
    city: "Jebel Akhdar",
    address: "Al Ayn Village, Jebel Akhdar, Ad Dakhiliyah",
    pricePerNight: 45.000,
    maxGuests: 6, bedrooms: 3, bathrooms: 2,
    amenities: ["WiFi", "Parking", "Kitchen", "Mountain View", "BBQ Area"],
    images: ["https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800", "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800"],
    rating: 4.8, reviewCount: 42, featured: true,
    hostName: "Mohammed Al Balushi", status: "approved",
    latitude: 23.0531, longitude: 57.5183,
  }).returning();

  const [prop2] = await db.insert(propertiesTable).values({
    ownerId: owner1.id,
    name: "Desert Dunes Villa",
    nameAr: "ÙÙŠÙ„Ø§ ÙƒØ«Ø¨Ø§Ù† Ø§Ù„ØµØ­Ø±Ø§Ø¡",
    description: "An exclusive desert villa at the edge of Wahiba Sands with a private pool, outdoor fire pit, and stargazing terrace. Experience the silence and wonder of the Omani desert.",
    type: "villa",
    city: "Wahiba Sands",
    address: "Bidiyah, Ash Sharqiyah",
    pricePerNight: 78.500,
    maxGuests: 8, bedrooms: 4, bathrooms: 3,
    amenities: ["WiFi", "Parking", "Private Pool", "Desert View", "BBQ Area", "Kitchen"],
    images: ["https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800", "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800"],
    rating: 4.9, reviewCount: 28, featured: true,
    hostName: "Mohammed Al Balushi", status: "approved",
    latitude: 22.3247, longitude: 58.9019,
  }).returning();

  const [prop3] = await db.insert(propertiesTable).values({
    ownerId: owner2.id,
    name: "Musandam Fjord Hotel",
    nameAr: "ÙÙ†Ø¯Ù‚ Ø®ÙˆØ± Ù…Ø³Ù†Ø¯Ù…",
    description: "A luxury boutique hotel perched above the dramatic Musandam fjords. Each room has a private balcony with views of turquoise waters and ancient limestone cliffs.",
    type: "hotel",
    city: "Musandam",
    address: "Khasab, Musandam",
    pricePerNight: 62.000,
    maxGuests: 4, bedrooms: 2, bathrooms: 2,
    amenities: ["WiFi", "Parking", "Sea View", "Kitchen", "Air Conditioning"],
    images: ["https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=800", "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800"],
    rating: 4.7, reviewCount: 55, featured: true,
    hostName: "Fatima Al Rashdi", status: "approved",
    latitude: 26.1831, longitude: 56.2462,
  }).returning();

  const [prop4] = await db.insert(propertiesTable).values({
    ownerId: owner2.id,
    name: "Salalah Coconut Apartment",
    nameAr: "Ø´Ù‚Ø© Ø¬ÙˆØ² Ø§Ù„Ù‡Ù†Ø¯ ØµÙ„Ø§Ù„Ø©",
    description: "A breezy seaside apartment surrounded by Salalah's lush coconut groves. Perfect during Khareef season when the misty monsoon transforms Dhofar into a green paradise.",
    type: "apartment",
    city: "Salalah",
    address: "Al Hafah, Salalah, Dhofar",
    pricePerNight: 28.000,
    maxGuests: 4, bedrooms: 2, bathrooms: 1,
    amenities: ["WiFi", "Parking", "Kitchen", "Sea View", "Air Conditioning"],
    images: ["https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800", "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800"],
    rating: 4.5, reviewCount: 33, featured: false,
    hostName: "Fatima Al Rashdi", status: "approved",
    latitude: 17.0151, longitude: 54.0924,
  }).returning();

  const [prop5] = await db.insert(propertiesTable).values({
    ownerId: owner1.id,
    name: "Al Mouj Marina Villa",
    nameAr: "ÙÙŠÙ„Ø§ Ø§Ù„Ù…ÙˆØ¬ Ù…Ø³Ù‚Ø·",
    description: "A stunning seafront villa in Oman's premier marina development. Features a private pool, direct beach access, and panoramic views of the Arabian Sea. Modern interiors with traditional Omani touches throughout.",
    type: "villa",
    city: "Muscat",
    address: "Al Mouj, Muscat Governorate",
    pricePerNight: 125.000,
    maxGuests: 10, bedrooms: 5, bathrooms: 4,
    amenities: ["Private Pool", "WiFi", "Parking", "Kitchen", "Sea View", "BBQ Area", "Air Conditioning"],
    images: ["https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800", "https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=800"],
    rating: 4.9, reviewCount: 38, featured: true,
    hostName: "Mohammed Al Balushi", status: "approved",
    latitude: 23.6168, longitude: 58.5000,
  }).returning();

  const [prop6] = await db.insert(propertiesTable).values({
    ownerId: owner1.id,
    name: "Qurum Beach Apartment",
    nameAr: "Ø´Ù‚Ø© Ø´Ø§Ø·Ø¦ Ø§Ù„Ù‚Ø±Ù…",
    description: "A bright and modern apartment steps from Qurum Beach. Enjoy the corniche, natural park, and Muscat's best restaurants right from your doorstep. Ideal for couples and small families exploring the capital.",
    type: "apartment",
    city: "Muscat",
    address: "Qurum, Muscat Governorate",
    pricePerNight: 32.000,
    maxGuests: 4, bedrooms: 2, bathrooms: 1,
    amenities: ["WiFi", "Parking", "Kitchen", "Beach Access", "Air Conditioning", "Washing Machine"],
    images: ["https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800", "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800"],
    rating: 4.6, reviewCount: 61, featured: false,
    hostName: "Mohammed Al Balushi", status: "approved",
    latitude: 23.5957, longitude: 58.4059,
  }).returning();

  const [prop7] = await db.insert(propertiesTable).values({
    ownerId: owner2.id,
    name: "Mutrah Corniche Apartment",
    nameAr: "Ø´Ù‚Ø© ÙƒÙˆØ±Ù†ÙŠØ´ Ù…Ø·Ø±Ø­",
    description: "Charming apartment overlooking the historic Mutrah Corniche and fishing harbour. Wake up to the aroma of frankincense from the nearby souq. A true old-Muscat experience with modern comforts.",
    type: "apartment",
    city: "Mutrah",
    address: "Mutrah Corniche, Muscat Governorate",
    pricePerNight: 24.000,
    maxGuests: 3, bedrooms: 1, bathrooms: 1,
    amenities: ["WiFi", "Sea View", "Kitchen", "Air Conditioning"],
    images: ["https://images.unsplash.com/photo-1544124499-58912cbddaad?w=800", "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800"],
    rating: 4.4, reviewCount: 29, featured: false,
    hostName: "Fatima Al Rashdi", status: "approved",
    latitude: 23.6280, longitude: 58.5922,
  }).returning();

  const [prop8] = await db.insert(propertiesTable).values({
    ownerId: owner1.id,
    name: "Nizwa Fort Heritage Chalet",
    nameAr: "Ø´Ø§Ù„ÙŠÙ‡ Ù‚Ù„Ø¹Ø© Ù†Ø²ÙˆÙ‰ Ø§Ù„ØªØ±Ø§Ø«ÙŠ",
    description: "A beautifully restored stone chalet in the shadow of the iconic Nizwa Fort. Explore the famous date and silverware souqs, then return to a serene courtyard with a traditional falaj water channel.",
    type: "chalet",
    city: "Nizwa",
    address: "Old Town, Nizwa, Ad Dakhiliyah",
    pricePerNight: 48.000,
    maxGuests: 6, bedrooms: 3, bathrooms: 2,
    amenities: ["WiFi", "Parking", "Kitchen", "Courtyard", "Air Conditioning", "Heritage Views"],
    images: ["https://images.unsplash.com/photo-1548438294-1ad5d5f4f063?w=800", "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800"],
    rating: 4.8, reviewCount: 47, featured: true,
    hostName: "Mohammed Al Balushi", status: "approved",
    latitude: 22.9330, longitude: 57.5271,
  }).returning();

  const [prop9] = await db.insert(propertiesTable).values({
    ownerId: owner2.id,
    name: "Salalah Khareef Chalet",
    nameAr: "Ø´Ø§Ù„ÙŠÙ‡ Ø®Ø±ÙŠÙ ØµÙ„Ø§Ù„Ø©",
    description: "Experience the magic of Khareef monsoon season in this cosy chalet nestled among misty green mountains. Waterfalls, lush valleys, and cool temperatures make Salalah's Khareef unlike anywhere else on Earth.",
    type: "chalet",
    city: "Salalah",
    address: "Itin, Dhofar Governorate",
    pricePerNight: 55.000,
    maxGuests: 8, bedrooms: 4, bathrooms: 2,
    amenities: ["WiFi", "Parking", "Kitchen", "Mountain View", "BBQ Area", "Air Conditioning"],
    images: ["https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800", "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=800"],
    rating: 4.7, reviewCount: 52, featured: true,
    hostName: "Fatima Al Rashdi", status: "approved",
    latitude: 17.1059, longitude: 54.1304,
  }).returning();

  const [prop10] = await db.insert(propertiesTable).values({
    ownerId: owner2.id,
    name: "Sur Turtle Reserve Villa",
    nameAr: "ÙÙŠÙ„Ø§ Ù…Ø­Ù…ÙŠØ© Ø§Ù„Ø³Ù„Ø§Ø­Ù Ø³ÙˆØ±",
    description: "Luxury villa minutes from Ras Al Jinz Turtle Reserve, where you can witness green turtles nesting at night. Features a rooftop terrace for stargazing over the Arabian Sea.",
    type: "villa",
    city: "Sur",
    address: "Ras Al Jinz, Ash Sharqiyah",
    pricePerNight: 95.000,
    maxGuests: 8, bedrooms: 4, bathrooms: 3,
    amenities: ["WiFi", "Parking", "Private Pool", "Sea View", "Kitchen", "Rooftop Terrace", "Air Conditioning"],
    images: ["https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800", "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=800"],
    rating: 4.9, reviewCount: 34, featured: true,
    hostName: "Fatima Al Rashdi", status: "approved",
    latitude: 22.5665, longitude: 59.5289,
  }).returning();

  const [prop11] = await db.insert(propertiesTable).values({
    ownerId: owner1.id,
    name: "Bimmah Lagoon Chalet",
    nameAr: "Ø´Ø§Ù„ÙŠÙ‡ Ù„Ø§Ø¬ÙˆÙ† Ø¨Ù…Ø©",
    description: "A charming chalet minutes from the famous Bimmah Sinkhole â€” a turquoise natural pool surrounded by limestone. Explore Fins Beach, one of Oman's most beautiful hidden coves, right nearby.",
    type: "chalet",
    city: "Quriyat",
    address: "Dibab, South Al Batinah",
    pricePerNight: 42.000,
    maxGuests: 6, bedrooms: 3, bathrooms: 2,
    amenities: ["WiFi", "Parking", "Kitchen", "BBQ Area", "Air Conditioning", "Nature Views"],
    images: ["https://images.unsplash.com/photo-1543968996-ee822b8176ba?w=800", "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=800"],
    rating: 4.7, reviewCount: 41, featured: false,
    hostName: "Mohammed Al Balushi", status: "approved",
    latitude: 23.2600, longitude: 58.8910,
  }).returning();

  const [prop12] = await db.insert(propertiesTable).values({
    ownerId: owner2.id,
    name: "Sohar Corniche Hotel",
    nameAr: "ÙÙ†Ø¯Ù‚ ÙƒÙˆØ±Ù†ÙŠØ´ ØµØ­Ø§Ø±",
    description: "A comfortable modern hotel on the Sohar waterfront, home to Oman's ancient trading heritage. Clean rooms, a rooftop pool, and easy access to Sohar Fort and the copper souq.",
    type: "hotel",
    city: "Sohar",
    address: "Corniche Road, Sohar, North Al Batinah",
    pricePerNight: 38.000,
    maxGuests: 4, bedrooms: 2, bathrooms: 2,
    amenities: ["WiFi", "Parking", "Pool", "Sea View", "Air Conditioning", "Restaurant"],
    images: ["https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800", "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=800"],
    rating: 4.5, reviewCount: 63, featured: false,
    hostName: "Fatima Al Rashdi", status: "approved",
    latitude: 24.3470, longitude: 56.7481,
  }).returning();

  const [prop13] = await db.insert(propertiesTable).values({
    ownerId: owner1.id,
    name: "Al Hamra Ancient Town Villa",
    nameAr: "ÙÙŠÙ„Ø§ Ø§Ù„Ø­Ù…Ø±Ø§Ø¡ Ø§Ù„Ø¨Ù„Ø¯Ø© Ø§Ù„Ù‚Ø¯ÙŠÙ…Ø©",
    description: "Stay inside a lovingly restored 400-year-old mud-brick tower house in Al Hamra, one of Oman's best-preserved ancient towns. Misfat Al Abriyeen village and Wadi Ghul are close by.",
    type: "villa",
    city: "Al Hamra",
    address: "Old Town, Al Hamra, Ad Dakhiliyah",
    pricePerNight: 68.000,
    maxGuests: 6, bedrooms: 3, bathrooms: 2,
    amenities: ["WiFi", "Parking", "Courtyard", "Mountain View", "Kitchen", "Heritage Architecture"],
    images: ["https://images.unsplash.com/photo-1564585222527-c2777a5bc6cb?w=800", "https://images.unsplash.com/photo-1518684079-3c830dcef090?w=800"],
    rating: 4.8, reviewCount: 26, featured: true,
    hostName: "Mohammed Al Balushi", status: "approved",
    latitude: 22.6858, longitude: 57.3264,
  }).returning();

  const [prop14] = await db.insert(propertiesTable).values({
    ownerId: owner2.id,
    name: "Masirah Island Beach Chalet",
    nameAr: "Ø´Ø§Ù„ÙŠÙ‡ Ø´Ø§Ø·Ø¦ Ø¬Ø²ÙŠØ±Ø© Ù…ØµÙŠØ±Ø©",
    description: "A peaceful beachfront chalet on Masirah Island, Oman's largest island and a world-class windsurfing destination. Pristine beaches, loggerhead turtles, and zero crowds await.",
    type: "chalet",
    city: "Masirah",
    address: "North Beach, Masirah Island, Ash Sharqiyah",
    pricePerNight: 45.000,
    maxGuests: 6, bedrooms: 3, bathrooms: 2,
    amenities: ["WiFi", "Beach Access", "Kitchen", "BBQ Area", "Water Sports"],
    images: ["https://images.unsplash.com/photo-1573843981267-be1480e62e1e?w=800", "https://images.unsplash.com/photo-1540541338287-41700207dee6?w=800"],
    rating: 4.6, reviewCount: 22, featured: false,
    hostName: "Fatima Al Rashdi", status: "approved",
    latitude: 20.3500, longitude: 58.8500,
  }).returning();

  const [prop15] = await db.insert(propertiesTable).values({
    ownerId: owner1.id,
    name: "Bahla Fort View Hotel",
    nameAr: "ÙÙ†Ø¯Ù‚ Ø¥Ø·Ù„Ø§Ù„Ø© Ù‚Ù„Ø¹Ø© Ø¨Ù‡Ù„Ø§Ø¡",
    description: "A welcoming boutique hotel facing the UNESCO-listed Bahla Fort â€” one of the oldest fortifications in Arabia. Explore the famous pottery souq and nearby date farms.",
    type: "hotel",
    city: "Bahla",
    address: "Fort Road, Bahla, Ad Dakhiliyah",
    pricePerNight: 35.000,
    maxGuests: 4, bedrooms: 2, bathrooms: 1,
    amenities: ["WiFi", "Parking", "Air Conditioning", "Heritage Views", "Restaurant"],
    images: ["https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800", "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=800"],
    rating: 4.5, reviewCount: 31, featured: false,
    hostName: "Mohammed Al Balushi", status: "approved",
    latitude: 22.9636, longitude: 57.3064,
  }).returning();

  const [prop16] = await db.insert(propertiesTable).values({
    ownerId: owner2.id,
    name: "Barka Heritage Hotel",
    nameAr: "ÙÙ†Ø¯Ù‚ Ø¨Ø±ÙƒØ§Ø¡ Ø§Ù„ØªØ±Ø§Ø«ÙŠ",
    description: "A charming mid-range hotel in historic Barka, famous for its sea fort and bull-fighting tradition. Halfway between Muscat and Sohar â€” a perfect base for exploring the Batinah coast.",
    type: "hotel",
    city: "Barka",
    address: "Main Road, Barka, South Al Batinah",
    pricePerNight: 30.000,
    maxGuests: 4, bedrooms: 2, bathrooms: 1,
    amenities: ["WiFi", "Parking", "Pool", "Air Conditioning", "Restaurant"],
    images: ["https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800", "https://images.unsplash.com/photo-1455587734955-081b22074882?w=800"],
    rating: 4.3, reviewCount: 44, featured: false,
    hostName: "Fatima Al Rashdi", status: "approved",
    latitude: 23.6748, longitude: 57.8927,
  }).returning();

  console.log("âœ… Properties seeded (16 properties across Oman)");

  // â”€â”€ Rooms â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (prop1) {
    await db.insert(roomsTable).values([
      { propertyId: prop1.id, name: "Mountain Suite", type: "suite", maxGuests: 4, bedrooms: 2, bathrooms: 1, pricePerNight: 45.000, totalRooms: 3, availableRooms: 3, available: true, roomStatus: "available", amenities: ["WiFi", "Mountain View"] },
      { propertyId: prop1.id, name: "Rose Garden Room", type: "double", maxGuests: 2, bedrooms: 1, bathrooms: 1, pricePerNight: 28.000, totalRooms: 5, availableRooms: 4, available: true, roomStatus: "available", amenities: ["WiFi", "Mountain View", "Air Conditioning"] },
    ]);
  }
  if (prop3) {
    await db.insert(roomsTable).values([
      { propertyId: prop3.id, name: "Fjord View Suite", type: "suite", maxGuests: 2, bedrooms: 1, bathrooms: 1, pricePerNight: 62.000, totalRooms: 8, availableRooms: 8, available: true, roomStatus: "available", amenities: ["WiFi", "Sea View", "Air Conditioning"] },
      { propertyId: prop3.id, name: "Khasab Family Room", type: "family", maxGuests: 4, bedrooms: 2, bathrooms: 1, pricePerNight: 75.000, totalRooms: 4, availableRooms: 3, available: true, roomStatus: "available", amenities: ["WiFi", "Sea View"] },
    ]);
  }
  if (prop12) {
    await db.insert(roomsTable).values([
      { propertyId: prop12.id, name: "Sea View Double", type: "double", maxGuests: 2, bedrooms: 1, bathrooms: 1, pricePerNight: 38.000, totalRooms: 10, availableRooms: 10, available: true, roomStatus: "available", amenities: ["WiFi", "Sea View", "Air Conditioning"] },
      { propertyId: prop12.id, name: "Standard Twin", type: "twin", maxGuests: 2, bedrooms: 1, bathrooms: 1, pricePerNight: 32.000, totalRooms: 8, availableRooms: 7, available: true, roomStatus: "available", amenities: ["WiFi", "Air Conditioning"] },
    ]);
  }
  console.log("âœ… Rooms seeded");

  // â”€â”€ Bookings â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (prop1 && prop2 && prop3 && prop8) {
    await db.insert(bookingsTable).values([
      {
        propertyId: prop1.id, userId: customer1.id,
        guestName: "Ahmed Al Siyabi", guestEmail: "customer1@diwan.om", guestPhone: "+968 9333 3333",
        checkIn: "2026-05-15", checkOut: "2026-05-18", guests: 2,
        totalPrice: 135.000, status: "confirmed", paymentStatus: "paid",
        notes: "Celebrating anniversary, please prepare flowers",
      },
      {
        propertyId: prop2.id, userId: customer1.id,
        guestName: "Ahmed Al Siyabi", guestEmail: "customer1@diwan.om", guestPhone: "+968 9333 3333",
        checkIn: "2026-06-01", checkOut: "2026-06-05", guests: 4,
        totalPrice: 314.000, status: "pending", paymentStatus: "pending",
        notes: "Family trip with children",
      },
      {
        propertyId: prop3.id, userId: customer2.id,
        guestName: "Layla Al Harthi", guestEmail: "customer2@diwan.om", guestPhone: "+968 9444 4444",
        checkIn: "2026-05-20", checkOut: "2026-05-23", guests: 2,
        totalPrice: 186.000, status: "confirmed", paymentStatus: "paid",
        notes: "",
      },
      {
        propertyId: prop8.id, userId: customer2.id,
        guestName: "Layla Al Harthi", guestEmail: "customer2@diwan.om", guestPhone: "+968 9444 4444",
        checkIn: "2026-07-10", checkOut: "2026-07-14", guests: 3,
        totalPrice: 192.000, status: "pending", paymentStatus: "pending",
        notes: "First time visiting Nizwa Fort area",
      },
    ]);
  }

  console.log("âœ… Bookings seeded (4 bookings)");
  console.log("\nðŸŽ‰ Seed complete! Login credentials:");
  console.log("   admin@diwan.om      â†’ Super Admin");
  console.log("   owner1@diwan.om     â†’ Property Owner (Mohammed)");
  console.log("   owner2@diwan.om     â†’ Property Owner (Fatima)");
  console.log("   customer1@diwan.om  â†’ Customer (Ahmed)");
  console.log("   customer2@diwan.om  â†’ Customer (Layla)");
  console.log("   Password for all:   admin123 / owner123 / customer123");
}

seed().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
