const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const now = '2026-12-01T12:00:00.000Z';
const covers = [
  ['arroz', 'Arroz com cubinhos de cenoura e salsa em uma tigela verde'],
  ['creme', 'Creme de abóbora com sementes tostadas'],
  ['maca', 'Metades de maçã assadas com canela em uma travessa'],
].map(([name, alt], index) => ({
  id: index + 1, target: index + 1, asset_id: index + 1, kind: 'recipes',
  thumbnail: true, position: 1, title: null, alt, width: 800, height: 500,
  bytes: readFileSync(join(__dirname, 'photos', name + '.png')),
}));
const people = [
  { id: 100001, name: 'Ana da cozinha', username: 'anacozinha' },
  { id: 100002, name: 'Caio à mesa', username: 'caioamesa' },
];
function recipe(id, author, title, description, category, meal, minutes, ingredients, instructions, tags) {
  return {
    id,
    author,
    title,
    description,
    category,
    meal_type: meal,
    cooking_time_seconds: minutes * 60,
    yields: '4.00',
    cost: 2,
    complexity: 2,
    youtube_video_url: null,
    notes: 'Receita sintética para desenvolvimento e testes.',
    created_at: now,
    updated_at: now,
    ingredients: ingredients.map(([measure, description], index) => ({
      position: index + 1,
      measure,
      description,
    })),
    instructions: instructions.map((description, index) => ({ position: index + 1, description })),
    tags,
  };
}
const recipes = [
  recipe(
    1,
    people[0],
    'Arroz de uma panela só',
    'Um almoço simples, colorido e cheio de sabor para reunir quem você gosta.',
    'quick-and-easy',
    'lunch',
    30,
    [
      ['1 xícara', 'arroz'],
      ['2 xícaras', 'água'],
      ['1 unidade', 'cenoura picada'],
    ],
    ['Refogue a cenoura em uma panela.', 'Junte o arroz e a água. Cozinhe até ficar macio.'],
    ['caseiro', 'almoço'],
  ),
  recipe(
    2,
    people[1],
    'Creme de abóbora com gengibre',
    'Uma tigela acolhedora para as noites em que a cozinha pede calma.',
    'vegetarian',
    'dinner',
    40,
    [
      ['500 g', 'abóbora'],
      ['1 colher de chá', 'gengibre ralado'],
      ['500 ml', 'água'],
    ],
    ['Cozinhe a abóbora com a água.', 'Bata, junte o gengibre e ajuste os temperos.'],
    ['sopa', 'jantar'],
  ),
  recipe(
    3,
    people[0],
    'Maçã assada com canela',
    'Uma sobremesa de forno com poucos ingredientes e perfume de casa.',
    'other',
    'dessert',
    25,
    [
      ['4 unidades', 'maçã'],
      ['1 colher de chá', 'canela'],
    ],
    ['Corte as maçãs e polvilhe com canela.', 'Asse até ficarem macias e sirva morno.'],
    ['frutas', 'sobremesa'],
  ),
];
function seedContent() {
  return {
    recipes: structuredClone(recipes),
    people: structuredClone(people),
    comments: [],
    ratings: [],
    likes: [],
    favorites: [],
    following: [],
    images: covers.map(image => ({ ...image })),
    exports: [],
    reports: [],
    downloads: [],
    nextRecipe: 4,
    nextComment: 1,
    nextRating: 1,
    nextImage: covers.length + 1,
    nextReport: 1,
    revision: new Map(recipes.map((recipe) => [recipe.id, 1])),
  };
}
module.exports = { seedContent, recipes, people };
