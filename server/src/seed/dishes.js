// The original Best-Food menu (from the first version of the site),
// plus the two specials that were only shown in the menu carousel (Creamy Pasta and Chocolate Mousse).
// Prices and categories are unchanged, except Chocolate Cake, which moved from Breakfast to the new Desserts category.

const dish = (image) => `/images/dishes/${image}.webp`
const spotlight = (image) => `/images/spotlight/${image}.webp`

export const dishes = [
  {
    name: 'Delicious Pizza',
    description: 'Hand-stretched crust topped with melted cheese, fresh basil and a rich tomato sauce.',
    price: 20, category: 'lunch', image: dish('pizza'), isFeatured: true,
  },
  {
    name: 'Salad',
    description: 'Our fresh and crisp salad, made with the finest ingredients and a choice of dressings.',
    price: 10, category: 'breakfast', image: dish('salad'), spotlightImage: spotlight('salad'), isFeatured: true,
  },
  {
    name: 'Chicken Broast',
    description: 'Golden, crispy pressure-fried chicken, juicy inside and served hot.',
    price: 15, category: 'dinner', image: dish('chicken-broast'), isFeatured: true,
  },
  {
    name: 'Red Berry Smoothie',
    description: 'A chilled smoothie of red berries, blended fresh and served over ice.',
    price: 10, category: 'drinks', image: dish('red-berry-smoothie'),
  },
  {
    name: 'Chocolate Cake',
    description: 'A rich, moist chocolate cake with a velvety finish.',
    price: 15, category: 'desserts', image: dish('chocolate-cake'), isFeatured: true,
  },
  {
    name: 'Fried Rice With Poached Egg',
    description: 'Wok-fried rice with fresh vegetables, topped with a soft poached egg.',
    price: 20, category: 'lunch', image: dish('fried-rice'),
  },
  {
    name: 'Pancake With Sliced Strawberry',
    description: 'Fluffy pancakes stacked high with sliced strawberries and a drizzle of syrup.',
    price: 25, category: 'breakfast', image: dish('pancakes'), isFeatured: true,
  },
  {
    name: 'Meat With Salad',
    description: 'Tender grilled meat served on a bed of crunchy, colourful salad.',
    price: 30, category: 'lunch', image: dish('meat-salad'),
  },
  {
    name: 'Rind Snacks',
    description: 'Crunchy fruit chips in kiwi, orange and apple. A light, tasty snack.',
    price: 10, category: 'snacks', image: dish('rind-snacks'),
  },
  {
    name: 'Creamy Pasta',
    description: 'Delicious pasta in a rich and creamy sauce with fresh tomatoes and basil.',
    price: 18, category: 'dinner', image: dish('creamy-pasta'), spotlightImage: spotlight('pasta'), isFeatured: true,
  },
  {
    name: 'Chocolate Mousse',
    description: 'Indulge in our sweet and delightful chocolate mousse, the perfect end to your meal.',
    price: 12, category: 'desserts', image: dish('chocolate-mousse'), spotlightImage: spotlight('dessert'), isFeatured: true,
  },
]
