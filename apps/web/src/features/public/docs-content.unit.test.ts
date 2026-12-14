import { describe, expect, it } from 'vitest';
import { DOC_ARTICLES, searchDocArticles } from './docs-content';

describe('docs search helper', () => {
  it('returns all articles when query is empty', () => {
    expect(searchDocArticles('')).toHaveLength(DOC_ARTICLES.length);
  });

  it('filters articles accurately and excludes unimplemented CLI claims', () => {
    const matches = searchDocArticles('webhook');
    expect(matches.length).toBeGreaterThan(0);
    expect(JSON.stringify(DOC_ARTICLES)).not.toContain('flowmate-cli');
  });
});
