export interface paths {
    "/api/v1/recipes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Lista receitas públicas por páginas e filtros combináveis. A busca no título é literal. */
        get: operations["browseRecipes"];
        put?: never;
        /** @description Cria uma receita com a autoria da sessão. */
        post: operations["createRecipe"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/recipes/{recipe}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Retorna o detalhe público com ingredientes, instruções e tags ordenados. */
        get: operations["readRecipe"];
        put?: never;
        post?: never;
        /** @description Exclui logicamente a receita do proprietário. Envie Content-Type application/json com corpo vazio. */
        delete: operations["deleteRecipe"];
        options?: never;
        head?: never;
        /** @description Atualiza somente os campos informados da receita do proprietário. */
        patch: operations["updateRecipe"];
        trace?: never;
    };
    "/api/v1/recipes/categories": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Lista as categorias de receitas. */
        get: operations["recipeCategories"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/recipes/meal-types": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Lista os tipos de refeição. */
        get: operations["recipeMealTypes"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/recipes/{recipe}/ingredients": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Lista ingredientes da receita pública. */
        get: operations["readRecipeIngredients"];
        /** @description Substitui a coleção de ingredientes da receita do proprietário. Uma lista vazia limpa a coleção. */
        put: operations["replaceRecipeIngredients"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/recipes/{recipe}/instructions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Lista instruções da receita pública. */
        get: operations["readRecipeInstructions"];
        /** @description Substitui a coleção de instruções da receita do proprietário. Uma lista vazia limpa a coleção. */
        put: operations["replaceRecipeInstructions"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/recipes/{recipe}/tags": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** @description Lista tags da receita pública. */
        get: operations["readRecipeTags"];
        /** @description Substitui a coleção de tags da receita do proprietário. Uma lista vazia limpa a coleção. */
        put: operations["replaceRecipeTags"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        Author: {
            /** Format: int64 */
            id: number;
            name: string;
            username: string;
        };
        Recipe: {
            /** Format: int64 */
            id: number;
            author: components["schemas"]["Author"];
            title: string;
            /** @description Até 65.535 bytes em UTF-8. */
            description: string;
            cooking_time_seconds: number;
            /** @enum {string} */
            category: "diabetic" | "low-carb" | "heart-healthy" | "low-calorie" | "low-cholesterol" | "low-fat" | "weight-loss" | "high-fiber" | "keto" | "gluten-free" | "healthy" | "vegan" | "vegetarian" | "fitness" | "dairy-free" | "healthy-fried" | "vegetable" | "quick-and-easy" | "other";
            /** @enum {string} */
            meal_type: "breakfast" | "brunch" | "dessert" | "dinner" | "lunch" | "other";
            yields: string;
            cost: number;
            complexity: number;
            youtube_video_url: string | null;
            notes: string | null;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            updated_at: string;
        };
        RecipeDetail: {
            /** Format: int64 */
            id: number;
            author: components["schemas"]["Author"];
            title: string;
            /** @description Até 65.535 bytes em UTF-8. */
            description: string;
            cooking_time_seconds: number;
            /** @enum {string} */
            category: "diabetic" | "low-carb" | "heart-healthy" | "low-calorie" | "low-cholesterol" | "low-fat" | "weight-loss" | "high-fiber" | "keto" | "gluten-free" | "healthy" | "vegan" | "vegetarian" | "fitness" | "dairy-free" | "healthy-fried" | "vegetable" | "quick-and-easy" | "other";
            /** @enum {string} */
            meal_type: "breakfast" | "brunch" | "dessert" | "dinner" | "lunch" | "other";
            yields: string;
            cost: number;
            complexity: number;
            youtube_video_url: string | null;
            notes: string | null;
            /** Format: date-time */
            created_at: string;
            /** Format: date-time */
            updated_at: string;
            ingredients: components["schemas"]["Ingredient"][];
            instructions: components["schemas"]["Instruction"][];
            tags: string[];
        };
        RecipeCreate: {
            title: string;
            /** @description Até 65.535 bytes em UTF-8. */
            description: string;
            cooking_time_seconds: number;
            /** @enum {string} */
            category: "diabetic" | "low-carb" | "heart-healthy" | "low-calorie" | "low-cholesterol" | "low-fat" | "weight-loss" | "high-fiber" | "keto" | "gluten-free" | "healthy" | "vegan" | "vegetarian" | "fitness" | "dairy-free" | "healthy-fried" | "vegetable" | "quick-and-easy" | "other";
            /** @enum {string} */
            meal_type: "breakfast" | "brunch" | "dessert" | "dinner" | "lunch" | "other";
            yields: string | number;
            cost: number;
            complexity: number;
            youtube_video_url?: string | null;
            notes?: string | null;
        };
        RecipePatch: {
            title?: string;
            /** @description Até 65.535 bytes em UTF-8. */
            description?: string;
            cooking_time_seconds?: number;
            /** @enum {string} */
            category?: "diabetic" | "low-carb" | "heart-healthy" | "low-calorie" | "low-cholesterol" | "low-fat" | "weight-loss" | "high-fiber" | "keto" | "gluten-free" | "healthy" | "vegan" | "vegetarian" | "fitness" | "dairy-free" | "healthy-fried" | "vegetable" | "quick-and-easy" | "other";
            /** @enum {string} */
            meal_type?: "breakfast" | "brunch" | "dessert" | "dinner" | "lunch" | "other";
            yields?: string | number;
            cost?: number;
            complexity?: number;
            youtube_video_url?: string | null;
            notes?: string | null;
        };
        Ingredient: {
            position: number;
            measure: string;
            /** @description Até 65.535 bytes em UTF-8. */
            description: string;
        };
        Instruction: {
            position: number;
            /** @description Até 65.535 bytes em UTF-8. */
            description: string;
        };
        ReplaceIngredients: {
            ingredients: {
                measure: string;
                /** @description Até 65.535 bytes em UTF-8. */
                description: string;
            }[];
        };
        ReplaceInstructions: {
            instructions: {
                /** @description Até 65.535 bytes em UTF-8. */
                description: string;
            }[];
        };
        ReplaceTags: {
            tags: string[];
        };
        Page: {
            page: number;
            per_page: number;
            has_more: boolean;
        };
        Problem: {
            type: string;
            title: string;
            status: number;
            code: string;
            correlation_id: string;
            errors?: {
                [key: string]: string[];
            };
        };
    };
    responses: {
        /** @description Problem Details com dados de entrada omitidos. */
        Problem: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/problem+json": components["schemas"]["Problem"];
            };
        };
        /** @description Problem Details com dados de entrada omitidos. */
        RateLimited: {
            headers: {
                /** @description Segundos até a próxima tentativa. */
                "Retry-After"?: number;
                [name: string]: unknown;
            };
            content: {
                "application/problem+json": components["schemas"]["Problem"];
            };
        };
    };
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    browseRecipes: {
        parameters: {
            query?: {
                page?: number;
                per_page?: number;
                sort?: "-created_at" | "created_at" | "title" | "-title";
                q?: string;
                category?: "diabetic" | "low-carb" | "heart-healthy" | "low-calorie" | "low-cholesterol" | "low-fat" | "weight-loss" | "high-fiber" | "keto" | "gluten-free" | "healthy" | "vegan" | "vegetarian" | "fitness" | "dairy-free" | "healthy-fried" | "vegetable" | "quick-and-easy" | "other";
                meal_type?: "breakfast" | "brunch" | "dessert" | "dinner" | "lunch" | "other";
                author_id?: number;
                tag?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Recipe"][];
                        meta: components["schemas"]["Page"];
                    };
                };
            };
            403: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["Problem"];
        };
    };
    createRecipe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RecipeCreate"];
            };
        };
        responses: {
            /** @description Operação concluída. */
            201: {
                headers: {
                    /** @description Caminho da receita criada. */
                    Location?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Recipe"];
                    };
                };
            };
            400: components["responses"]["Problem"];
            401: components["responses"]["Problem"];
            403: components["responses"]["Problem"];
            415: components["responses"]["Problem"];
            419: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["Problem"];
        };
    };
    readRecipe: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identificador decimal positivo, sem zeros à esquerda. */
                recipe: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["RecipeDetail"];
                    };
                };
            };
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["Problem"];
        };
    };
    deleteRecipe: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identificador decimal positivo, sem zeros à esquerda. */
                recipe: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Exclusão idempotente concluída. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["Problem"];
            401: components["responses"]["Problem"];
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
            415: components["responses"]["Problem"];
            419: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["Problem"];
        };
    };
    updateRecipe: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identificador decimal positivo, sem zeros à esquerda. */
                recipe: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RecipePatch"];
            };
        };
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Recipe"];
                    };
                };
            };
            400: components["responses"]["Problem"];
            401: components["responses"]["Problem"];
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
            415: components["responses"]["Problem"];
            419: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["Problem"];
        };
    };
    recipeCategories: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: ("diabetic" | "low-carb" | "heart-healthy" | "low-calorie" | "low-cholesterol" | "low-fat" | "weight-loss" | "high-fiber" | "keto" | "gluten-free" | "healthy" | "vegan" | "vegetarian" | "fitness" | "dairy-free" | "healthy-fried" | "vegetable" | "quick-and-easy" | "other")[];
                    };
                };
            };
            403: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["Problem"];
        };
    };
    recipeMealTypes: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: ("breakfast" | "brunch" | "dessert" | "dinner" | "lunch" | "other")[];
                    };
                };
            };
            403: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["Problem"];
        };
    };
    readRecipeIngredients: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identificador decimal positivo, sem zeros à esquerda. */
                recipe: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Ingredient"][];
                    };
                };
            };
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["Problem"];
        };
    };
    replaceRecipeIngredients: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identificador decimal positivo, sem zeros à esquerda. */
                recipe: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReplaceIngredients"];
            };
        };
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Ingredient"][];
                    };
                };
            };
            400: components["responses"]["Problem"];
            401: components["responses"]["Problem"];
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
            415: components["responses"]["Problem"];
            419: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["Problem"];
        };
    };
    readRecipeInstructions: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identificador decimal positivo, sem zeros à esquerda. */
                recipe: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Instruction"][];
                    };
                };
            };
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["Problem"];
        };
    };
    replaceRecipeInstructions: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identificador decimal positivo, sem zeros à esquerda. */
                recipe: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReplaceInstructions"];
            };
        };
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["Instruction"][];
                    };
                };
            };
            400: components["responses"]["Problem"];
            401: components["responses"]["Problem"];
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
            415: components["responses"]["Problem"];
            419: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["Problem"];
        };
    };
    readRecipeTags: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identificador decimal positivo, sem zeros à esquerda. */
                recipe: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: string[];
                    };
                };
            };
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["Problem"];
        };
    };
    replaceRecipeTags: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identificador decimal positivo, sem zeros à esquerda. */
                recipe: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReplaceTags"];
            };
        };
        responses: {
            /** @description Operação concluída. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: string[];
                    };
                };
            };
            400: components["responses"]["Problem"];
            401: components["responses"]["Problem"];
            403: components["responses"]["Problem"];
            404: components["responses"]["Problem"];
            415: components["responses"]["Problem"];
            419: components["responses"]["Problem"];
            422: components["responses"]["Problem"];
            429: components["responses"]["RateLimited"];
            503: components["responses"]["Problem"];
        };
    };
}
