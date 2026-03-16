import { PrismaClient, ProductCategory } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@contractfarming.com' },
    update: {},
    create: {
      email: 'admin@contractfarming.com',
      password: hashedPassword,
      name: 'System Admin',
      role: 'ADMIN',
      phone: '+1234567890',
      city: 'Admin City',
      state: 'Admin State',
    },
  });
  console.log('✅ Created admin user:', admin.email);

  // Create test buyer user
  const buyerPassword = await bcrypt.hash('buyer123', 10);
  const buyer = await prisma.user.upsert({
    where: { email: 'buyer@test.com' },
    update: {},
    create: {
      email: 'buyer@test.com',
      password: buyerPassword,
      name: 'Test Buyer',
      role: 'BUYER',
      phone: '+1234567890',
      city: 'Test City',
      state: 'Test State',
    },
  });
  console.log('✅ Created test buyer user:', buyer.email);

  // Create sample products from commodities list
  const getCategoryForCommodity = (commodity: string): ProductCategory => {
    const grains = ['Rice', 'Wheat', 'Maize', 'Barley', 'Bajra', 'Ragi', 'Jowar', 'Paddy', 'Millet', 'Sorghum', 'Oats', 'Quinoa', 'Amaranth', 'Buckwheat', 'Foxtail Millet', 'Little Millet', 'Kodo Millet', 'Proso Millet', 'Barnyard Millet'];
    const vegetables = ['Tomato', 'Onion', 'Potato', 'Brinjal', 'Cabbage', 'Cauliflower', 'Capsicum', 'Chilli', 'Green Chilli', 'Red Chilli', 'Okra', 'Bitter Gourd', 'Bottle Gourd', 'Ridge Gourd', 'Drumstick', 'Beetroot', 'Carrot', 'Spinach', 'Fenugreek Leaves', 'Coriander Leaves', 'Mint', 'Curry Leaves', 'Garlic', 'Ginger', 'Turmeric', 'Radish', 'Turnip', 'Pumpkin', 'Ash Gourd', 'Snake Gourd', 'Pointed Gourd', 'Ivy Gourd', 'Cluster Beans', 'French Beans', 'Broad Beans', 'Green Peas', 'Sweet Potato', 'Tapioca', 'Yam', 'Elephant Foot Yam', 'Colocasia', 'Lotus Stem', 'Bamboo Shoot', 'Broccoli', 'Lettuce', 'Cucumber', 'Zucchini', 'Bell Pepper', 'Artichoke', 'Asparagus', 'Celery', 'Fennel', 'Leek', 'Spring Onion'];
    const fruits = ['Banana', 'Mango', 'Apple', 'Orange', 'Papaya', 'Pineapple', 'Guava', 'Watermelon', 'Muskmelon', 'Grapes', 'Pomegranate', 'Lemon', 'Sweet Lime', 'Coconut', 'Arecanut', 'Custard Apple', 'Sapota', 'Jackfruit', 'Litchi', 'Pear', 'Peach', 'Plum', 'Apricot', 'Cherry', 'Strawberry', 'Blueberry', 'Raspberry', 'Blackberry', 'Kiwi', 'Dragon Fruit', 'Passion Fruit', 'Avocado', 'Fig', 'Date', 'Mulberry', 'Jujube', 'Tamarind', 'Ber', 'Wood Apple', 'Bael', 'Jamun', 'Karonda', 'Phalsa', 'Star Fruit', 'Rose Apple', 'Acai', 'Acerola', 'Ackee', 'African Cherry Orange', 'Bilberry', 'Blackcurrant', 'Black Sapote', 'Boysenberry', 'Breadfruit', 'Buddha\'s Hand', 'Cactus Pear', 'Cantaloupe', 'Carambola', 'Cashew Apple', 'Cherimoya', 'Chico Fruit', 'Clementine', 'Cloudberry', 'Crab Apple', 'Cranberry', 'Currant', 'Damson', 'Durian', 'Elderberry', 'Feijoa', 'Goji Berry', 'Gooseberry', 'Grapefruit', 'Honeyberry', 'Huckleberry', 'Jabuticaba', 'Jambul', 'Juniper Berry', 'Kiwano', 'Kiwifruit', 'Kumquat', 'Lime', 'Loganberry', 'Longan', 'Loquat', 'Lychee', 'Mangosteen', 'Marionberry', 'Melon', 'Miracle Fruit', 'Nance', 'Nectarine', 'Pitaya', 'Plantain', 'Pomelo', 'Prickly Pear', 'Pummelo', 'Quince', 'Raisin', 'Rambutan', 'Redcurrant', 'Salak', 'Salmonberry', 'Satsuma', 'Soursop', 'Sugar Apple', 'Tamarillo', 'Tangerine', 'Tayberry', 'Ugli Fruit', 'White Currant', 'White Sapote', 'Yuzu'];
    const pulses = ['Green Gram', 'Black Gram', 'Bengal Gram', 'Red Gram', 'Horse Gram', 'Cowpea', 'Lentil', 'Pigeon Pea', 'Chickpea', 'Kidney Beans', 'Black Eyed Peas', 'Moth Bean', 'Urad Dal', 'Moong Dal', 'Toor Dal', 'Chana Dal', 'Masoor Dal', 'Rajma', 'Soybean', 'Peas', 'Field Pea', 'Lupin', 'Faba Bean'];
    const oilseeds = ['Groundnut', 'Mustard', 'Sunflower Seed', 'Sesame', 'Castor Seed', 'Linseed', 'Safflower', 'Niger Seed', 'Coconut Oil', 'Palm Oil', 'Olive Oil', 'Rapeseed', 'Cottonseed', 'Flaxseed'];
    const spices = ['Turmeric', 'Ginger', 'Garlic', 'Cardamom', 'Clove', 'Black Pepper', 'Cumin', 'Coriander Seed', 'Fennel', 'Fenugreek', 'Cinnamon', 'Nutmeg', 'Mace', 'Saffron', 'Vanilla', 'Star Anise', 'Bay Leaf', 'Thyme', 'Rosemary', 'Sage', 'Oregano', 'Basil', 'Parsley', 'Dill', 'Caraway', 'Anise', 'Juniper Berry', 'Allspice', 'Paprika', 'Chili Powder', 'Coriander Powder', 'Cumin Powder', 'Turmeric Powder', 'Garam Masala'];

    if (grains.includes(commodity)) return ProductCategory.GRAINS;
    if (vegetables.includes(commodity)) return ProductCategory.VEGETABLES;
    if (fruits.includes(commodity)) return ProductCategory.FRUITS;
    if (pulses.includes(commodity)) return ProductCategory.PULSES;
    if (oilseeds.includes(commodity)) return ProductCategory.OTHERS; // Oilseeds as others for now
    if (spices.includes(commodity)) return ProductCategory.SPICES;
    
    return ProductCategory.OTHERS;
  };

  const getUnitForCommodity = (commodity: string): string => {
    const grainCommodities = ['Rice', 'Wheat', 'Maize', 'Barley', 'Bajra', 'Ragi', 'Jowar', 'Paddy', 'Millet', 'Sorghum', 'Oats', 'Quinoa', 'Amaranth', 'Buckwheat', 'Foxtail Millet', 'Little Millet', 'Kodo Millet', 'Proso Millet', 'Barnyard Millet'];
    const vegetableCommodities = ['Tomato', 'Onion', 'Potato', 'Brinjal', 'Cabbage', 'Cauliflower', 'Capsicum', 'Chilli', 'Green Chilli', 'Red Chilli', 'Okra', 'Bitter Gourd', 'Bottle Gourd', 'Ridge Gourd', 'Drumstick', 'Beetroot', 'Carrot', 'Spinach', 'Fenugreek Leaves', 'Coriander Leaves', 'Mint', 'Curry Leaves', 'Garlic', 'Ginger', 'Turmeric', 'Radish', 'Turnip', 'Pumpkin', 'Ash Gourd', 'Snake Gourd', 'Pointed Gourd', 'Ivy Gourd', 'Cluster Beans', 'French Beans', 'Broad Beans', 'Green Peas', 'Sweet Potato', 'Tapioca', 'Yam', 'Elephant Foot Yam', 'Colocasia', 'Lotus Stem', 'Bamboo Shoot', 'Broccoli', 'Lettuce', 'Cucumber', 'Zucchini', 'Bell Pepper', 'Artichoke', 'Asparagus', 'Celery', 'Fennel', 'Leek', 'Spring Onion'];
    
    if (grainCommodities.includes(commodity)) return 'quintal';
    if (vegetableCommodities.includes(commodity)) return 'kg';
    
    return 'kg'; // Default unit
  };

  // Import commodities from client data
  const commodities = [
    "Rice", "Wheat", "Maize", "Barley", "Bajra", "Ragi", "Jowar", "Paddy", "Millet", "Sorghum", "Oats", "Quinoa", "Amaranth", "Buckwheat", "Foxtail Millet", "Little Millet", "Kodo Millet", "Proso Millet", "Barnyard Millet",
    "Tomato", "Onion", "Potato", "Brinjal", "Cabbage", "Cauliflower", "Capsicum", "Chilli", "Green Chilli", "Red Chilli", "Okra", "Bitter Gourd", "Bottle Gourd", "Ridge Gourd", "Drumstick", "Beetroot", "Carrot", "Spinach", "Fenugreek Leaves", "Coriander Leaves", "Mint", "Curry Leaves", "Garlic", "Ginger", "Turmeric", "Radish", "Turnip", "Pumpkin", "Ash Gourd", "Snake Gourd", "Pointed Gourd", "Ivy Gourd", "Cluster Beans", "French Beans", "Broad Beans", "Green Peas", "Sweet Potato", "Tapioca", "Yam", "Elephant Foot Yam", "Colocasia", "Lotus Stem", "Bamboo Shoot", "Broccoli", "Lettuce", "Cucumber", "Zucchini", "Bell Pepper", "Artichoke", "Asparagus", "Celery", "Fennel", "Leek", "Spring Onion",
    "Banana", "Mango", "Apple", "Orange", "Papaya", "Pineapple", "Guava", "Watermelon", "Muskmelon", "Grapes", "Pomegranate", "Lemon", "Sweet Lime", "Coconut", "Arecanut", "Custard Apple", "Sapota", "Jackfruit", "Litchi", "Pear", "Peach", "Plum", "Apricot", "Cherry", "Strawberry", "Blueberry", "Raspberry", "Blackberry", "Kiwi", "Dragon Fruit", "Passion Fruit", "Avocado", "Fig", "Date", "Mulberry", "Jujube", "Tamarind", "Ber", "Wood Apple", "Bael", "Jamun", "Karonda", "Phalsa", "Star Fruit", "Rose Apple",
    "Green Gram", "Black Gram", "Bengal Gram", "Red Gram", "Horse Gram", "Cowpea", "Lentil", "Pigeon Pea", "Chickpea", "Kidney Beans", "Black Eyed Peas", "Moth Bean", "Urad Dal", "Moong Dal", "Toor Dal", "Chana Dal", "Masoor Dal", "Rajma", "Soybean", "Peas", "Field Pea", "Lupin", "Faba Bean",
    "Groundnut", "Mustard", "Sunflower Seed", "Sesame", "Castor Seed", "Linseed", "Safflower", "Niger Seed", "Coconut Oil", "Palm Oil", "Olive Oil", "Rapeseed", "Cottonseed", "Flaxseed",
    "Turmeric", "Ginger", "Garlic", "Cardamom", "Clove", "Black Pepper", "Cumin", "Coriander Seed", "Fennel", "Fenugreek", "Cinnamon", "Nutmeg", "Mace", "Saffron", "Vanilla", "Star Anise", "Bay Leaf", "Thyme", "Rosemary", "Sage", "Oregano", "Basil", "Parsley", "Dill", "Caraway", "Anise", "Juniper Berry", "Allspice", "Paprika", "Chili Powder", "Coriander Powder", "Cumin Powder", "Turmeric Powder", "Garam Masala",
    "Sugarcane", "Cotton", "Jute", "Tea", "Coffee", "Rubber", "Cashew", "Tobacco", "Pepper", "Cardamom", "Betel Nut", "Betel Leaf",
    "Almond", "Walnut", "Cashew", "Pistachio", "Raisin", "Apricot", "Fig", "Date", "Prune", "Coconut", "Peanut", "Chestnut", "Hazelnut", "Macadamia", "Pecan", "Brazil Nut"
  ];

  const products = commodities.map(commodity => ({
    name: commodity,
    category: getCategoryForCommodity(commodity),
    description: `${commodity} - Agricultural commodity`,
    unit: getUnitForCommodity(commodity),
  }));

  for (const product of products) {
    // Check if product already exists
    const existing = await prisma.product.findFirst({
      where: { name: product.name },
    });

    if (!existing) {
      const created = await prisma.product.create({
        data: product,
      });
      console.log(`✅ Created product: ${created.name}`);
    } else {
      console.log(`⏭️  Product already exists: ${product.name}`);
    }
  }

  console.log('✅ Seed completed successfully!');
  console.log('\n📝 Login credentials:');
  console.log('   Admin:');
  console.log('     Email: admin@contractfarming.com');
  console.log('     Password: admin123');
  console.log('   Test Buyer:');
  console.log('     Email: buyer@test.com');
  console.log('     Password: buyer123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

