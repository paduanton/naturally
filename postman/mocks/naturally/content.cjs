const { randomUUID } = require('node:crypto');
const Ajv = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
const { seedContent } = require('./content-fixtures.cjs');
const recipeContract = require('../../../contracts/recipes.openapi.json');
const mediaContract = require('../../../contracts/media.openapi.json');
const ajv = new Ajv({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema({ $id: 'recipes', components: recipeContract.components });
ajv.addSchema({ $id: 'media', components: mediaContract.components });
const validators = new Map();
function valid(contract, schema, value) {
  const key = `${contract}/${schema}`;
  if (!validators.has(key))
    validators.set(key, ajv.compile({ $ref: `${contract}#/components/schemas/${schema}` }));
  return validators.get(key)(value);
}
const categories = recipeContract.components.schemas.Recipe.properties.category.enum;
const meals = recipeContract.components.schemas.Recipe.properties.meal_type.enum;
const sortFields = ['-created_at', 'created_at', 'title', '-title'];
function cleanRecipe(recipe) {
  const { ingredients, instructions, tags, ...metadata } = recipe;
  return metadata;
}
function selectedPage(url, max = 1000, allowed = ['page', 'per_page']) {
  const params = url.searchParams;
  if ([...params.keys()].some((key) => !allowed.includes(key) || params.getAll(key).length > 1)) return null;
  const pageText = params.get('page') ?? '1',
    sizeText = params.get('per_page') ?? '20';
  if (!/^[1-9]\d*$/.test(pageText) || !/^[1-9]\d*$/.test(sizeText)) return null;
  const page = Number(pageText),
    per_page = Number(sizeText);
  if (page > max || per_page > 100) return null;
  return { page, per_page, offset: (page - 1) * per_page };
}
function allowedKeys(body, keys) {
  return (
    body &&
    typeof body === 'object' &&
    !Array.isArray(body) &&
    Object.keys(body).every((key) => keys.includes(key))
  );
}
function cleanText(value, min, max) {
  return (
    typeof value === 'string' &&
    value.trim().length >= min &&
    [...value.trim()].length <= max &&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)
  );
}
function recipeText(value, max = 65535) {
  return cleanText(value, 1, max) && Buffer.byteLength(value.trim()) <= 65535;
}
function validMetadata(body) {
  return (
    (body.title === undefined || recipeText(body.title, 255)) &&
    (body.description === undefined || recipeText(body.description)) &&
    (body.notes == null || !body.notes.trim() || recipeText(body.notes)) &&
    validVideo(body.youtube_video_url)
  );
}
function validSection(section, items) {
  if (section === 'tags') return items.every((item) => recipeText(item, 100));
  return items.every((item) =>
    recipeText(item.description) && (section !== 'ingredients' || recipeText(item.measure, 100)),
  );
}
function renderPdf(title) {
  const safe = title
    .normalize('NFKD')
    .replace(/[^\x20-\x7e]/g, '')
    .replace(/[()\\]/g, '\\$&');
  const stream = `BT /F1 18 Tf 50 760 Td (${safe}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let result = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(result));
    result += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = Buffer.byteLength(result);
  result += `xref\n0 6\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((offset) => `${String(offset).padStart(10, '0')} 00000 n `)
    .join('\n')}\ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(result);
}

