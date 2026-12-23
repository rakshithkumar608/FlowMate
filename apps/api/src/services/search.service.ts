import { SearchResultsDto } from "@flowmate/contracts";
import { Db, ObjectId } from "mongodb";

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class SearchService {
  constructor(private readonly db: Db) { }

  async searchWorkspace(
    workspaceId: ObjectId,
    workspaceSlug: string,
    rawQuery: string,
  ): Promise<SearchResultsDto> {
    const query = rawQuery.trim();
    if (!query) {
      return {
        workflows: [],
        executions: [],
        templates: []
      };
    }

    const pattern = new RegExp(escapeRegex(query), 'i');

    const [workflows, executions, templates] = await Promise.all([
      this.db
        .collection<{ _id: ObjectId; name?: string; status?: string }>('workflows')
        .find({ workspaceId, deletedAt: null, name: pattern })
        .limit(5)
        .toArray(),
      this.db
        .collection<{ _id: ObjectId; workflowName?: string; status?: string }>('executions')
        .find({ workspaceId, workflowName: pattern })
        .limit(5)
        .toArray(),
      this.db
        .collection<{ _id: ObjectId; name?: string; category?: string }>('templates')
        .find({ isPublic: true, name: pattern })
        .limit(5)
        .toArray(),
    ]);

    return {
      workflows: workflows.map((w) => ({
        id: w._id.toHexString(),
        title: w.name ?? 'Untitled workflow',
        subtitle: w.status ?? 'draft',
        href: `/w/${workspaceSlug}/workflows/${w._id.toHexString()}`,
      })),

      executions: executions.map((e) => ({
        id: e._id.toHexString(),
        title: e.workflowName ?? 'Execution',
        subtitle: e.status ?? 'queued',
        href: `/w/${workspaceSlug}/executions/${e._id.toHexString()}`,
      })),
      templates: templates.map((t) => ({
        id: t._id.toHexString(),
        title: t.name ?? 'Template',
        subtitle: t.category ?? 'General',
        href: `/w/${workspaceSlug}/templates`,
      })),
    };
  }
}