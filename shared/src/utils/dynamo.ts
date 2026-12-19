/**
 * DynamoDB single-table access helpers for KisanFrost.
 * Table name: kisanfrost
 * All PK/SK key patterns are defined here as constants.
 */

import {
  DynamoDBClient,
  type TransactWriteItem,
} from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  TransactWriteCommand,
  type QueryCommandInput,
} from "@aws-sdk/lib-dynamodb";

const REGION = process.env.AWS_REGION ?? "ap-southeast-2";
const TABLE = process.env.DYNAMODB_TABLE ?? "kisanfrost";

const raw = new DynamoDBClient({ region: REGION });
export const ddb = DynamoDBDocumentClient.from(raw, {
  marshallOptions: { removeUndefinedValues: true },
});

// ─── Key Patterns ─────────────────────────────────────────────────────────────

export const Keys = {
  subscriber: (id: string) => ({ PK: `SUB#${id}`, SK: "PROFILE" }),
  consent: (id: string, ts: string) => ({
    PK: `SUB#${id}`,
    SK: `CONSENT#${ts}`,
  }),
  field: (subId: string, fieldId: string) => ({
    PK: `SUB#${subId}`,
    SK: `FIELD#${fieldId}`,
  }),
  alert: (subId: string, date: string) => ({
    PK: `SUB#${subId}`,
    SK: `ALERT#${date}`,
  }),
  riskSnapshot: (state: string, district: string, date: string, crop: string) => ({
    PK: `LOC#${state}#${district}`,
    SK: `DATE#${date}#CROP#${crop}`,
  }),
  weatherCache: (state: string, district: string, ts: string) => ({
    PK: `LOC#${state}#${district}`,
    SK: `FORECAST#${ts}`,
  }),
  guidance: (crop: string, state: string, version: number) => ({
    PK: `GUIDE#${crop}#${state}`,
    SK: `VERSION#${String(version).padStart(6, "0")}`,
  }),
  reference: (type: string, id: string) => ({
    PK: `REF#${type}`,
    SK: id,
  }),
  audit: (yyyyMm: string, ts: string, id: string) => ({
    PK: `AUDIT#${yyyyMm}`,
    SK: `${ts}#${id}`,
  }),
  advisoryCache: (crop: string, state: string, risk: string, lang: string, ver: number) => ({
    PK: `ADVISORY#${crop}#${state}#${risk}`,
    SK: `LANG#${lang}#VER#${ver}`,
  }),
  otpAttempt: (emailHash: string) => ({
    PK: `OTP#${emailHash}`,
    SK: "ATTEMPT",
  }),
};

// ─── GSI Key Helpers ─────────────────────────────────────────────────────────

export const GsiKeys = {
  // GSI1: lookup subscriber by email hash
  subscriberByEmail: (emailHash: string) => ({
    GSI1PK: `EMAIL#${emailHash}`,
    GSI1SK: "PROFILE",
  }),
  // GSI2: list subscribers by location + crop for fan-out
  subscriberByLocationCrop: (state: string, district: string, crop: string) => ({
    GSI2PK: `STATE#${state}#DIST#${district}`,
    GSI2SK: `CROP#${crop}`,
  }),
};

// ─── Generic Helpers ─────────────────────────────────────────────────────────

export async function getItem<T>(
  key: Record<string, string>
): Promise<T | undefined> {
  const result = await ddb.send(
    new GetCommand({ TableName: TABLE, Key: key })
  );
  return result.Item as T | undefined;
}

export async function putItem(item: Record<string, unknown>): Promise<void> {
  await ddb.send(new PutCommand({ TableName: TABLE, Item: item }));
}

export async function updateItem(
  key: Record<string, string>,
  expression: string,
  names: Record<string, string>,
  values: Record<string, unknown>
): Promise<void> {
  await ddb.send(
    new UpdateCommand({
      TableName: TABLE,
      Key: key,
      UpdateExpression: expression,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
    })
  );
}

export async function deleteItem(key: Record<string, string>): Promise<void> {
  await ddb.send(new DeleteCommand({ TableName: TABLE, Key: key }));
}

export async function queryItems<T>(
  input: Omit<QueryCommandInput, "TableName">
): Promise<{ items: T[]; nextToken?: string }> {
  const result = await ddb.send(
    new QueryCommand({ TableName: TABLE, ...input })
  );
  return {
    items: (result.Items ?? []) as T[],
    nextToken: result.LastEvaluatedKey
      ? Buffer.from(JSON.stringify(result.LastEvaluatedKey)).toString("base64")
      : undefined,
  };
}

export async function transactWrite(items: TransactWriteItem[]): Promise<void> {
  await ddb.send(
    new TransactWriteCommand({ TransactItems: items })
  );
}

export function ttlFromDays(days: number): number {
  return Math.floor(Date.now() / 1000) + days * 86400;
}
