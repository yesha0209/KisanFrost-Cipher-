/**
 * Storage abstraction. DynamoDB in AWS, in-memory for tests and `npm run local`.
 *
 * Single-table design (compatible with the original KisanFrost-Cipher keys):
 *   SUB#<id>          / PROFILE            subscriber (GSI1 = EMAIL#hash, GSI2 = STATE#x#DIST#y / CROP#c#id)
 *   SUB#<id>          / ALERT#<istDate>    one alert per subscriber per day (dedupe marker)
 *   SNAP#<ST>#<DIST>  / LATEST             latest cached forecast for a district
 *   PRED#<ST>#<D>#<c> / <istDate>          a logged prediction (GSI3 PENDING -> DONE)
 *   STATS#TRACK       / TOTAL              running track-record counters
 */
export type Item = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export type IndexName = "GSI1" | "GSI2" | "GSI3";

export interface Store {
  get(pk: string, sk: string): Promise<Item | undefined>;
  /** Returns false when ifNotExists was set and the item already existed. */
  put(item: Item, opts?: { ifNotExists?: boolean }): Promise<boolean>;
  update(pk: string, sk: string, set: Item, remove?: string[]): Promise<void>;
  delete(pk: string, sk: string): Promise<void>;
  /** Atomic counters. */
  add(pk: string, sk: string, counters: Record<string, number>): Promise<void>;
  query(q: { index?: IndexName; pk: string; skPrefix?: string; desc?: boolean; limit?: number }): Promise<Item[]>;
  batchGet(keys: { pk: string; sk: string }[]): Promise<Item[]>;
}

// ───────────────────────────── in-memory ─────────────────────────────
export class MemoryStore implements Store {
  items = new Map<string, Item>();
  private k = (pk: string, sk: string) => `${pk}\u0000${sk}`;

  async get(pk: string, sk: string) { const v = this.items.get(this.k(pk, sk)); return v ? structuredClone(v) : undefined; }
  async put(item: Item, opts?: { ifNotExists?: boolean }) {
    const key = this.k(item.PK, item.SK);
    if (opts?.ifNotExists && this.items.has(key)) return false;
    this.items.set(key, structuredClone(item));
    return true;
  }
  async delete(pk: string, sk: string) { this.items.delete(this.k(pk, sk)); }
  async update(pk: string, sk: string, set: Item, remove: string[] = []) {
    const cur = this.items.get(this.k(pk, sk));
    if (!cur) throw new Error("ITEM_NOT_FOUND");
    Object.assign(cur, structuredClone(set));
    for (const r of remove) delete cur[r];
  }
  async add(pk: string, sk: string, counters: Record<string, number>) {
    const key = this.k(pk, sk);
    const cur = this.items.get(key) ?? { PK: pk, SK: sk };
    for (const [n, v] of Object.entries(counters)) cur[n] = (cur[n] ?? 0) + v;
    this.items.set(key, cur);
  }
  async query({ index, pk, skPrefix, desc, limit }: Parameters<Store["query"]>[0]) {
    const pkAttr = index ? `${index}PK` : "PK", skAttr = index ? `${index}SK` : "SK";
    let rows = [...this.items.values()].filter(
      (i) => i[pkAttr] === pk && (!skPrefix || String(i[skAttr] ?? "").startsWith(skPrefix)),
    );
    rows.sort((a, b) => String(a[skAttr]).localeCompare(String(b[skAttr])));
    if (desc) rows.reverse();
    if (limit) rows = rows.slice(0, limit);
    return rows.map((r) => structuredClone(r));
  }
  async batchGet(keys: { pk: string; sk: string }[]) {
    return keys.map((k) => this.items.get(this.k(k.pk, k.sk))).filter(Boolean).map((v) => structuredClone(v!));
  }
}

// ───────────────────────────── DynamoDB ─────────────────────────────
class DynamoStore implements Store {
  private doc: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  private cmds: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  constructor(private table: string, private region: string) {}

