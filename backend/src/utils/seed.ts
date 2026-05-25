import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User';
import Category from '../models/Category';
import Listing from '../models/Listing';
import { logger } from './logger';

dotenv.config();

const categories = [
  { name: 'Путешествия', slug: 'travel', icon: 'airplane', color: '#E53935', description: 'Авиабилеты, туры и бронирования', order: 1 },
  { name: 'Билеты', slug: 'tickets', icon: 'ticket-confirmation', color: '#FF6B35', description: 'Билеты на концерты, спорт и мероприятия', order: 2 },
  { name: 'Фитнес', slug: 'fitness', icon: 'dumbbell', color: '#E53935', description: 'Абонементы в зал и фитнес-пассы', order: 3 },
  { name: 'Отели', slug: 'hotels', icon: 'office-building', color: '#C62828', description: 'Бронирования отелей и проживание', order: 4 },
  { name: 'Электроника', slug: 'electronics', icon: 'cellphone', color: '#B71C1C', description: 'Гаджеты, девайсы и техника', order: 5 },
  { name: 'Гейминг', slug: 'gaming', icon: 'gamepad-variant', color: '#D32F2F', description: 'Подписки на игры и аккаунты', order: 6 },
  { name: 'Подписки', slug: 'subscriptions', icon: 'card-account-details', color: '#EF5350', description: 'Стриминг, софт и другое', order: 7 },
  { name: 'Обучение', slug: 'education', icon: 'school', color: '#E57373', description: 'Курсы, туториалы и сертификации', order: 8 },
  { name: 'Мероприятия', slug: 'events', icon: 'calendar-star', color: '#F44336', description: 'Фестивали, воркшопы и встречи', order: 9 },
  { name: 'Другое', slug: 'others', icon: 'dots-horizontal', color: '#EF9A9A', description: 'Все остальное', order: 10 },
];

const sampleListings = [
  {
    title: 'Отдых на Мальдивах - 7 ночей',
    description: 'Роскошный 5-звездочный курорт на Мальдивах. Пакет "все включено" с частной виллой, доступом в спа и водными развлечениями. Бронировалось за $1,300, но поездка отменилась. Полностью передаваемое бронирование.',
    price: 910,
    originalPrice: 1300,
    categorySlug: 'travel',
    condition: 'new' as const,
    images: ['https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800'],
    tags: ['мальдивы', 'курорт', 'отпуск', 'люкс'],
    transferMethod: 'digital' as const,
    isFeatured: true,
    details: { 'Заезд': '20 Мая 2024', 'Выезд': '27 Мая 2024', 'Курорт': 'Paradise Island Resort' },
  },
  {
    title: 'Концерт Coldplay - Партер',
    description: 'Два билета на концерт Coldplay в рамках тура Music of the Spheres. Сектор партер, отличный вид. Не можем пойти из-за накладки в расписании.',
    price: 112,
    originalPrice: 160,
    categorySlug: 'tickets',
    condition: 'new' as const,
    images: ['https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800'],
    tags: ['coldplay', 'концерт', 'музыка', 'лайв'],
    transferMethod: 'digital' as const,
    isFeatured: true,
    details: { 'Дата': '12 Июня 2024 • 19:00', 'Место': 'Стадион Уэмбли, Лондон', 'Сектор': 'Партер A' },
  },
  {
    title: 'Абонемент в фитнес - Премиум',
    description: 'Премиальный абонемент в зал, действителен до конца июня 2024 года. Включает доступ ко всем тренажерам, бассейну, сауне и групповым занятиям.',
    price: 48,
    originalPrice: 80,
    categorySlug: 'fitness',
    condition: 'new' as const,
    images: ['https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800'],
    tags: ['зал', 'фитнес', 'абонемент', 'здоровье'],
    transferMethod: 'digital' as const,
    isFeatured: true,
    details: { 'Годен до': '30 Июн 2024', 'Локация': 'Лондон, Великобритания', 'Тип': 'Премиум полный доступ' },
  },
  {
    title: 'Netflix Premium - 6 месяцев',
    description: 'Подписка Netflix Premium на 6 месяцев. 4K Ultra HD, 4 экрана одновременно. Куплена годовая, но перехожу на другой сервис.',
    price: 45,
    originalPrice: 72,
    categorySlug: 'subscriptions',
    condition: 'new' as const,
    images: ['https://images.unsplash.com/photo-1574375927938-d5a98e8d7e28?w=800'],
    tags: ['netflix', 'стриминг', 'подписка'],
    transferMethod: 'digital' as const,
    details: { 'План': 'Premium 4K', 'Длительность': '6 месяцев', 'Экраны': '4' },
  },
  {
    title: 'Отель в Дубай Марина - 3 ночи',
    description: 'Потрясающее бронирование отеля в Дубай Марина с видом на море. Завтрак включен. Невозвратное, но полностью передаваемое.',
    price: 340,
    originalPrice: 520,
    categorySlug: 'hotels',
    condition: 'new' as const,
    images: ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800'],
    tags: ['дубай', 'отель', 'марина', 'люкс'],
    transferMethod: 'digital' as const,
    details: { 'Заезд': '15 Июл 2024', 'Выезд': '18 Июл 2024', 'Номер': 'Делюкс с видом на море' },
  },
  {
    title: 'iPhone 15 Pro Max - 256GB',
    description: 'iPhone 15 Pro Max, Natural Titanium, 256GB. 2 недели в использовании, идеальное состояние. Полный комплект, коробка, зарядка, чехол.',
    price: 950,
    originalPrice: 1199,
    categorySlug: 'electronics',
    condition: 'like_new' as const,
    images: ['https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800'],
    tags: ['iphone', 'apple', 'смартфон'],
    transferMethod: 'physical' as const,
    details: { 'Память': '256GB', 'Цвет': 'Natural Titanium', 'Гарантия': '11 месяцев' },
  },
];

