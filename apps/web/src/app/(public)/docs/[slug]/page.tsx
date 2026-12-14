import { notFound } from 'next/navigation';
import { DOC_ARTICLES } from '@/features/public/docs-content';
import { DocsShell } from '@/features/public/docs-shell';

export function generateStaticParams() {
  return DOC_ARTICLES.map((article) => ({ slug: article.slug }));
}

export default async function DocArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = DOC_ARTICLES.find((a) => a.slug === slug);
  if (!article) notFound();
  return <DocsShell article={article} />;
}
