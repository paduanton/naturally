import { list, positiveId, record, text } from '../../recipes/domain/recipe';
export interface Person {
  id: number;
  name: string;
  username: string;
}
export interface Comment {
  id: number;
  author_id: number;
  parent_id: number | null;
  description: string;
  created_at: string;
}
export interface Rating {
  id: number;
  author_id: number;
  value: number;
  made_it: boolean | null;
  description: string | null;
}
export interface CommunityPage<T> {
  data: T[];
  page: number;
  per_page: number;
}
export interface CommentsPage {
  data: Comment[];
  meta: { page: number; per_page: number; has_more: boolean };
}
export interface PeoplePage {
  data: Person[];
  meta: { page: number; per_page: number; has_more: boolean };
}
export interface ReportInput {
  title: string;
  description: string;
  category: string;
  reporter_name?: string;
  email?: string;
}
export const reportCategories: Record<string, string> = {
  bug: 'Problema técnico',
  suggestion: 'Sugestão',
  idea: 'Ideia',
  partnership: 'Parceria',
  application_improvement: 'Melhoria da aplicação',
  other: 'Outro assunto',
};
export function parsePerson(value: unknown): Person {
  const v = record(value);
  return { id: positiveId(v['id']), name: text(v['name']), username: text(v['username']) };
}
export function parseComment(value: unknown): Comment {
  const v = record(value);
  return {
    id: positiveId(v['id']),
    author_id: positiveId(v['author_id']),
    parent_id: v['parent_id'] === null ? null : positiveId(v['parent_id']),
    description: text(v['description']),
    created_at: text(v['created_at']),
  };
}
export function parseRating(value: unknown): Rating {
  const v = record(value);
  if (
    !Number.isInteger(v['value']) ||
    Number(v['value']) < 1 ||
    Number(v['value']) > 5 ||
    !(v['made_it'] === null || typeof v['made_it'] === 'boolean')
  )
    throw new Error('Avaliação inválida.');
  return {
    id: positiveId(v['id']),
    author_id: positiveId(v['author_id']),
    value: Number(v['value']),
    made_it: v['made_it'],
    description: v['description'] === null ? null : text(v['description']),
  };
}
export function parseCommunityPage<T>(value: unknown, parser: (item: unknown) => T): CommunityPage<T> {
  const v = record(value);
  return { data: list(v['data'], parser), page: positiveId(v['page']), per_page: positiveId(v['per_page']) };
}
export function parsePeoplePage(value: unknown): PeoplePage {
  const v = record(value),
    meta = record(v['meta']);
  if (typeof meta['has_more'] !== 'boolean') throw new Error('Paginação inválida.');
  return {
    data: list(v['data'], parsePerson),
    meta: {
      page: positiveId(meta['page']),
      per_page: positiveId(meta['per_page']),
      has_more: meta['has_more'],
    },
  };
}
export function parseComments(value: unknown): CommentsPage {
  const v = record(value),
    meta = record(v['meta']);
  if (typeof meta['has_more'] !== 'boolean') throw new Error('Paginação inválida.');
  return {
    data: list(v['data'], parseComment),
    meta: {
      page: positiveId(meta['page']),
      per_page: positiveId(meta['per_page']),
      has_more: meta['has_more'],
    },
  };
}