const seedDatabase = async (): Promise<void> => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/revivo';
    await mongoose.connect(uri);
    logger.info('Connected to MongoDB for seeding');

    // Clear existing data
    await Promise.all([
      Category.deleteMany({}),
      Listing.deleteMany({}),
    ]);

    // Seed categories
    const createdCategories = await Category.insertMany(categories);
    logger.info(`Seeded ${createdCategories.length} categories`);

    // Create admin user if not exists
    let adminUser = await User.findOne({ email: 'admin@revivo.app' });
    if (!adminUser) {
      adminUser = await User.create({
        email: 'admin@revivo.app',
        username: 'admin',
        firstName: 'Админ',
        lastName: 'Пользователь',
        password: 'Admin@123456',
        role: 'admin',
        isVerified: true,
        isEmailVerified: true,
      });
      logger.info('Admin user created: admin@revivo.app / Admin@123456');
    }

    // Create demo user
    let demoUser = await User.findOne({ email: 'demo@revivo.app' });
    if (!demoUser) {
      demoUser = await User.create({
        email: 'demo@revivo.app',
        username: 'demouser',
        firstName: 'Демо',
        lastName: 'Пользователь',
        password: 'Demo@123456',
        isVerified: true,
        isEmailVerified: true,
        bio: 'Добро пожаловать в REVIVO! Я продаю премиальные неиспользованные бронирования и подписки.',
        stats: { totalListings: 8, totalSales: 15, rating: 4.8, reviewCount: 12, followersCount: 45, followingCount: 12, totalPurchases: 3 },
      });
      logger.info('Demo user created: demo@revivo.app / Demo@123456');
    }

    // Seed listings
    const categoryMap = new Map(createdCategories.map((c) => [c.slug, c._id]));
    
    const listingsToCreate = sampleListings.map((listing) => ({
      ...listing,
      category: categoryMap.get(listing.categorySlug),
      seller: demoUser!._id,
      status: 'active',
      location: {
        type: 'Point',
        coordinates: [37.6173, 55.7558],
        city: 'Москва',
        country: 'Россия',
      },
    }));

    const createdListings = await Listing.insertMany(
      listingsToCreate.map(({ categorySlug, ...rest }) => rest)
    );
    logger.info(`Seeded ${createdListings.length} listings`);

    // Update category listing counts
    for (const [slug, categoryId] of categoryMap) {
      const count = createdListings.filter((l) => l.category?.toString() === categoryId.toString()).length;
      if (count > 0) {
        await Category.findByIdAndUpdate(categoryId, { listingCount: count });
      }
    }

    logger.info('✅ Database seeded successfully with Russian data!');
    process.exit(0);
  } catch (error) {
    logger.error('Seed error:', error);
    process.exit(1);
  }
};

seedDatabase();
