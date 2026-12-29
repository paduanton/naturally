import { CanMatchFn, Routes } from '@angular/router';
import { inject } from '@angular/core';
import { RECIPES_ONLY } from './core/runtime-config';
import { sessionGuard } from './features/identity/application/session-guard';
import { recipeEditorGuard } from './features/recipes/application/recipe-editor.guard';

// Match Recipes/Http/routes.php before numeric conversion can change the requested id.
const validRecipeId: CanMatchFn = (_, segments) => {
  const id = segments[1].path;
  return /^[1-9][0-9]*$/.test(id) && Number.isSafeInteger(Number(id));
};

const integratedContent: CanMatchFn = () => !inject(RECIPES_ONLY);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'recipes' },
  { path: 'login', redirectTo: 'auth/login' },
  {
    path: 'auth/email-verification',
    title: 'Confirmar e-mail · Naturally',
    loadComponent: () =>
      import('./features/identity/presentation/email-verification.page').then((m) => m.EmailVerificationPage),
  },
  {
    path: 'auth/login',
    title: 'Entrar · Naturally',
    loadComponent: () => import('./features/identity/presentation/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'auth/register',
    title: 'Criar conta · Naturally',
    loadComponent: () => import('./features/identity/presentation/register.page').then((m) => m.RegisterPage),
  },
  {
    path: 'account',
    title: 'Minha conta · Naturally',
    canActivate: [sessionGuard],
    loadComponent: () => import('./features/identity/presentation/account.page').then((m) => m.AccountPage),
  },
  {
    path: 'auth/forgot-password',
    title: 'Recuperar acesso · Naturally',
    data: { mode: 'request' },
    loadComponent: () => import('./features/identity/presentation/recovery.page').then((m) => m.RecoveryPage),
  },
  {
    path: 'auth/reset-password',
    title: 'Nova senha · Naturally',
    data: { mode: 'reset' },
    loadComponent: () => import('./features/identity/presentation/recovery.page').then((m) => m.RecoveryPage),
  },
  {
    path: 'auth/restore-account',
    title: 'Restaurar conta · Naturally',
    data: { mode: 'restore' },
    loadComponent: () => import('./features/identity/presentation/recovery.page').then((m) => m.RecoveryPage),
  },
  {
    path: 'auth/complete',
    title: 'Concluir acesso · Naturally',
    data: { mode: 'complete' },
    loadComponent: () =>
      import('./features/identity/presentation/social-completion.page').then((m) => m.SocialCompletionPage),
  },
  {
    path: 'auth/social/complete',
    title: 'Concluir cadastro · Naturally',
    data: { mode: 'registration' },
    loadComponent: () =>
      import('./features/identity/presentation/social-completion.page').then((m) => m.SocialCompletionPage),
  },
  {
    path: 'auth/social/verify-email',
    title: 'Confirmar e-mail · Naturally',
    data: { mode: 'verify-email' },
    loadComponent: () =>
      import('./features/identity/presentation/social-completion.page').then((m) => m.SocialCompletionPage),
  },
  {
    path: 'settings/security',
    title: 'Segurança · Naturally',
    canActivate: [sessionGuard],
    loadComponent: () => import('./features/identity/presentation/security.page').then((m) => m.SecurityPage),
  },
  {
    path: 'settings/profile',
    title: 'Perfil · Naturally',
    canActivate: [sessionGuard],
    loadComponent: () =>
      import('./features/identity/presentation/profile-settings.page').then((m) => m.ProfileSettingsPage),
  },
  {
    path: 'recipes',
    title: 'Receitas · Naturally',
    loadComponent: () =>
      import('./features/recipes/presentation/recipe-directory.page').then((m) => m.RecipeDirectoryPage),
  },
  {
    path: 'recipes/new',
    title: 'Compartilhar receita · Naturally',
    canActivate: [sessionGuard],
    canDeactivate: [recipeEditorGuard],
    loadComponent: () =>
      import('./features/recipes/presentation/recipe-editor.page').then((m) => m.RecipeEditorPage),
  },
  {
    path: 'recipes/:id/edit',
    canMatch: [validRecipeId],
    title: 'Editar receita · Naturally',
    canActivate: [sessionGuard],
    canDeactivate: [recipeEditorGuard],
    loadComponent: () =>
      import('./features/recipes/presentation/recipe-editor.page').then((m) => m.RecipeEditorPage),
  },
  {
    path: 'recipes/:id',
    canMatch: [validRecipeId],
    title: 'Receita · Naturally',
    loadComponent: () =>
      import('./features/recipes/presentation/recipe-detail.page').then((m) => m.RecipeDetailPage),
  },
  {
    path: 'people',
    title: 'Comunidade · Naturally',
    canActivate: [sessionGuard],
    loadComponent: () => import('./features/community/presentation/people.page').then((m) => m.PeoplePage),
  },
  {
    path: 'people/:username',
    title: 'Cozinha da comunidade · Naturally',
    loadComponent: () => import('./features/community/presentation/people.page').then((m) => m.PeoplePage),
  },
  {
    path: 'favorites',
    canMatch: [integratedContent],
    title: 'Favoritos · Naturally',
    canActivate: [sessionGuard],
    loadComponent: () =>
      import('./features/community/presentation/collections.page').then((m) => m.CollectionsPage),
  },
  {
    path: 'rankings/:ranking',
    canMatch: [integratedContent],
    title: 'Receitas da comunidade · Naturally',
    loadComponent: () =>
      import('./features/community/presentation/collections.page').then((m) => m.CollectionsPage),
  },
  {
    path: 'reports',
    canMatch: [integratedContent],
    title: 'Fale conosco · Naturally',
    loadComponent: () => import('./features/community/presentation/report.page').then((m) => m.ReportPage),
  },
  {
    path: '**',
    title: 'Página não encontrada · Naturally',
    loadComponent: () => import('./shared/ui/pages/not-found.page').then((m) => m.NotFoundPage),
  },
];
