import { DOC_ARTICLES } from '@/features/public/docs-content';
import { DocsShell } from '@/features/public/docs-shell';

export default function DocsIndexPage() {
  return <DocsShell article={DOC_ARTICLES[0]!} />;
}