  private async init() {
    if (this.doc) return;
    const { DynamoDBClient } = await import("@aws-sdk/client-dynamodb");
    this.cmds = await import("@aws-sdk/lib-dynamodb");
    this.doc = this.cmds.DynamoDBDocumentClient.from(new DynamoDBClient({ region: this.region }), {
      marshallOptions: { removeUndefinedValues: true },
    });
  }
  async get(pk: string, sk: string) {
    await this.init();
    const r = await this.doc.send(new this.cmds.GetCommand({ TableName: this.table, Key: { PK: pk, SK: sk } }));
    return r.Item as Item | undefined;
  }
  async put(item: Item, opts?: { ifNotExists?: boolean }) {
    await this.init();
    try {
      await this.doc.send(new this.cmds.PutCommand({
        TableName: this.table, Item: item,
        ...(opts?.ifNotExists ? { ConditionExpression: "attribute_not_exists(PK)" } : {}),
      }));
      return true;
    } catch (e) {
      if ((e as { name?: string }).name === "ConditionalCheckFailedException") return false;
      throw e;
    }
  }
  async delete(pk: string, sk: string) {
    await this.init();
    await this.doc.send(new this.cmds.DeleteCommand({ TableName: this.table, Key: { PK: pk, SK: sk } }));
  }
  async update(pk: string, sk: string, set: Item, remove: string[] = []) {
    await this.init();
    const names: Record<string, string> = {}, values: Record<string, unknown> = {};
    const sets = Object.entries(set).map(([k, v], i) => { names[`#s${i}`] = k; values[`:s${i}`] = v; return `#s${i} = :s${i}`; });
    const rems = remove.map((k, i) => { names[`#r${i}`] = k; return `#r${i}`; });
    const expr = [sets.length ? `SET ${sets.join(", ")}` : "", rems.length ? `REMOVE ${rems.join(", ")}` : ""].filter(Boolean).join(" ");
    await this.doc.send(new this.cmds.UpdateCommand({
      TableName: this.table, Key: { PK: pk, SK: sk }, UpdateExpression: expr,
      ExpressionAttributeNames: names,
      ...(Object.keys(values).length ? { ExpressionAttributeValues: values } : {}),
      ConditionExpression: "attribute_exists(PK)",
    }));
  }
  async add(pk: string, sk: string, counters: Record<string, number>) {
    await this.init();
    const names: Record<string, string> = {}, values: Record<string, number> = {};
    const parts = Object.entries(counters).map(([k, v], i) => { names[`#c${i}`] = k; values[`:c${i}`] = v; return `#c${i} :c${i}`; });
    await this.doc.send(new this.cmds.UpdateCommand({
      TableName: this.table, Key: { PK: pk, SK: sk }, UpdateExpression: `ADD ${parts.join(", ")}`,
      ExpressionAttributeNames: names, ExpressionAttributeValues: values,
    }));
  }
  async query({ index, pk, skPrefix, desc, limit }: Parameters<Store["query"]>[0]) {
    await this.init();
    const pkAttr = index ? `${index}PK` : "PK", skAttr = index ? `${index}SK` : "SK";
    const out: Item[] = [];
    let start: Item | undefined;
    do {
      const r = await this.doc.send(new this.cmds.QueryCommand({
        TableName: this.table, ...(index ? { IndexName: index } : {}),
        KeyConditionExpression: skPrefix ? "#p = :p AND begins_with(#s, :s)" : "#p = :p",
        ExpressionAttributeNames: skPrefix ? { "#p": pkAttr, "#s": skAttr } : { "#p": pkAttr },
        ExpressionAttributeValues: skPrefix ? { ":p": pk, ":s": skPrefix } : { ":p": pk },
        ScanIndexForward: !desc, ExclusiveStartKey: start,
        ...(limit ? { Limit: limit - out.length } : {}),
      }));
      out.push(...(r.Items ?? []));
      start = r.LastEvaluatedKey;
    } while (start && (!limit || out.length < limit));
    return out;
  }
  async batchGet(keys: { pk: string; sk: string }[]) {
    await this.init();
    const out: Item[] = [];
    for (let i = 0; i < keys.length; i += 100) {
      let req: Record<string, { Keys: Item[] }> | undefined = {
        [this.table]: { Keys: keys.slice(i, i + 100).map((k) => ({ PK: k.pk, SK: k.sk })) },
      };
      for (let tries = 0; req && Object.keys(req).length && tries < 4; tries++) {
        const r: { Responses?: Record<string, Item[]>; UnprocessedKeys?: typeof req } =
          await this.doc.send(new this.cmds.BatchGetCommand({ RequestItems: req }));
        out.push(...(r.Responses?.[this.table] ?? []));
        req = r.UnprocessedKeys;
      }
    }
    return out;
  }
}

let singleton: Store | undefined;
export function getStore(): Store {
  if (singleton) return singleton;
  singleton = process.env.STORE === "memory"
    ? new MemoryStore()
    : new DynamoStore(process.env.TABLE_NAME ?? "kisanfrost", process.env.AWS_REGION ?? "ap-south-1");
  return singleton;
}
export function setStore(s: Store) { singleton = s; }
