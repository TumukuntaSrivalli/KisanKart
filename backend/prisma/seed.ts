import { PrismaClient, UserRole, VerificationStatus, QualityGrade, PriceUnit, OrderStatus, PaymentStatus, PaymentMethod, DeliveryStatus, OfferStatus, RequirementStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding KisanKart (AgriConnect) database...');

  const passwordHash = await bcrypt.hash('Password@123', 10);

  // 1. Categories
  const categoriesData = [
    {
      name: 'Vegetables',
      slug: 'vegetables',
      description: 'Farm-fresh tomatoes, onions, potatoes, leafy greens, and seasonal vegetables.',
      iconName: 'Carrot',
      seasonMonths: [1, 2, 3, 6, 7, 8, 9, 10, 11, 12],
      imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&q=80',
    },
    {
      name: 'Fruits',
      slug: 'fruits',
      description: 'Banganapalli mangoes, bananas, pomegranates, guavas, and citrus.',
      iconName: 'Apple',
      seasonMonths: [3, 4, 5, 6, 7, 8, 11, 12],
      imageUrl: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=600&q=80',
    },
    {
      name: 'Grains',
      slug: 'grains',
      description: 'Sona Masoori rice, Telangana paddy, maize, jowar, and wheat.',
      iconName: 'Wheat',
      seasonMonths: [1, 2, 3, 4, 10, 11, 12],
      imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&q=80',
    },
    {
      name: 'Pulses',
      slug: 'pulses',
      description: 'Tandur red gram (toor dal), green gram, black gram, and chickpeas.',
      iconName: 'Bean',
      seasonMonths: [1, 2, 3, 11, 12],
      imageUrl: 'https://images.unsplash.com/photo-1515543904379-3d757afe72e4?w=600&q=80',
    },
    {
      name: 'Spices',
      slug: 'spices',
      description: 'Nizamabad turmeric, Guntur & Warangal red chillies, coriander, and ginger.',
      iconName: 'Flame',
      seasonMonths: [1, 2, 3, 4, 12],
      imageUrl: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600&q=80',
    },
    {
      name: 'Other Agricultural Products',
      slug: 'other',
      description: 'Cold-pressed oils, organic jaggery, honey, and cottonseed.',
      iconName: 'Sprout',
      seasonMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      imageUrl: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=600&q=80',
    },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoriesData) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
    categories[cat.slug] = created.id;
  }

  // 2. Users
  const admin = await prisma.user.upsert({
    where: { email: 'admin@kisankart.in' },
    update: {},
    create: {
      email: 'admin@kisankart.in',
      passwordHash,
      fullName: 'Ananya Sharma',
      phone: '+91 98480 00001',
      role: UserRole.ADMIN,
    },
  });

  const farmer1User = await prisma.user.upsert({
    where: { email: 'ramesh.farmer@kisankart.in' },
    update: {},
    create: {
      email: 'ramesh.farmer@kisankart.in',
      passwordHash,
      fullName: 'Ramesh Reddy',
      phone: '+91 98481 11223',
      role: UserRole.FARMER,
      farmerProfile: {
        create: {
          farmName: 'Sri Sai Ram Organic Farms',
          description: 'Third-generation family farm in Chevella specializing in drip-irrigated tomatoes, leafy greens, and sweet corn.',
          state: 'Telangana',
          district: 'Rangareddy',
          mandal: 'Chevella',
          village: 'Aloor',
          address: 'Survey No. 42, Aloor Village, Chevella Mandal, Rangareddy, Telangana 501503',
          pincode: '501503',
          farmSizeAcres: 18.5,
          primaryCrops: ['Tomatoes', 'Onions', 'Capsicum', 'Sweet Corn'],
          verificationStatus: VerificationStatus.VERIFIED,
          verificationDocUrl: 'https://example.com/docs/passbook-ramesh.pdf',
          upiId: 'ramesh.farms@upi',
          ratingAvg: 4.8,
          ratingCount: 24,
        },
      },
    },
    include: { farmerProfile: true },
  });

  const farmer2User = await prisma.user.upsert({
    where: { email: 'lakshmi.farmer@kisankart.in' },
    update: {},
    create: {
      email: 'lakshmi.farmer@kisankart.in',
      passwordHash,
      fullName: 'Lakshmi Narayana Devi',
      phone: '+91 98482 33445',
      role: UserRole.FARMER,
      farmerProfile: {
        create: {
          farmName: 'Deccan Harvest Collective',
          description: 'Women-led FPO in Zaheerabad producing certified red gram, turmeric, ginger, and seasonal mangoes.',
          state: 'Telangana',
          district: 'Sangareddy',
          mandal: 'Zaheerabad',
          village: 'Pastapur',
          address: 'Plot 14, Pastapur Road, Zaheerabad, Sangareddy, Telangana 502220',
          pincode: '502220',
          farmSizeAcres: 32.0,
          primaryCrops: ['Toor Dal', 'Turmeric', 'Ginger', 'Mangoes'],
          verificationStatus: VerificationStatus.VERIFIED,
          verificationDocUrl: 'https://example.com/docs/fpo-lakshmi.pdf',
          upiId: 'deccanharvest@upi',
          ratingAvg: 4.9,
          ratingCount: 31,
        },
      },
    },
    include: { farmerProfile: true },
  });

  const farmer3User = await prisma.user.upsert({
    where: { email: 'srinivas.farmer@kisankart.in' },
    update: {},
    create: {
      email: 'srinivas.farmer@kisankart.in',
      passwordHash,
      fullName: 'Srinivas Rao',
      phone: '+91 98483 55667',
      role: UserRole.FARMER,
      farmerProfile: {
        create: {
          farmName: 'Krishna Basin Paddy & Grains',
          description: 'High-grade Sona Masoori rice and Miryalaguda paddy growers supplying supermarkets and wholesalers.',
          state: 'Telangana',
          district: 'Nalgonda',
          mandal: 'Miryalaguda',
          village: 'Vemulapally',
          address: 'Main Canal Road, Vemulapally, Nalgonda, Telangana 508207',
          pincode: '508207',
          farmSizeAcres: 26.0,
          primaryCrops: ['Sona Masoori Rice', 'Maize', 'Red Chilli'],
          verificationStatus: VerificationStatus.PENDING,
          upiId: 'srinivas.rice@upi',
          ratingAvg: 4.5,
          ratingCount: 9,
        },
      },
    },
    include: { farmerProfile: true },
  });

  const buyer1User = await prisma.user.upsert({
    where: { email: 'buyer@freshmart.in' },
    update: {},
    create: {
      email: 'buyer@freshmart.in',
      passwordHash,
      fullName: 'Karthikeya Varma',
      phone: '+91 90001 22334',
      role: UserRole.BUYER,
      buyerProfile: {
        create: {
          businessName: 'FreshMart Supermarkets Pvt Ltd',
          businessType: 'Supermarket',
          gstNumber: '36AABCF1234D1Z5',
          description: '12-store supermarket chain across Hyderabad & Secunderabad sourcing fresh produce daily.',
          state: 'Telangana',
          district: 'Hyderabad',
          city: 'Hyderabad',
          address: 'Plot 88, Jubilee Hills Road No. 36, Hyderabad, Telangana 500033',
          pincode: '500033',
          verificationStatus: VerificationStatus.VERIFIED,
        },
      },
    },
    include: { buyerProfile: true },
  });

  const buyer2User = await prisma.user.upsert({
    where: { email: 'buyer@spiceroute.in' },
    update: {},
    create: {
      email: 'buyer@spiceroute.in',
      passwordHash,
      fullName: 'Meera Deshmukh',
      phone: '+91 90002 44556',
      role: UserRole.BUYER,
      buyerProfile: {
        create: {
          businessName: 'SpiceRoute Hospitality & Kitchens',
          businessType: 'Restaurant',
          gstNumber: '36AADCS9876E1Z2',
          description: 'Central kitchen supplying 8 Telangana & Andhra specialty restaurants.',
          state: 'Telangana',
          district: 'Medchal–Malkajgiri',
          city: 'Kompally',
          address: 'Sy. No. 112, Kompally Industrial Park, Medchal–Malkajgiri, Telangana 500100',
          pincode: '500100',
          verificationStatus: VerificationStatus.VERIFIED,
        },
      },
    },
    include: { buyerProfile: true },
  });

  const deliveryUser = await prisma.user.upsert({
    where: { email: 'delivery@kisankart.in' },
    update: {},
    create: {
      email: 'delivery@kisankart.in',
      passwordHash,
      fullName: 'Vikram Goud',
      phone: '+91 98490 77889',
      role: UserRole.DELIVERY_MANAGER,
      deliveryProfile: {
        create: {
          vehicleType: 'Refrigerated Mini Truck (Tata Ace)',
          vehicleNumber: 'TS 07 UB 4521',
          serviceAreas: ['Hyderabad', 'Rangareddy', 'Medchal–Malkajgiri', 'Sangareddy', 'Vikarabad'],
          isAvailable: true,
          activeCount: 1,
          completedCount: 18,
        },
      },
    },
    include: { deliveryProfile: true },
  });

  const farmer1 = farmer1User.farmerProfile!;
  const farmer2 = farmer2User.farmerProfile!;
  const farmer3 = farmer3User.farmerProfile!;
  const buyer1 = buyer1User.buyerProfile!;
  const buyer2 = buyer2User.buyerProfile!;
  const deliveryProfile = deliveryUser.deliveryProfile!;

  // 3. Products (only seed if empty)
  const existingProducts = await prisma.product.count();
  if (existingProducts === 0) {
    const productsInput = [
      {
        farmerId: farmer1.id,
        categoryId: categories['vegetables'],
        name: 'Desi Hybrid Tomatoes (Grade A)',
        description: 'Firm, vine-ripened red tomatoes harvested at dawn in Chevella. Ideal for retail shelves and commercial kitchens.',
        pricePerUnit: 25,
        unit: PriceUnit.KG,
        availableQty: 2500,
        minOrderQty: 50,
        qualityGrade: QualityGrade.A_PLUS,
        harvestDate: new Date(Date.now() - 1 * 86400000),
        availabilityDate: new Date(),
        seasonMonths: [1, 2, 3, 7, 8, 9, 10, 11, 12],
        district: 'Rangareddy',
        location: 'Chevella, Rangareddy',
        isOrganic: false,
        imageUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=800&q=80',
        batchCode: 'KK-TOM-2026-01',
      },
      {
        farmerId: farmer1.id,
        categoryId: categories['vegetables'],
        name: 'Nashik-Variety Red Onions',
        description: 'Well-cured, dry-skin red onions with uniform bulb size and long shelf life.',
        pricePerUnit: 32,
        unit: PriceUnit.KG,
        availableQty: 4000,
        minOrderQty: 100,
        qualityGrade: QualityGrade.A,
        harvestDate: new Date(Date.now() - 4 * 86400000),
        availabilityDate: new Date(),
        seasonMonths: [1, 2, 3, 4, 11, 12],
        district: 'Rangareddy',
        location: 'Chevella, Rangareddy',
        isOrganic: false,
        imageUrl: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=800&q=80',
        batchCode: 'KK-ONI-2026-02',
      },
      {
        farmerId: farmer1.id,
        categoryId: categories['vegetables'],
        name: 'Green Capsicum (Bell Pepper)',
        description: 'Crisp, glossy polyhouse-grown green capsicum packed in ventilated crates.',
        pricePerUnit: 48,
        unit: PriceUnit.KG,
        availableQty: 800,
        minOrderQty: 25,
        qualityGrade: QualityGrade.A_PLUS,
        harvestDate: new Date(Date.now() - 1 * 86400000),
        availabilityDate: new Date(),
        seasonMonths: [1, 2, 3, 9, 10, 11, 12],
        district: 'Rangareddy',
        location: 'Chevella, Rangareddy',
        isOrganic: true,
        imageUrl: 'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=800&q=80',
        batchCode: 'KK-CAP-2026-03',
      },
      {
        farmerId: farmer2.id,
        categoryId: categories['pulses'],
        name: 'Tandur Red Gram (Toor Dal Unpolished)',
        description: 'GI-tagged Tandur region red gram, naturally milled without oil or artificial polish.',
        pricePerUnit: 138,
        unit: PriceUnit.KG,
        availableQty: 3000,
        minOrderQty: 50,
        qualityGrade: QualityGrade.ORGANIC,
        harvestDate: new Date(Date.now() - 12 * 86400000),
        availabilityDate: new Date(),
        seasonMonths: [1, 2, 3, 12],
        district: 'Sangareddy',
        location: 'Zaheerabad, Sangareddy',
        isOrganic: true,
        imageUrl: 'https://images.unsplash.com/photo-1585996949236-74931426546c?w=800&q=80',
        batchCode: 'KK-DAL-2026-04',
      },
      {
        farmerId: farmer2.id,
        categoryId: categories['spices'],
        name: 'Telangana Salem Turmeric Fingers',
        description: 'High-curcumin sun-dried turmeric fingers from Sangareddy organic collective.',
        pricePerUnit: 165,
        unit: PriceUnit.KG,
        availableQty: 1500,
        minOrderQty: 25,
        qualityGrade: QualityGrade.ORGANIC,
        harvestDate: new Date(Date.now() - 15 * 86400000),
        availabilityDate: new Date(),
        seasonMonths: [1, 2, 3, 4],
        district: 'Sangareddy',
        location: 'Zaheerabad, Sangareddy',
        isOrganic: true,
        imageUrl: 'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=800&q=80',
        batchCode: 'KK-TUR-2026-05',
      },
      {
        farmerId: farmer2.id,
        categoryId: categories['fruits'],
        name: 'Banganapalli Mangoes (Export Grade)',
        description: 'Carbide-free, naturally ripened sweet Banganapalli mangoes in 10kg CFB boxes.',
        pricePerUnit: 85,
        unit: PriceUnit.KG,
        availableQty: 2000,
        minOrderQty: 50,
        qualityGrade: QualityGrade.A_PLUS,
        harvestDate: new Date(Date.now() - 2 * 86400000),
        availabilityDate: new Date(),
        seasonMonths: [4, 5, 6],
        district: 'Sangareddy',
        location: 'Zaheerabad, Sangareddy',
        isOrganic: false,
        imageUrl: 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=800&q=80',
        batchCode: 'KK-MNG-2026-06',
      },
      {
        farmerId: farmer3.id,
        categoryId: categories['grains'],
        name: 'Aged Sona Masoori Steam Rice',
        description: '12-month aged Miryalaguda Sona Masoori rice, low starch, aromatic and fluffy.',
        pricePerUnit: 54,
        unit: PriceUnit.KG,
        availableQty: 10000,
        minOrderQty: 200,
        qualityGrade: QualityGrade.A_PLUS,
        harvestDate: new Date(Date.now() - 30 * 86400000),
        availabilityDate: new Date(),
        seasonMonths: [1, 2, 3, 4, 10, 11, 12],
        district: 'Nalgonda',
        location: 'Miryalaguda, Nalgonda',
        isOrganic: false,
        imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800&q=80',
        batchCode: 'KK-RCE-2026-07',
      },
      {
        farmerId: farmer3.id,
        categoryId: categories['spices'],
        name: 'Teja Red Chilli (Whole Stemless)',
        description: 'Fiery red Teja chillies with high capsaicin and vibrant natural colour.',
        pricePerUnit: 210,
        unit: PriceUnit.KG,
        availableQty: 1200,
        minOrderQty: 20,
        qualityGrade: QualityGrade.A,
        harvestDate: new Date(Date.now() - 10 * 86400000),
        availabilityDate: new Date(),
        seasonMonths: [1, 2, 3, 4, 12],
        district: 'Nalgonda',
        location: 'Miryalaguda, Nalgonda',
        isOrganic: false,
        imageUrl: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=800&q=80',
        batchCode: 'KK-CHL-2026-08',
      },
    ];

    const createdProducts = [];
    for (const p of productsInput) {
      const { imageUrl, batchCode, ...prodData } = p;
      const product = await prisma.product.create({
        data: {
          ...prodData,
          images: { create: [{ url: imageUrl, isPrimary: true }] },
          batches: {
            create: [
              {
                farmerId: p.farmerId,
                batchCode,
                harvestDate: p.harvestDate,
                quantity: p.availableQty,
                unit: p.unit,
                qualityGrade: p.qualityGrade,
                storageNotes: 'Stored in ventilated shade-house prior to dispatch',
              },
            ],
          },
        },
      });
      createdProducts.push(product);
    }

    // 4. Buyer Requirement
    const req1 = await prisma.buyerRequirement.create({
      data: {
        buyerId: buyer1.id,
        categoryId: categories['vegetables'],
        title: 'Weekly Supermarket Tomato Supply (500 kg)',
        productName: 'Desi Hybrid Tomatoes',
        quantityNeeded: 500,
        unit: PriceUnit.KG,
        preferredMaxPrice: 24,
        requiredByDate: new Date(Date.now() + 3 * 86400000),
        deliveryDistrict: 'Hyderabad',
        deliveryAddress: 'FreshMart Central Hub, Jubilee Hills, Hyderabad',
        notes: 'Need Grade A firm tomatoes packed in 25kg plastic crates.',
        status: RequirementStatus.OPEN,
      },
    });

    // 5. Negotiation Offer
    const offer1 = await prisma.offer.create({
      data: {
        productId: createdProducts[0].id,
        buyerId: buyer1.id,
        farmerId: farmer1.id,
        initiatedBy: UserRole.BUYER,
        proposedPrice: 20,
        currentPrice: 23,
        quantity: 500,
        unit: PriceUnit.KG,
        status: OfferStatus.COUNTERED,
        message: 'Looking for 500kg weekly order at ₹20/kg.',
        history: {
          create: [
            {
              actorUserId: buyer1User.id,
              actorRole: UserRole.BUYER,
              action: 'INITIAL_OFFER',
              price: 20,
              quantity: 500,
              note: 'Initial bulk offer for 500 kg',
            },
            {
              actorUserId: farmer1User.id,
              actorRole: UserRole.FARMER,
              action: 'COUNTER_OFFER',
              price: 23,
              quantity: 500,
              note: 'Can do ₹23/kg for 500 kg Grade A+ with morning harvest.',
            },
          ],
        },
      },
    });

    // 6. Sample Orders (one completed, one out for delivery)
    const order1 = await prisma.order.create({
      data: {
        orderNumber: 'KK-ORD-2026-1001',
        buyerId: buyer1.id,
        farmerId: farmer1.id,
        status: OrderStatus.PAYMENT_COMPLETED,
        subtotal: 12500,
        deliveryFee: 450,
        platformFee: 250,
        totalAmount: 13200,
        deliveryAddress: 'Plot 88, Jubilee Hills Road No. 36, Hyderabad',
        deliveryDistrict: 'Hyderabad',
        statusTimeline: [
          { status: 'ORDER_PLACED', timestamp: new Date(Date.now() - 5 * 86400000).toISOString(), note: 'Order placed by FreshMart' },
          { status: 'FARMER_ACCEPTED', timestamp: new Date(Date.now() - 4.8 * 86400000).toISOString(), note: 'Accepted by Ramesh Reddy' },
          { status: 'PREPARING_PRODUCTS', timestamp: new Date(Date.now() - 4.5 * 86400000).toISOString(), note: 'Harvesting & crate packing' },
          { status: 'READY_FOR_PICKUP', timestamp: new Date(Date.now() - 4.2 * 86400000).toISOString(), note: 'Ready at Chevella farm gate' },
          { status: 'PICKED_UP', timestamp: new Date(Date.now() - 4.0 * 86400000).toISOString(), note: 'Picked up by Vikram Goud' },
          { status: 'OUT_FOR_DELIVERY', timestamp: new Date(Date.now() - 3.9 * 86400000).toISOString(), note: 'En route to Jubilee Hills' },
          { status: 'DELIVERED', timestamp: new Date(Date.now() - 3.7 * 86400000).toISOString(), note: 'Delivered & signed' },
          { status: 'PAYMENT_COMPLETED', timestamp: new Date(Date.now() - 3.6 * 86400000).toISOString(), note: 'UPI settlement complete' },
        ],
        items: {
          create: [
            {
              productId: createdProducts[0].id,
              productName: createdProducts[0].name,
              quantity: 500,
              unit: PriceUnit.KG,
              unitPrice: 25,
              totalPrice: 12500,
              batchCode: 'KK-TOM-2026-01',
            },
          ],
        },
        payment: {
          create: {
            amount: 13200,
            method: PaymentMethod.UPI,
            status: PaymentStatus.COMPLETED,
            transactionId: 'TXN-KK-99887766',
            paidAt: new Date(Date.now() - 3.6 * 86400000),
          },
        },
        delivery: {
          create: {
            deliveryProfileId: deliveryProfile.id,
            partnerName: 'Vikram Goud',
            partnerPhone: '+91 98490 77889',
            pickupAddress: farmer1.address,
            deliveryAddress: buyer1.address,
            estimatedDate: new Date(Date.now() - 3.7 * 86400000),
            deliveredAt: new Date(Date.now() - 3.7 * 86400000),
            status: DeliveryStatus.DELIVERED,
          },
        },
        invoice: {
          create: {
            invoiceNumber: 'INV-KK-2026-1001',
            subtotal: 12500,
            taxAmount: 0,
            deliveryFee: 450,
            totalAmount: 13200,
            buyerName: buyer1.businessName,
            buyerAddress: buyer1.address,
            farmerName: farmer1.farmName,
            farmerAddress: farmer1.address,
            lineItems: [{ name: createdProducts[0].name, quantity: 500, unit: 'KG', unitPrice: 25, totalPrice: 12500 }],
          },
        },
      },
    });

    const order2 = await prisma.order.create({
      data: {
        orderNumber: 'KK-ORD-2026-1002',
        buyerId: buyer2.id,
        farmerId: farmer2.id,
        status: OrderStatus.OUT_FOR_DELIVERY,
        subtotal: 16500,
        deliveryFee: 500,
        platformFee: 300,
        totalAmount: 17300,
        deliveryAddress: buyer2.address,
        deliveryDistrict: 'Medchal–Malkajgiri',
        statusTimeline: [
          { status: 'ORDER_PLACED', timestamp: new Date(Date.now() - 2 * 86400000).toISOString(), note: 'Order placed by SpiceRoute' },
          { status: 'FARMER_ACCEPTED', timestamp: new Date(Date.now() - 1.8 * 86400000).toISOString(), note: 'Accepted by Deccan Harvest' },
          { status: 'PREPARING_PRODUCTS', timestamp: new Date(Date.now() - 1.5 * 86400000).toISOString(), note: 'Packed in 25kg jute sacks' },
          { status: 'READY_FOR_PICKUP', timestamp: new Date(Date.now() - 1.2 * 86400000).toISOString(), note: 'Ready at Zaheerabad hub' },
          { status: 'PICKED_UP', timestamp: new Date(Date.now() - 0.6 * 86400000).toISOString(), note: 'Picked up by Vikram Goud' },
          { status: 'OUT_FOR_DELIVERY', timestamp: new Date(Date.now() - 0.2 * 86400000).toISOString(), note: 'Arriving at Kompally' },
        ],
        items: {
          create: [
            {
              productId: createdProducts[4].id,
              productName: createdProducts[4].name,
              quantity: 100,
              unit: PriceUnit.KG,
              unitPrice: 165,
              totalPrice: 16500,
              batchCode: 'KK-TUR-2026-05',
            },
          ],
        },
        payment: {
          create: {
            amount: 17300,
            method: PaymentMethod.BANK_TRANSFER,
            status: PaymentStatus.PENDING,
            transactionId: 'TXN-KK-99887799',
          },
        },
        delivery: {
          create: {
            deliveryProfileId: deliveryProfile.id,
            partnerName: 'Vikram Goud',
            partnerPhone: '+91 98490 77889',
            pickupAddress: farmer2.address,
            deliveryAddress: buyer2.address,
            estimatedDate: new Date(Date.now() + 1 * 86400000),
            status: DeliveryStatus.OUT_FOR_DELIVERY,
          },
        },
        invoice: {
          create: {
            invoiceNumber: 'INV-KK-2026-1002',
            subtotal: 16500,
            taxAmount: 0,
            deliveryFee: 500,
            totalAmount: 17300,
            buyerName: buyer2.businessName,
            buyerAddress: buyer2.address,
            farmerName: farmer2.farmName,
            farmerAddress: farmer2.address,
            lineItems: [{ name: createdProducts[4].name, quantity: 100, unit: 'KG', unitPrice: 165, totalPrice: 16500 }],
          },
        },
      },
    });

    // 7. Review
    await prisma.review.create({
      data: {
        orderId: order1.id,
        productId: createdProducts[0].id,
        farmerId: farmer1.id,
        reviewerId: buyer1User.id,
        rating: 5,
        comment: 'Zero bruising, uniform size, delivered right on schedule at 6 AM.',
      },
    });

    // 8. Group Buy Pool
    await prisma.groupBuyPool.create({
      data: {
        productId: createdProducts[6].id,
        title: 'Hyderabad Retailers Sona Masoori Bulk Pool (1000 kg)',
        targetQty: 1000,
        currentQty: 450,
        unitPrice: 50,
        closesAt: new Date(Date.now() + 7 * 86400000),
        status: 'OPEN',
        participants: {
          create: [{ userId: buyer1User.id, quantity: 450 }],
        },
      },
    });

    // 9. Notifications
    await prisma.notification.createMany({
      data: [
        {
          userId: farmer1User.id,
          title: 'New Counter-Offer Pending',
          message: 'FreshMart Supermarkets has an active negotiation on Desi Hybrid Tomatoes.',
          type: 'OFFER',
          link: '/farmer/negotiations',
        },
        {
          userId: buyer1User.id,
          title: 'Farmer Countered Your Offer',
          message: 'Ramesh Reddy countered at ₹23/kg for 500 kg Desi Hybrid Tomatoes.',
          type: 'OFFER',
          link: '/buyer/offers',
        },
      ],
    });
  }

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
