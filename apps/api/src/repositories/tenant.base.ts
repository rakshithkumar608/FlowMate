import { Collection, Db, Document, Filter, ObjectId } from "mongodb";

export interface TenantDocument extends Document {
  _id: ObjectId;
  workspaceId: ObjectId;
}

export abstract class TenantRepository<T extends TenantDocument> {
  protected readonly col: Collection<T>;

  constructor(db: Db, collectionName: string) {
    this.col = db.collection<T>(collectionName);
  }

  protected assertWorkspaceId(workspaceId: ObjectId | undefined | null): ObjectId {
    if (!(workspaceId instanceof ObjectId)) {
      throw new Error(`TenantRepository(${this.col.collectionName}): valid workspaceId is required`);
    }
    return workspaceId;
  }

  protected scopedFilter(workspaceId: ObjectId, extra?: Filter<T>): Filter<T> {
    const validWsId = this.assertWorkspaceId(workspaceId);
    return {
      ...(extra ?? {}), workspaceId: validWsId
    } as Filter<T>;
  }
}