async function handleContent({ req, res, url, body, session, context, send, problem }) {
  const path = url.pathname,
    method = req.method;
  if (
    !/^\/api\/v1\/(recipes(?:\/|$)|users(?:\/|$)|recipe-rankings\/|reports$|ratings\/|media-assets\/)/.test(
      path,
    )
  )
    return false;
  context.content ??= seedContent();
  const state = context.content;
  const actor = session?.userId ? context.users.get(session.userId)?.account : null;
  const people = [
    ...state.people,
    ...[...context.users.values()].filter((user) => !user.deleted).map((user) => ({
      id: user.account.id,
      name: user.account.name,
      username: user.account.username,
    })),
  ];
  const done = (status, data) => {
    send(status, data);
    return true;
  };
  const fail = (status, code, errors) => {
    problem(status, code, errors);
    return true;
  };
  const validation = () => fail(422, 'validation', { content: ['Invalid request.'] });
  const communityPage = (items, pagination) =>
    done(200, {
      data: items.slice(pagination.offset, pagination.offset + pagination.per_page),
      page: pagination.page,
      per_page: pagination.per_page,
    });
  const changed = (recipe) => {
    recipe.updated_at = new Date().toISOString();
    state.revision.set(recipe.id, (state.revision.get(recipe.id) ?? 0) + 1);
  };
  const scenario = req.headers['x-content-scenario'];
  if (scenario === 'unavailable') return fail(503, 'mock_content_unavailable');
  if (path === '/api/v1/recipes/categories' || path === '/api/v1/recipes/meal-types') {
    if (method !== 'GET') return false;
    if (url.search) return validation();
    return done(200, { data: path.endsWith('categories') ? categories : meals });
  }
  if (path === '/api/v1/recipes') {
    if (method === 'GET') {
      const page = selectedPage(url, 10000, [
        'page',
        'per_page',
        'sort',
        'q',
        'category',
        'meal_type',
        'author_id',
        'tag',
      ]);
      if (!page || url.search.length > 2049) return validation();
      const sort = url.searchParams.get('sort') ?? '-created_at',
        q = url.searchParams.get('q') ?? '',
        category = url.searchParams.get('category'),
        meal = url.searchParams.get('meal_type'),
        author = url.searchParams.get('author_id'),
        tag = url.searchParams.get('tag');
      if (
        !sortFields.includes(sort) ||
        q.length > 100 ||
        /[\u0000-\u001f\u007f]/.test(q) ||
        (category !== null && !categories.includes(category)) ||
        (meal !== null && !meals.includes(meal)) ||
        (author !== null && !/^[1-9]\d*$/.test(author)) ||
        (tag !== null && (!tag.trim() || tag.length > 100))
      )
        return validation();
      const recipes =
        scenario === 'empty'
          ? []
          : state.recipes.filter(
              (recipe) =>
                (!q || recipe.title.toLowerCase().includes(q.trim().toLowerCase())) &&
                (!category || recipe.category === category) &&
                (!meal || recipe.meal_type === meal) &&
                (!author || recipe.author.id === Number(author)) &&
                (!tag || recipe.tags.includes(tag)),
            );
      const field = sort.replace('-', ''),
        direction = sort.startsWith('-') ? -1 : 1;
      recipes.sort((a, b) => (String(a[field]).localeCompare(String(b[field])) || a.id - b.id) * direction);
      return done(200, {
        data: recipes.slice(page.offset, page.offset + page.per_page).map(cleanRecipe),
        meta: {
          page: page.page,
          per_page: page.per_page,
          has_more: page.offset + page.per_page < recipes.length,
        },
      });
    }
    if (method === 'POST') {
      if (!actor) return fail(401, 'unauthenticated');
      if (!valid('recipes', 'RecipeCreate', body) || !validMetadata(body)) return validation();
      const time = new Date().toISOString();
      const recipe = {
        ...body,
        id: state.nextRecipe++,
        author: { id: actor.id, name: actor.name, username: actor.username },
        yields: Number(body.yields).toFixed(2),
        notes: body.notes ?? null,
        youtube_video_url: body.youtube_video_url ?? null,
        created_at: time,
        updated_at: time,
        ingredients: [],
        instructions: [],
        tags: [],
      };
      state.recipes.push(recipe);
      state.revision.set(recipe.id, 1);
      return done(201, { data: cleanRecipe(recipe) });
    }
  }
  const recipePath = path.match(/^\/api\/v1\/recipes\/([1-9]\d*)(?:\/(ingredients|instructions|tags))?$/);
  if (recipePath) {
    const recipe = state.recipes.find((item) => item.id === Number(recipePath[1]));
    if (!recipe) return fail(404, 'not_found');
    const section = recipePath[2];
    if (method === 'GET') {
      if (url.search) return validation();
      return done(200, { data: section ? recipe[section] : recipe });
    }
    if (!actor) return fail(401, 'unauthenticated');
    if (recipe.author.id !== actor.id) return fail(404, 'not_found');
    if (method === 'DELETE' && !section) {
      if (!allowedKeys(body, [])) return validation();
      state.recipes = state.recipes.filter((item) => item !== recipe);
      return done(204);
    }
    if (method === 'PATCH' && !section) {
      if (!valid('recipes', 'RecipePatch', body) || !validMetadata(body)) return validation();
      Object.assign(
        recipe,
        body,
        body.yields === undefined ? {} : { yields: Number(body.yields).toFixed(2) },
      );
      changed(recipe);
      return done(200, { data: cleanRecipe(recipe) });
    }
    if (method === 'PUT' && section) {
      const schema = {
        ingredients: 'ReplaceIngredients',
        instructions: 'ReplaceInstructions',
        tags: 'ReplaceTags',
      }[section];
      if (!valid('recipes', schema, body) || !validSection(section, body[section])) return validation();
      if (scenario === 'partial-save' && section === 'instructions') return fail(503, 'mock_partial_save');
      recipe[section] =
        section === 'tags'
          ? [...new Set(body.tags.map((item) => item.trim()))].sort()
          : body[section].map((item, index) => ({
              position: index + 1,
              ...(section === 'ingredients' ? { measure: item.measure.trim() } : {}),
              description: item.description.trim(),
            }));
      changed(recipe);
      return done(200, { data: recipe[section] });
    }
  }
  if (path === '/api/v1/users' && method === 'GET') {
    if (!actor) return fail(401, 'unauthenticated');
    const page = selectedPage(url, 10000, ['page', 'per_page', 'q', 'sort']);
    const q = url.searchParams.get('q') ?? '';
    const sort = url.searchParams.get('sort') ?? 'username';
    if (
      !page ||
      q.length > 100 ||
      !['username', '-username', 'name', '-name', 'created_at', '-created_at'].includes(sort)
    )
      return validation();
    const filtered = people.filter((person) =>
      `${person.name} ${person.username}`.toLowerCase().includes(q.toLowerCase()),
    );
    const field = sort.replace('-', '');
    filtered.sort(
      (a, b) =>
        String(a[field] ?? a.id).localeCompare(String(b[field] ?? b.id)) * (sort.startsWith('-') ? -1 : 1),
    );
    return done(200, {
      data: filtered.slice(page.offset, page.offset + page.per_page),
      meta: {
        page: page.page,
        per_page: page.per_page,
        has_more: page.offset + page.per_page < filtered.length,
      },
    });
  }
  const publicProfile = path.match(/^\/api\/v1\/users\/([^/]+)$/);
  if (publicProfile && method === 'GET' && publicProfile[1] !== 'me') {
    const person = people.find((person) => person.username === decodeURIComponent(publicProfile[1]));
    return person ? done(200, { data: person }) : fail(404, 'not_found');
  }
  const connections = path.match(
    /^\/api\/v1\/users\/([1-9]\d*)(?:\/mutual\/([1-9]\d*))?\/(followers|following|friends)$/,
  );
  if (connections && method === 'GET') {
    const id = Number(connections[1]),
      other = connections[2] ? Number(connections[2]) : null,
      kind = connections[3],
      page = selectedPage(url);
    if (!page) return validation();
    if (
      !people.some((person) => person.id === id) ||
      (other && !people.some((person) => person.id === other))
    )
      return fail(404, 'not_found');
    const related = (personId) =>
      state.following
        .filter((relation) =>
          kind === 'followers' ? relation.target === personId : relation.actor === personId,
        )
        .map((relation) => (kind === 'followers' ? relation.actor : relation.target))
        .filter(
          (target) =>
            kind !== 'friends' ||
            state.following.some((relation) => relation.actor === target && relation.target === personId),
        );
    const ids = related(id);
    const otherIds = other ? related(other) : ids;
    return communityPage(
      people.filter((person) => ids.includes(person.id) && otherIds.includes(person.id)),
      page,
    );
  }
  const follow = path.match(/^\/api\/v1\/users\/me\/following\/([1-9]\d*)$/);
  const relationship = path.match(/^\/api\/v1\/recipes\/([1-9]\d*)\/(likes|favorites)\/me$/);
  if ((follow || relationship) && ['PUT', 'DELETE'].includes(method)) {
    if (!actor) return fail(401, 'unauthenticated');
    if (!allowedKeys(body, [])) return validation();
    const target = Number((follow || relationship)[1]);
    const kind = follow ? 'following' : relationship[2];
    if (follow && target === actor.id) return validation();
    if (
      follow
        ? !people.some((person) => person.id === target)
        : !state.recipes.some((recipe) => recipe.id === target)
    )
      return fail(404, 'not_found');
    state[kind] = state[kind].filter((item) => item.actor !== actor.id || item.target !== target);
    if (method === 'PUT') state[kind].push({ actor: actor.id, target });
    return done(204);
  }
  if (path === '/api/v1/users/me/favorites' && method === 'GET') {
    if (!actor) return fail(401, 'unauthenticated');
    const page = selectedPage(url);
    if (!page) return validation();
    return communityPage(
      state.favorites
        .filter(
          (item) => item.actor === actor.id && state.recipes.some((recipe) => recipe.id === item.target),
        )
        .reverse()
        .map((item) => ({ recipe_id: item.target })),
      page,
    );
  }
  const ranking = path.match(/^\/api\/v1\/recipe-rankings\/(likes|ratings|downloads)$/);
  if (ranking && method === 'GET') {
    const page = selectedPage(url);
    if (!page) return validation();
    const kind = ranking[1];
    const entries = state.recipes.flatMap((recipe) => {
      const values =
        kind === 'ratings'
          ? state.ratings.filter((rating) => rating.recipe_id === recipe.id).map((rating) => rating.value)
          : state[kind].filter((item) => item.target === recipe.id).map(() => 1);
      return values.length
        ? [
            {
              recipe_id: recipe.id,
              total: values.length,
              score:
                kind === 'ratings'
                  ? values.reduce((sum, value) => sum + value, 0) / values.length
                  : values.length,
            },
          ]
        : [];
    });
    entries.sort((a, b) => b.score - a.score || a.recipe_id - b.recipe_id);
    return communityPage(entries, page);
  }
  const comments = path.match(/^\/api\/v1\/recipes\/([1-9]\d*)\/comments(?:\/([1-9]\d*))?$/);
  if (comments) {
    const recipeId = Number(comments[1]),
      id = comments[2] ? Number(comments[2]) : null;
    if (!state.recipes.some((recipe) => recipe.id === recipeId)) return fail(404, 'not_found');
    if (method === 'GET' && !id) {
      const page = selectedPage(url, 10000);
      if (!page) return validation();
      const items = state.comments.filter((item) => item.recipe_id === recipeId);
      return done(200, {
        data: items.slice(page.offset, page.offset + page.per_page).map(commentProjection),
        meta: {
          page: page.page,
          per_page: page.per_page,
          has_more: page.offset + page.per_page < items.length,
        },
      });
    }
    if (!actor) return fail(401, 'unauthenticated');
    const comment = id
      ? state.comments.find(
          (item) => item.id === id && item.recipe_id === recipeId && item.author_id === actor.id,
        )
      : null;
    if (id && !comment) return fail(404, 'not_found');
    if (method === 'DELETE' && id) {
      if (!allowedKeys(body, [])) return validation();
      state.comments = state.comments.filter((item) => item.id !== id && item.parent_id !== id);
      return done(204);
    }
    if (['POST', 'PATCH'].includes(method)) {
      if (
        !allowedKeys(body, id ? ['description'] : ['description', 'parent_id']) ||
        !cleanText(body.description, 1, 65535) ||
        (body.parent_id != null &&
          !state.comments.some((item) => item.id === body.parent_id && item.recipe_id === recipeId))
      )
        return validation();
      if (comment) {
        if (Date.now() - Date.parse(comment.created_at) > 300000) return fail(409, 'comment_edit_expired');
        comment.description = body.description.trim();
        return done(200, { data: commentProjection(comment) });
      }
      const created = {
        id: state.nextComment++,
        recipe_id: recipeId,
        author_id: actor.id,
        parent_id: body.parent_id ?? null,
        description: body.description.trim(),
        created_at: new Date().toISOString(),
      };
      state.comments.push(created);
      return done(201, { data: commentProjection(created) });
    }
  }
  const ratings = path.match(/^\/api\/v1\/recipes\/([1-9]\d*)\/ratings(\/me)?$/);
  if (ratings) {
    const recipeId = Number(ratings[1]),
      recipe = state.recipes.find((item) => item.id === recipeId);
    if (!recipe) return fail(404, 'not_found');
    if (method === 'GET' && !ratings[2]) {
      const page = selectedPage(url);
      if (!page) return validation();
      return communityPage(
        state.ratings.filter((item) => item.recipe_id === recipeId).map(({ recipe_id, ...rating }) => rating),
        page,
      );
    }
    if (!actor) return fail(401, 'unauthenticated');
    if (!ratings[2]) return false;
    if (method === 'DELETE') {
      if (!allowedKeys(body, [])) return validation();
      state.ratings = state.ratings.filter(
        (item) => item.recipe_id !== recipeId || item.author_id !== actor.id,
      );
      return done(204);
    }
    if (method === 'PUT') {
      if (
        actor.id === recipe.author.id ||
        !allowedKeys(body, ['value', 'made_it', 'description']) ||
        !Number.isInteger(body.value) ||
        body.value < 1 ||
        body.value > 5 ||
        !(body.made_it == null || typeof body.made_it === 'boolean') ||
        !(body.description == null || cleanText(body.description, 0, 65535))
      )
        return validation();
      let rating = state.ratings.find((item) => item.recipe_id === recipeId && item.author_id === actor.id);
      if (!rating) {
        rating = { id: state.nextRating++, recipe_id: recipeId, author_id: actor.id };
        state.ratings.push(rating);
      }
      Object.assign(rating, {
        value: body.value,
        made_it: body.made_it ?? null,
        description: body.description?.trim() || null,
      });
      return done(200, {
        data: {
          id: rating.id,
          value: rating.value,
          made_it: rating.made_it,
          description: rating.description,
        },
      });
    }
  }
  if (path === '/api/v1/reports' && method === 'POST') {
    if (
      !allowedKeys(body, ['title', 'description', 'category', 'reporter_name', 'email']) ||
      !cleanText(body.title, 5, 30) ||
      !cleanText(body.description, 10, 255) ||
      !['bug', 'suggestion', 'idea', 'partnership', 'application_improvement', 'other'].includes(
        body.category,
      ) ||
      (actor
        ? body.reporter_name != null || body.email != null
        : !cleanText(body.reporter_name, 1, 255) ||
          typeof body.email !== 'string' ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))
    )
      return validation();
    const id = state.nextReport++;
    state.reports.push({ id, ...body, actor: actor?.id ?? null });
    return done(201, { data: { id } });
  }
  const images = path.match(/^\/api\/v1\/(recipes|users|ratings)\/(me|[1-9]\d*)\/images(?:\/([1-9]\d*))?$/);
  if (images) {
    const kind = images[1],
      target = images[2] === 'me' ? actor?.id : Number(images[2]),
      id = images[3] ? Number(images[3]) : null;
    const owner =
      kind === 'recipes'
        ? state.recipes.find((recipe) => recipe.id === target)?.author.id
        : kind === 'ratings'
          ? state.ratings.find((rating) => rating.id === target)?.author_id
          : people.find((person) => person.id === target)?.id;
    if (!owner) return fail(method === 'GET' ? 404 : 422, 'image_target_unavailable');
    const collection = state.images.filter((image) => image.kind === kind && image.target === target);
    if (method === 'GET' && !id) return done(200, { data: collection.map(imageProjection) });
    if (!actor) return fail(401, 'unauthenticated');
    if (actor.id !== owner) return validation();
    const image = id ? collection.find((image) => image.id === id) : null;
    if (id && !image) return fail(404, 'not_found');
    if (method === 'POST' && !id) {
      if (!valid('media', 'Upload', body)) return validation();
      const bytes = Buffer.from(body.content, 'base64');
      if (bytes.toString('base64') !== body.content || bytes.length < 1 || bytes.length > 4194304)
        return validation();
      let output, info;
      try {
        const sharp = require('sharp');
        const source = sharp(bytes, { limitInputPixels: 8000000 });
        info = await source.metadata();
        if (
          !['jpeg', 'png', 'webp'].includes(info.format) ||
          !info.width ||
          !info.height ||
          info.width > 4096 ||
          info.height > 4096 ||
          info.width * info.height > 8000000
        )
          return validation();
        output = await source.png().toBuffer();
      } catch {
        return validation();
      }
      if (body.thumbnail)
        collection.forEach((image) => {
          image.thumbnail = false;
        });
      const imageId = state.nextImage++;
      const created = {
        id: imageId,
        asset_id: imageId,
        kind,
        target,
        position: collection.length + 1,
        thumbnail: body.thumbnail,
        title: body.title ?? null,
        alt: body.alt ?? null,
        width: info.width,
        height: info.height,
        bytes: output,
      };
      state.images.push(created);
      return done(201, { data: imageProjection(created) });
    }
    if (method === 'PUT' && image) {
      if (!valid('media', 'Metadata', body)) return validation();
      if (body.thumbnail)
        collection.forEach((item) => {
          item.thumbnail = false;
        });
      Object.assign(image, body);
      return done(200, { data: imageProjection(image) });
    }
    if (method === 'DELETE' && image) {
      if (!allowedKeys(body, [])) return validation();
      state.images = state.images.filter((item) => item !== image);
      return done(204);
    }
  }
  const asset = path.match(/^\/api\/v1\/media-assets\/([1-9]\d*)$/);
  if (asset && method === 'GET') {
    const image = state.images.find((image) => image.asset_id === Number(asset[1]));
    if (!image || (image.kind === 'recipes' && !state.recipes.some((recipe) => recipe.id === image.target)))
      return fail(404, 'not_found');
    res.statusCode = 200;
    res.setHeader('Content-Type', 'image/png');
    res.end(image.bytes);
    return true;
  }
  const pdf = path.match(/^\/api\/v1\/recipes\/([1-9]\d*)\/pdf-exports(?:\/([0-9a-f-]+)(\/file)?)?$/i);
  if (pdf) {
    const recipeId = Number(pdf[1]),
      recipe = state.recipes.find((recipe) => recipe.id === recipeId);
    if (!recipe) return fail(404, 'not_found');
    if (url.search || !allowedKeys(body, [])) return fail(400, 'unexpected_input');
    if (method === 'POST' && !pdf[2]) {
      let job = state.exports.find(
        (job) =>
          job.recipe === recipeId &&
          job.revision === state.revision.get(recipeId) &&
          job.expires > Date.now(),
      );
      if (!job) {
        job = {
          id: randomUUID(),
          recipe: recipeId,
          revision: state.revision.get(recipeId),
          created: Date.now(),
          expires: Date.now() + 900000,
          status: 'pending',
          shouldFail: scenario === 'pdf-failed',
        };
        state.exports.push(job);
      }
      res.setHeader('Location', `/api/v1/recipes/${recipeId}/pdf-exports/${job.id}`);
      return done(202, { data: { id: job.id, status: job.status } });
    }
    const job = state.exports.find(
      (job) =>
        job.id === pdf[2] &&
        job.recipe === recipeId &&
        job.revision === state.revision.get(recipeId) &&
        job.expires > Date.now(),
    );
    if (!job) return fail(404, 'not_found');
    if (Date.now() - job.created >= 2000 && job.status === 'pending')
      job.status = job.shouldFail ? 'failed' : 'ready';
    if (method === 'GET' && !pdf[3]) return done(200, { data: { id: job.id, status: job.status } });
    if (method === 'GET' && pdf[3]) {
      if (job.status !== 'ready') return fail(404, 'not_found');
      state.downloads.push({ target: recipeId });
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="naturally-recipe-${recipeId}.pdf"`);
      res.end(renderPdf(recipe.title));
      return true;
    }
  }
  return false;
}
function validVideo(value) {
  if (value == null) return true;
  if (
    typeof value !== 'string' ||
    !/^https:\/\/[^/?#@%]+(?:[/?#]|$)/u.test(value) ||
    Buffer.byteLength(value) > 2048 ||
    /[\\\u0000-\u0020\u007f]/u.test(value)
  )
    return false;
  try {
    const url = new URL(value);
    return (
      !url.port &&
      (url.hostname === 'youtube.com' || url.hostname === 'youtu.be' || url.hostname.endsWith('.youtube.com'))
    );
  } catch {
    return false;
  }
}
function commentProjection({ recipe_id, ...comment }) {
  return comment;
}
function imageProjection({ kind, target, bytes, ...image }) {
  return image;
}
module.exports = { handleContent, selectedPage, validVideo, renderPdf };
