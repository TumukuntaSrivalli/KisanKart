"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedDatabase = seedDatabase;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const crypto_1 = __importDefault(require("crypto"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const db_1 = require("../src/config/db");
async function seedDatabase() {
    const existingUsers = await (0, db_1.query)('SELECT COUNT(*) AS cnt FROM Users');
    if (Number(existingUsers[0]?.cnt || 0) > 0) {
        console.log('Database already seeded.');
        return;
    }
    console.log('Seeding KisanKart (AgriConnect) MySQL database...');
    const passwordHash = await bcryptjs_1.default.hash('Password@123', 10);
    // 1. Categories
    const categoriesData = [
        { id: crypto_1.default.randomUUID(), name: 'Vegetables', slug: 'vegetables', description: 'Farm-fresh tomatoes, onions, potatoes, leafy greens, and seasonal vegetables.', iconName: 'Carrot', seasonMonths: [1, 2, 3, 6, 7, 8, 9, 10, 11, 12], imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&q=80' },
        { id: crypto_1.default.randomUUID(), name: 'Fruits', slug: 'fruits', description: 'Banganapalli mangoes, bananas, pomegranates, guavas, and citrus.', iconName: 'Apple', seasonMonths: [3, 4, 5, 6, 7, 8, 11, 12], imageUrl: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=600&q=80' },
        { id: crypto_1.default.randomUUID(), name: 'Grains', slug: 'grains', description: 'Sona Masoori rice, Telangana paddy, maize, jowar, and wheat.', iconName: 'Wheat', seasonMonths: [1, 2, 3, 4, 10, 11, 12], imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&q=80' },
        { id: crypto_1.default.randomUUID(), name: 'Pulses', slug: 'pulses', description: 'Tandur red gram (toor dal), green gram, black gram, and chickpeas.', iconName: 'Bean', seasonMonths: [1, 2, 3, 11, 12], imageUrl: 'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?w=600&q=80' },
        { id: crypto_1.default.randomUUID(), name: 'Spices', slug: 'spices', description: 'Nizamabad turmeric, Guntur & Warangal red chillies, coriander, and ginger.', iconName: 'Flame', seasonMonths: [1, 2, 3, 4, 12], imageUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600&q=80' },
        { id: crypto_1.default.randomUUID(), name: 'Other Agricultural Products', slug: 'other', description: 'Cold-pressed oils, organic jaggery, honey, and cottonseed.', iconName: 'Sprout', seasonMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], imageUrl: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=600&q=80' },
    ];
    const catBySlug = {};
    for (const c of categoriesData) {
        await (0, db_1.execute)(`INSERT INTO Categories (id, name, slug, description, iconName, imageUrl, seasonMonths) VALUES (?, ?, ?, ?, ?, ?, ?)`, [c.id, c.name, c.slug, c.description, c.iconName, c.imageUrl, JSON.stringify(c.seasonMonths)]);
        catBySlug[c.slug] = c.id;
    }
    // 2. Users & Profiles
    const adminUserId = crypto_1.default.randomUUID();
    await (0, db_1.execute)(`INSERT INTO Users (id, email, passwordHash, fullName, phone, role) VALUES (?, ?, ?, ?, ?, ?)`, [
        adminUserId, 'admin@kisankart.in', passwordHash, 'Ananya Sharma', '+91 98480 00001', 'ADMIN',
    ]);
    const farmer1UserId = crypto_1.default.randomUUID();
    const farmer1Id = crypto_1.default.randomUUID();
    await (0, db_1.execute)(`INSERT INTO Users (id, email, passwordHash, fullName, phone, role) VALUES (?, ?, ?, ?, ?, ?)`, [
        farmer1UserId, 'ramesh.farmer@kisankart.in', passwordHash, 'Ramesh Reddy', '+91 98481 11223', 'FARMER',
    ]);
    await (0, db_1.execute)(`INSERT INTO FarmerProfiles (id, userId, farmName, description, state, district, mandal, village, address, pincode, farmSizeAcres, primaryCrops, verificationStatus, verificationDocUrl, upiId, ratingAvg, ratingCount)
     VALUES (?, ?, ?, ?, 'Telangana', ?, ?, ?, ?, ?, ?, ?, 'VERIFIED', ?, ?, 4.8, 24)`, [
        farmer1Id, farmer1UserId, 'Sri Sai Ram Organic Farms',
        'Third-generation family farm in Chevella specializing in drip-irrigated tomatoes, leafy greens, and sweet corn.',
        'Rangareddy', 'Chevella', 'Aloor',
        'Survey No. 42, Aloor Village, Chevella Mandal, Rangareddy, Telangana 501503',
        '501503', 18.5, JSON.stringify(['Tomatoes', 'Onions', 'Capsicum', 'Sweet Corn']),
        'https://example.com/docs/passbook-ramesh.pdf', 'ramesh.farms@upi',
    ]);
    const farmer2UserId = crypto_1.default.randomUUID();
    const farmer2Id = crypto_1.default.randomUUID();
    await (0, db_1.execute)(`INSERT INTO Users (id, email, passwordHash, fullName, phone, role) VALUES (?, ?, ?, ?, ?, ?)`, [
        farmer2UserId, 'lakshmi.farmer@kisankart.in', passwordHash, 'Lakshmi Narayana Devi', '+91 98482 33445', 'FARMER',
    ]);
    await (0, db_1.execute)(`INSERT INTO FarmerProfiles (id, userId, farmName, description, state, district, mandal, village, address, pincode, farmSizeAcres, primaryCrops, verificationStatus, verificationDocUrl, upiId, ratingAvg, ratingCount)
     VALUES (?, ?, ?, ?, 'Telangana', ?, ?, ?, ?, ?, ?, ?, 'VERIFIED', ?, ?, 4.9, 31)`, [
        farmer2Id, farmer2UserId, 'Deccan Harvest Collective',
        'Women-led FPO in Zaheerabad producing certified red gram, turmeric, ginger, and seasonal mangoes.',
        'Sangareddy', 'Zaheerabad', 'Pastapur',
        'Plot 14, Pastapur Road, Zaheerabad, Sangareddy, Telangana 502220',
        '502220', 32.0, JSON.stringify(['Toor Dal', 'Turmeric', 'Ginger', 'Mangoes']),
        'https://example.com/docs/fpo-lakshmi.pdf', 'deccanharvest@upi',
    ]);
    const farmer3UserId = crypto_1.default.randomUUID();
    const farmer3Id = crypto_1.default.randomUUID();
    await (0, db_1.execute)(`INSERT INTO Users (id, email, passwordHash, fullName, phone, role) VALUES (?, ?, ?, ?, ?, ?)`, [
        farmer3UserId, 'srinivas.farmer@kisankart.in', passwordHash, 'Srinivas Rao', '+91 98483 55667', 'FARMER',
    ]);
    await (0, db_1.execute)(`INSERT INTO FarmerProfiles (id, userId, farmName, description, state, district, mandal, village, address, pincode, farmSizeAcres, primaryCrops, verificationStatus, upiId, ratingAvg, ratingCount)
     VALUES (?, ?, ?, ?, 'Telangana', ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, 4.5, 9)`, [
        farmer3Id, farmer3UserId, 'Krishna Basin Paddy & Grains',
        'High-grade Sona Masoori rice and Miryalaguda paddy growers supplying supermarkets and wholesalers.',
        'Nalgonda', 'Miryalaguda', 'Vemulapally',
        'Main Canal Road, Vemulapally, Nalgonda, Telangana 508207',
        '508207', 26.0, JSON.stringify(['Sona Masoori Rice', 'Maize', 'Red Chilli']), 'srinivas.rice@upi',
    ]);
    const buyer1UserId = crypto_1.default.randomUUID();
    const buyer1Id = crypto_1.default.randomUUID();
    await (0, db_1.execute)(`INSERT INTO Users (id, email, passwordHash, fullName, phone, role) VALUES (?, ?, ?, ?, ?, ?)`, [
        buyer1UserId, 'buyer@freshmart.in', passwordHash, 'Karthikeya Varma', '+91 90001 22334', 'BUYER',
    ]);
    await (0, db_1.execute)(`INSERT INTO BuyerProfiles (id, userId, businessName, businessType, gstNumber, description, state, district, city, address, pincode)
     VALUES (?, ?, ?, ?, ?, ?, 'Telangana', ?, ?, ?, ?)`, [
        buyer1Id, buyer1UserId, 'FreshMart Supermarkets Pvt Ltd', 'Supermarket', '36AABCF1234D1Z5',
        '12-store supermarket chain across Hyderabad & Secunderabad sourcing fresh produce daily.',
        'Hyderabad', 'Hyderabad', 'Plot 88, Jubilee Hills Road No. 36, Hyderabad, Telangana 500033', '500033',
    ]);
    const buyer2UserId = crypto_1.default.randomUUID();
    const buyer2Id = crypto_1.default.randomUUID();
    await (0, db_1.execute)(`INSERT INTO Users (id, email, passwordHash, fullName, phone, role) VALUES (?, ?, ?, ?, ?, ?)`, [
        buyer2UserId, 'buyer@spiceroute.in', passwordHash, 'Meera Deshmukh', '+91 90002 44556', 'BUYER',
    ]);
    await (0, db_1.execute)(`INSERT INTO BuyerProfiles (id, userId, businessName, businessType, gstNumber, description, state, district, city, address, pincode)
     VALUES (?, ?, ?, ?, ?, ?, 'Telangana', ?, ?, ?, ?)`, [
        buyer2Id, buyer2UserId, 'SpiceRoute Hospitality & Kitchens', 'Restaurant', '36AADCS9876E1Z2',
        'Central kitchen supplying 8 Telangana & Andhra specialty restaurants.',
        'Medchal–Malkajgiri', 'Kompally', 'Sy. No. 112, Kompally Industrial Park, Medchal–Malkajgiri, Telangana 500100', '500100',
    ]);
    const deliveryUserId = crypto_1.default.randomUUID();
    const deliveryProfileId = crypto_1.default.randomUUID();
    await (0, db_1.execute)(`INSERT INTO Users (id, email, passwordHash, fullName, phone, role) VALUES (?, ?, ?, ?, ?, ?)`, [
        deliveryUserId, 'delivery@kisankart.in', passwordHash, 'Vikram Goud', '+91 98490 77889', 'DELIVERY_MANAGER',
    ]);
    await (0, db_1.execute)(`INSERT INTO DeliveryProfiles (id, userId, vehicleType, vehicleNumber, serviceAreas, isAvailable, activeCount, completedCount)
     VALUES (?, ?, ?, ?, ?, TRUE, 1, 18)`, [
        deliveryProfileId, deliveryUserId, 'Refrigerated Mini Truck (Tata Ace)', 'TS 07 UB 4521',
        JSON.stringify(['Hyderabad', 'Rangareddy', 'Medchal–Malkajgiri', 'Sangareddy', 'Vikarabad']),
    ]);
    // 3. Products + Images + Batches
    const productsInput = [
        {
            id: crypto_1.default.randomUUID(), farmerId: farmer1Id, categoryId: catBySlug['vegetables'],
            name: 'Desi Hybrid Tomatoes (Grade A)',
            description: 'Firm, vine-ripened red tomatoes harvested at dawn in Chevella. Ideal for retail shelves and commercial kitchens.',
            pricePerUnit: 25, unit: 'KG', availableQty: 2500, minOrderQty: 50, qualityGrade: 'A_PLUS',
            harvestDate: new Date(Date.now() - 86400000), seasonMonths: [1, 2, 3, 7, 8, 9, 10, 11, 12],
            district: 'Rangareddy', location: 'Chevella, Rangareddy', isOrganic: false,
            imageUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=800&q=80',
            batchCode: 'KK-TOM-2026-01',
        },
        {
            id: crypto_1.default.randomUUID(), farmerId: farmer1Id, categoryId: catBySlug['vegetables'],
            name: 'Nashik-Variety Red Onions',
            description: 'Well-cured, dry-skin red onions with uniform bulb size and long shelf life.',
            pricePerUnit: 32, unit: 'KG', availableQty: 4000, minOrderQty: 100, qualityGrade: 'A',
            harvestDate: new Date(Date.now() - 4 * 86400000), seasonMonths: [1, 2, 3, 4, 11, 12],
            district: 'Rangareddy', location: 'Chevella, Rangareddy', isOrganic: false,
            imageUrl: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=800&q=80',
            batchCode: 'KK-ONI-2026-02',
        },
        {
            id: crypto_1.default.randomUUID(), farmerId: farmer1Id, categoryId: catBySlug['vegetables'],
            name: 'Green Capsicum (Bell Pepper)',
            description: 'Crisp, glossy polyhouse-grown green capsicum packed in ventilated crates.',
            pricePerUnit: 48, unit: 'KG', availableQty: 800, minOrderQty: 25, qualityGrade: 'A_PLUS',
            harvestDate: new Date(Date.now() - 86400000), seasonMonths: [1, 2, 3, 9, 10, 11, 12],
            district: 'Rangareddy', location: 'Chevella, Rangareddy', isOrganic: true,
            imageUrl: 'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=800&q=80',
            batchCode: 'KK-CAP-2026-03',
        },
        {
            id: crypto_1.default.randomUUID(), farmerId: farmer2Id, categoryId: catBySlug['pulses'],
            name: 'Tandur Red Gram (Toor Dal Unpolished)',
            description: 'GI-tagged Tandur region red gram, naturally milled without oil or artificial polish.',
            pricePerUnit: 138, unit: 'KG', availableQty: 3000, minOrderQty: 50, qualityGrade: 'ORGANIC',
            harvestDate: new Date(Date.now() - 12 * 86400000), seasonMonths: [1, 2, 3, 12],
            district: 'Sangareddy', location: 'Zaheerabad, Sangareddy', isOrganic: true,
            imageUrl: 'https://images.unsplash.com/photo-1585996949236-74931426546c?w=800&q=80',
            batchCode: 'KK-DAL-2026-04',
        },
        {
            id: crypto_1.default.randomUUID(), farmerId: farmer2Id, categoryId: catBySlug['spices'],
            name: 'Telangana Salem Turmeric Fingers',
            description: 'High-curcumin sun-dried turmeric fingers from Sangareddy organic collective.',
            pricePerUnit: 165, unit: 'KG', availableQty: 1500, minOrderQty: 25, qualityGrade: 'ORGANIC',
            harvestDate: new Date(Date.now() - 15 * 86400000), seasonMonths: [1, 2, 3, 4],
            district: 'Sangareddy', location: 'Zaheerabad, Sangareddy', isOrganic: true,
            imageUrl: 'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=800&q=80',
            batchCode: 'KK-TUR-2026-05',
        },
        {
            id: crypto_1.default.randomUUID(), farmerId: farmer2Id, categoryId: catBySlug['fruits'],
            name: 'Banganapalli Mangoes (Export Grade)',
            description: 'Carbide-free, naturally ripened sweet Banganapalli mangoes in 10kg CFB boxes.',
            pricePerUnit: 85, unit: 'KG', availableQty: 2000, minOrderQty: 50, qualityGrade: 'A_PLUS',
            harvestDate: new Date(Date.now() - 2 * 86400000), seasonMonths: [4, 5, 6],
            district: 'Sangareddy', location: 'Zaheerabad, Sangareddy', isOrganic: false,
            imageUrl: 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=800&q=80',
            batchCode: 'KK-MNG-2026-06',
        },
        {
            id: crypto_1.default.randomUUID(), farmerId: farmer3Id, categoryId: catBySlug['grains'],
            name: 'Aged Sona Masoori Steam Rice',
            description: '12-month aged Miryalaguda Sona Masoori rice, low starch, aromatic and fluffy.',
            pricePerUnit: 54, unit: 'KG', availableQty: 10000, minOrderQty: 200, qualityGrade: 'A_PLUS',
            harvestDate: new Date(Date.now() - 30 * 86400000), seasonMonths: [1, 2, 3, 4, 10, 11, 12],
            district: 'Nalgonda', location: 'Miryalaguda, Nalgonda', isOrganic: false,
            imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800&q=80',
            batchCode: 'KK-RCE-2026-07',
        },
        {
            id: crypto_1.default.randomUUID(), farmerId: farmer3Id, categoryId: catBySlug['spices'],
            name: 'Teja Red Chilli (Whole Stemless)',
            description: 'Fiery red Teja chillies with high capsaicin and vibrant natural colour.',
            pricePerUnit: 210, unit: 'KG', availableQty: 1200, minOrderQty: 20, qualityGrade: 'A',
            harvestDate: new Date(Date.now() - 10 * 86400000), seasonMonths: [1, 2, 3, 4, 12],
            district: 'Nalgonda', location: 'Miryalaguda, Nalgonda', isOrganic: false,
            imageUrl: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=800&q=80',
            batchCode: 'KK-CHL-2026-08',
        },
    ];
    for (const p of productsInput) {
        await (0, db_1.execute)(`INSERT INTO Products (id, farmerId, categoryId, name, description, pricePerUnit, unit, availableQty, minOrderQty, qualityGrade, harvestDate, seasonMonths, district, location, isOrganic)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [p.id, p.farmerId, p.categoryId, p.name, p.description, p.pricePerUnit, p.unit, p.availableQty, p.minOrderQty, p.qualityGrade, p.harvestDate, JSON.stringify(p.seasonMonths), p.district, p.location, p.isOrganic]);
        await (0, db_1.execute)(`INSERT INTO ProductImages (id, productId, url, isPrimary) VALUES (?, ?, ?, TRUE)`, [crypto_1.default.randomUUID(), p.id, p.imageUrl]);
        await (0, db_1.execute)(`INSERT INTO ProductBatches (id, productId, farmerId, batchCode, harvestDate, quantity, unit, qualityGrade, storageNotes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Stored in ventilated shade-house prior to dispatch')`, [crypto_1.default.randomUUID(), p.id, p.farmerId, p.batchCode, p.harvestDate, p.availableQty, p.unit, p.qualityGrade]);
    }
    // 4. Buyer Requirement
    await (0, db_1.execute)(`INSERT INTO BuyerRequirements (id, buyerId, categoryId, title, productName, quantityNeeded, unit, preferredMaxPrice, requiredByDate, deliveryDistrict, deliveryAddress, notes, status)
     VALUES (?, ?, ?, ?, ?, 500, 'KG', 24, ?, 'Hyderabad', 'FreshMart Central Hub, Jubilee Hills, Hyderabad', 'Need Grade A firm tomatoes packed in 25kg plastic crates.', 'OPEN')`, [crypto_1.default.randomUUID(), buyer1Id, catBySlug['vegetables'], 'Weekly Supermarket Tomato Supply (500 kg)', 'Desi Hybrid Tomatoes', new Date(Date.now() + 3 * 86400000)]);
    // 5. Offer + NegotiationHistory
    const offer1Id = crypto_1.default.randomUUID();
    await (0, db_1.execute)(`INSERT INTO Offers (id, productId, buyerId, farmerId, initiatedBy, proposedPrice, currentPrice, quantity, unit, status, message)
     VALUES (?, ?, ?, ?, 'BUYER', 20, 23, 500, 'KG', 'COUNTERED', 'Looking for 500kg weekly order at ₹20/kg.')`, [offer1Id, productsInput[0].id, buyer1Id, farmer1Id]);
    await (0, db_1.execute)(`INSERT INTO NegotiationHistory (id, offerId, actorUserId, actorRole, action, price, quantity, note) VALUES (?, ?, ?, 'BUYER', 'INITIAL_OFFER', 20, 500, 'Initial bulk offer for 500 kg')`, [crypto_1.default.randomUUID(), offer1Id, buyer1UserId]);
    await (0, db_1.execute)(`INSERT INTO NegotiationHistory (id, offerId, actorUserId, actorRole, action, price, quantity, note) VALUES (?, ?, ?, 'FARMER', 'COUNTER_OFFER', 23, 500, 'Can do ₹23/kg for 500 kg Grade A+ with morning harvest.')`, [crypto_1.default.randomUUID(), offer1Id, farmer1UserId]);
    // 6. Sample Orders
    const order1Id = crypto_1.default.randomUUID();
    const order1Timeline = [
        { status: 'ORDER_PLACED', timestamp: new Date(Date.now() - 5 * 86400000).toISOString(), note: 'Order placed by FreshMart' },
        { status: 'FARMER_ACCEPTED', timestamp: new Date(Date.now() - 4.8 * 86400000).toISOString(), note: 'Accepted by Ramesh Reddy' },
        { status: 'PREPARING_PRODUCTS', timestamp: new Date(Date.now() - 4.5 * 86400000).toISOString(), note: 'Harvesting & crate packing' },
        { status: 'READY_FOR_PICKUP', timestamp: new Date(Date.now() - 4.2 * 86400000).toISOString(), note: 'Ready at Chevella farm gate' },
        { status: 'PICKED_UP', timestamp: new Date(Date.now() - 4.0 * 86400000).toISOString(), note: 'Picked up by Vikram Goud' },
        { status: 'OUT_FOR_DELIVERY', timestamp: new Date(Date.now() - 3.9 * 86400000).toISOString(), note: 'En route to Jubilee Hills' },
        { status: 'DELIVERED', timestamp: new Date(Date.now() - 3.7 * 86400000).toISOString(), note: 'Delivered & signed' },
        { status: 'PAYMENT_COMPLETED', timestamp: new Date(Date.now() - 3.6 * 86400000).toISOString(), note: 'UPI settlement complete' },
    ];
    await (0, db_1.execute)(`INSERT INTO Orders (id, orderNumber, buyerId, farmerId, status, subtotal, deliveryFee, platformFee, totalAmount, deliveryAddress, deliveryDistrict, statusTimeline)
     VALUES (?, 'KK-ORD-2026-1001', ?, ?, 'PAYMENT_COMPLETED', 12500, 450, 250, 13200, 'Plot 88, Jubilee Hills Road No. 36, Hyderabad', 'Hyderabad', ?)`, [order1Id, buyer1Id, farmer1Id, JSON.stringify(order1Timeline)]);
    await (0, db_1.execute)(`INSERT INTO OrderItems (id, orderId, productId, productName, quantity, unit, unitPrice, totalPrice, batchCode)
     VALUES (?, ?, ?, ?, 500, 'KG', 25, 12500, 'KK-TOM-2026-01')`, [crypto_1.default.randomUUID(), order1Id, productsInput[0].id, productsInput[0].name]);
    await (0, db_1.execute)(`INSERT INTO Payments (id, orderId, amount, method, status, transactionId, paidAt)
     VALUES (?, ?, 13200, 'UPI', 'COMPLETED', 'TXN-KK-99887766', ?)`, [crypto_1.default.randomUUID(), order1Id, new Date(Date.now() - 3.6 * 86400000)]);
    await (0, db_1.execute)(`INSERT INTO Deliveries (id, orderId, deliveryProfileId, partnerName, partnerPhone, pickupAddress, deliveryAddress, estimatedDate, deliveredAt, status, trackingNotes)
     VALUES (?, ?, ?, 'Vikram Goud', '+91 98490 77889', 'Survey No. 42, Aloor Village, Chevella, Rangareddy', 'Plot 88, Jubilee Hills Road No. 36, Hyderabad', ?, ?, 'DELIVERED', '[]')`, [crypto_1.default.randomUUID(), order1Id, deliveryProfileId, new Date(Date.now() - 3.7 * 86400000), new Date(Date.now() - 3.7 * 86400000)]);
    await (0, db_1.execute)(`INSERT INTO Invoices (id, orderId, invoiceNumber, subtotal, taxAmount, deliveryFee, totalAmount, buyerName, buyerAddress, farmerName, farmerAddress, lineItems)
     VALUES (?, ?, 'INV-KK-2026-1001', 12500, 0, 450, 13200, 'FreshMart Supermarkets Pvt Ltd', 'Plot 88, Jubilee Hills Road No. 36, Hyderabad', 'Sri Sai Ram Organic Farms', 'Survey No. 42, Aloor Village, Chevella, Rangareddy', ?)`, [crypto_1.default.randomUUID(), order1Id, JSON.stringify([{ name: productsInput[0].name, quantity: 500, unit: 'KG', unitPrice: 25, totalPrice: 12500 }])]);
    const order2Id = crypto_1.default.randomUUID();
    const order2Timeline = [
        { status: 'ORDER_PLACED', timestamp: new Date(Date.now() - 2 * 86400000).toISOString(), note: 'Order placed by SpiceRoute' },
        { status: 'FARMER_ACCEPTED', timestamp: new Date(Date.now() - 1.8 * 86400000).toISOString(), note: 'Accepted by Deccan Harvest' },
        { status: 'PREPARING_PRODUCTS', timestamp: new Date(Date.now() - 1.5 * 86400000).toISOString(), note: 'Packed in 25kg jute sacks' },
        { status: 'READY_FOR_PICKUP', timestamp: new Date(Date.now() - 1.2 * 86400000).toISOString(), note: 'Ready at Zaheerabad hub' },
        { status: 'PICKED_UP', timestamp: new Date(Date.now() - 0.6 * 86400000).toISOString(), note: 'Picked up by Vikram Goud' },
        { status: 'OUT_FOR_DELIVERY', timestamp: new Date(Date.now() - 0.2 * 86400000).toISOString(), note: 'Arriving at Kompally' },
    ];
    await (0, db_1.execute)(`INSERT INTO Orders (id, orderNumber, buyerId, farmerId, status, subtotal, deliveryFee, platformFee, totalAmount, deliveryAddress, deliveryDistrict, statusTimeline)
     VALUES (?, 'KK-ORD-2026-1002', ?, ?, 'OUT_FOR_DELIVERY', 16500, 500, 300, 17300, 'Sy. No. 112, Kompally Industrial Park, Medchal–Malkajgiri', 'Medchal–Malkajgiri', ?)`, [order2Id, buyer2Id, farmer2Id, JSON.stringify(order2Timeline)]);
    await (0, db_1.execute)(`INSERT INTO OrderItems (id, orderId, productId, productName, quantity, unit, unitPrice, totalPrice, batchCode)
     VALUES (?, ?, ?, ?, 100, 'KG', 165, 16500, 'KK-TUR-2026-05')`, [crypto_1.default.randomUUID(), order2Id, productsInput[4].id, productsInput[4].name]);
    await (0, db_1.execute)(`INSERT INTO Payments (id, orderId, amount, method, status, transactionId)
     VALUES (?, ?, 17300, 'BANK_TRANSFER', 'PENDING', 'TXN-KK-99887799')`, [crypto_1.default.randomUUID(), order2Id]);
    await (0, db_1.execute)(`INSERT INTO Deliveries (id, orderId, deliveryProfileId, partnerName, partnerPhone, pickupAddress, deliveryAddress, estimatedDate, status, trackingNotes)
     VALUES (?, ?, ?, 'Vikram Goud', '+91 98490 77889', 'Plot 14, Pastapur Road, Zaheerabad, Sangareddy', 'Sy. No. 112, Kompally Industrial Park, Medchal–Malkajgiri', ?, 'OUT_FOR_DELIVERY', '[]')`, [crypto_1.default.randomUUID(), order2Id, deliveryProfileId, new Date(Date.now() + 86400000)]);
    await (0, db_1.execute)(`INSERT INTO Invoices (id, orderId, invoiceNumber, subtotal, taxAmount, deliveryFee, totalAmount, buyerName, buyerAddress, farmerName, farmerAddress, lineItems)
     VALUES (?, ?, 'INV-KK-2026-1002', 16500, 0, 500, 17300, 'SpiceRoute Hospitality & Kitchens', 'Sy. No. 112, Kompally Industrial Park, Medchal–Malkajgiri', 'Deccan Harvest Collective', 'Plot 14, Pastapur Road, Zaheerabad, Sangareddy', ?)`, [crypto_1.default.randomUUID(), order2Id, JSON.stringify([{ name: productsInput[4].name, quantity: 100, unit: 'KG', unitPrice: 165, totalPrice: 16500 }])]);
    // 7. Review, Group Buy, Notifications
    await (0, db_1.execute)(`INSERT INTO Reviews (id, orderId, productId, farmerId, reviewerId, rating, comment)
     VALUES (?, ?, ?, ?, ?, 5, 'Zero bruising, uniform size, delivered right on schedule at 6 AM.')`, [crypto_1.default.randomUUID(), order1Id, productsInput[0].id, farmer1Id, buyer1UserId]);
    const poolId = crypto_1.default.randomUUID();
    await (0, db_1.execute)(`INSERT INTO GroupBuyPools (id, productId, title, targetQty, currentQty, unitPrice, closesAt, status)
     VALUES (?, ?, 'Hyderabad Retailers Sona Masoori Bulk Pool (1000 kg)', 1000, 450, 50, ?, 'OPEN')`, [poolId, productsInput[6].id, new Date(Date.now() + 7 * 86400000)]);
    await (0, db_1.execute)(`INSERT INTO GroupBuyParticipants (id, poolId, userId, quantity) VALUES (?, ?, ?, 450)`, [crypto_1.default.randomUUID(), poolId, buyer1UserId]);
    await (0, db_1.execute)(`INSERT INTO Notifications (id, userId, title, message, type, link) VALUES
     (?, ?, 'New Counter-Offer Pending', 'FreshMart Supermarkets has an active negotiation on Desi Hybrid Tomatoes.', 'OFFER', '/farmer/negotiations'),
     (?, ?, 'Farmer Countered Your Offer', 'Ramesh Reddy countered at ₹23/kg for 500 kg Desi Hybrid Tomatoes.', 'OFFER', '/buyer/offers')`, [crypto_1.default.randomUUID(), farmer1UserId, crypto_1.default.randomUUID(), buyer1UserId]);
    console.log('MySQL seed completed successfully!');
}
if (require.main === module) {
    (0, db_1.initDatabase)()
        .then(() => seedDatabase())
        .then(() => db_1.pool.end())
        .catch((err) => {
        console.error('Seed error:', err);
        process.exit(1);
    });
}
