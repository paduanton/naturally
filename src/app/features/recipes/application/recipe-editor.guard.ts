import type { CanDeactivateFn } from '@angular/router';
import type { RecipeEditorPage } from '../presentation/recipe-editor.page';

export const recipeEditorGuard: CanDeactivateFn<RecipeEditorPage> = (page) =>
  !page.hasUnsavedChanges() || window.confirm('Há alterações não salvas. Deseja sair desta página?');
