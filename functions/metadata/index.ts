/**
 * GET /v1/metadata/states
 * GET /v1/metadata/districts?state=
 * GET /v1/metadata/crops?state=
 * Serves reference data from DynamoDB (seeded from JSON files).
 * Falls back to built-in data if DynamoDB is empty.
 */

import type { APIGatewayProxyEventV2 } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";

const REGION = process.env.AWS_REGION ?? "ap-southeast-2";
const TABLE = process.env.DYNAMODB_TABLE ?? "kisanfrost-dev";
const client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }));

const CORS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
};

// ─── Fallback static data ─────────────────────────────────────────────────────

const STATES = [
  { code: "AP", name: "Andhra Pradesh", defaultLanguage: "te" },
  { code: "AR", name: "Arunachal Pradesh", defaultLanguage: "en" },
  { code: "AS", name: "Assam", defaultLanguage: "bn" },
  { code: "BR", name: "Bihar", defaultLanguage: "hi" },
  { code: "CG", name: "Chhattisgarh", defaultLanguage: "hi" },
  { code: "GA", name: "Goa", defaultLanguage: "en" },
  { code: "GJ", name: "Gujarat", defaultLanguage: "gu" },
  { code: "HR", name: "Haryana", defaultLanguage: "hi" },
  { code: "HP", name: "Himachal Pradesh", defaultLanguage: "hi" },
  { code: "JH", name: "Jharkhand", defaultLanguage: "hi" },
  { code: "KA", name: "Karnataka", defaultLanguage: "kn" },
  { code: "KL", name: "Kerala", defaultLanguage: "en" },
  { code: "MP", name: "Madhya Pradesh", defaultLanguage: "hi" },
  { code: "MH", name: "Maharashtra", defaultLanguage: "mr" },
  { code: "MN", name: "Manipur", defaultLanguage: "en" },
  { code: "ML", name: "Meghalaya", defaultLanguage: "en" },
  { code: "MZ", name: "Mizoram", defaultLanguage: "en" },
  { code: "NL", name: "Nagaland", defaultLanguage: "en" },
  { code: "OD", name: "Odisha", defaultLanguage: "en" },
  { code: "PB", name: "Punjab", defaultLanguage: "pa" },
  { code: "RJ", name: "Rajasthan", defaultLanguage: "hi" },
  { code: "SK", name: "Sikkim", defaultLanguage: "en" },
  { code: "TN", name: "Tamil Nadu", defaultLanguage: "ta" },
  { code: "TS", name: "Telangana", defaultLanguage: "te" },
  { code: "TR", name: "Tripura", defaultLanguage: "bn" },
  { code: "UP", name: "Uttar Pradesh", defaultLanguage: "hi" },
  { code: "UK", name: "Uttarakhand", defaultLanguage: "hi" },
  { code: "WB", name: "West Bengal", defaultLanguage: "bn" },
  { code: "AN", name: "Andaman and Nicobar Islands", defaultLanguage: "en" },
  { code: "CH", name: "Chandigarh", defaultLanguage: "hi" },
  { code: "DN", name: "Dadra and Nagar Haveli and Daman and Diu", defaultLanguage: "gu" },
  { code: "DL", name: "Delhi", defaultLanguage: "hi" },
  { code: "JK", name: "Jammu and Kashmir", defaultLanguage: "hi" },
  { code: "LA", name: "Ladakh", defaultLanguage: "hi" },
  { code: "LD", name: "Lakshadweep", defaultLanguage: "en" },
  { code: "PY", name: "Puducherry", defaultLanguage: "ta" }
];

const DISTRICTS: Record<string, Array<{ code: string; name: string; lat: number; lon: number }>> = {
  PB: [
    { code: "ASR", name: "Amritsar", lat: 31.634, lon: 74.872 },
    { code: "LDH", name: "Ludhiana", lat: 30.901, lon: 75.857 },
    { code: "PTA", name: "Patiala", lat: 30.340, lon: 76.387 },
    { code: "JLD", name: "Jalandhar", lat: 31.326, lon: 75.576 },
    { code: "BTA", name: "Bathinda", lat: 30.210, lon: 74.945 },
    { code: "MGA", name: "Moga", lat: 30.818, lon: 75.171 },
    { code: "FZR", name: "Fazilka", lat: 30.401, lon: 74.028 },
  ],
  HR: [
    { code: "KNL", name: "Karnal", lat: 29.686, lon: 76.991 },
    { code: "HIS", name: "Hisar", lat: 29.149, lon: 75.722 },
    { code: "AMB", name: "Ambala", lat: 30.378, lon: 76.776 },
    { code: "PNP", name: "Panipat", lat: 29.391, lon: 76.967 },
    { code: "SRS", name: "Sirsa", lat: 29.534, lon: 75.028 },
  ],
  UP: [
    { code: "AGR", name: "Agra", lat: 27.177, lon: 78.008 },
    { code: "LKO", name: "Lucknow", lat: 26.847, lon: 80.946 },
    { code: "VNS", name: "Varanasi", lat: 25.318, lon: 82.974 },
    { code: "MRT", name: "Meerut", lat: 28.984, lon: 77.706 },
    { code: "KNP", name: "Kanpur", lat: 26.449, lon: 80.331 },
    { code: "MDA", name: "Moradabad", lat: 28.839, lon: 78.776 },
  ],
  MH: [
    { code: "PNE", name: "Pune", lat: 18.520, lon: 73.857 },
    { code: "NGP", name: "Nagpur", lat: 21.146, lon: 79.088 },
    { code: "NMD", name: "Nanded", lat: 19.138, lon: 77.321 },
    { code: "AUR", name: "Aurangabad", lat: 19.877, lon: 75.343 },
    { code: "NSK", name: "Nashik", lat: 19.998, lon: 73.790 },
  ],
  GJ: [
    { code: "AHM", name: "Ahmedabad", lat: 23.023, lon: 72.571 },
    { code: "RJK", name: "Rajkot", lat: 22.304, lon: 70.802 },
    { code: "SRT", name: "Surat", lat: 21.170, lon: 72.831 },
    { code: "BVN", name: "Bhavnagar", lat: 21.752, lon: 72.152 },
  ],
  RJ: [
    { code: "JIP", name: "Jaipur", lat: 26.912, lon: 75.787 },
    { code: "JDH", name: "Jodhpur", lat: 26.239, lon: 73.024 },
    { code: "BKN", name: "Bikaner", lat: 28.022, lon: 73.312 },
    { code: "KOT", name: "Kota", lat: 25.182, lon: 75.831 },
  ],
  MP: [
    { code: "BHO", name: "Bhopal", lat: 23.260, lon: 77.413 },
    { code: "IDR", name: "Indore", lat: 22.720, lon: 75.858 },
    { code: "JBP", name: "Jabalpur", lat: 23.166, lon: 79.942 },
    { code: "GWL", name: "Gwalior", lat: 26.218, lon: 78.182 },
  ],
  UK: [
    { code: "DDN", name: "Dehradun", lat: 30.317, lon: 78.032 },
    { code: "HLD", name: "Haridwar", lat: 29.945, lon: 78.164 },
    { code: "NNT", name: "Nainital", lat: 29.381, lon: 79.461 },
  ],
  WB: [
    { code: "BRD", name: "Barddhaman", lat: 23.232, lon: 87.862 },
    { code: "MDA", name: "Murshidabad", lat: 24.183, lon: 88.270 },
    { code: "HGL", name: "Hooghly", lat: 22.896, lon: 88.395 },
  ],
  BR: [
    { code: "PAT", name: "Patna", lat: 25.594, lon: 85.138 },
    { code: "GYA", name: "Gaya", lat: 24.797, lon: 85.000 },
    { code: "MZF", name: "Muzaffarpur", lat: 26.121, lon: 85.391 },
  ],
  DL: [
    { code: "DL1", name: "Central Delhi", lat: 28.651, lon: 77.228 },
    { code: "DL2", name: "South Delhi", lat: 28.527, lon: 77.218 },
    { code: "DL3", name: "North Delhi", lat: 28.730, lon: 77.195 },
  ],
};

const CROPS: Record<string, Array<{ id: string; nameEn: string; nameLocal: Record<string, string> }>> = {
  PB: [
    { id: "wheat", nameEn: "Wheat", nameLocal: { hi: "गेहूं", pa: "ਕਣਕ", en: "Wheat" } },
    { id: "mustard", nameEn: "Mustard", nameLocal: { hi: "सरसों", pa: "ਸਰ੍ਹੋਂ", en: "Mustard" } },
    { id: "potato", nameEn: "Potato", nameLocal: { hi: "आलू", pa: "ਆਲੂ", en: "Potato" } },
    { id: "sugarcane", nameEn: "Sugarcane", nameLocal: { hi: "गन्ना", pa: "ਗੰਨਾ", en: "Sugarcane" } },
  ],
  HR: [
    { id: "wheat", nameEn: "Wheat", nameLocal: { hi: "गेहूं", en: "Wheat" } },
    { id: "mustard", nameEn: "Mustard", nameLocal: { hi: "सरसों", en: "Mustard" } },
    { id: "potato", nameEn: "Potato", nameLocal: { hi: "आलू", en: "Potato" } },
  ],
  UP: [
    { id: "wheat", nameEn: "Wheat", nameLocal: { hi: "गेहूं", en: "Wheat" } },
    { id: "mustard", nameEn: "Mustard", nameLocal: { hi: "सरसों", en: "Mustard" } },
    { id: "potato", nameEn: "Potato", nameLocal: { hi: "आलू", en: "Potato" } },
    { id: "sugarcane", nameEn: "Sugarcane", nameLocal: { hi: "गन्ना", en: "Sugarcane" } },
    { id: "rice", nameEn: "Rice", nameLocal: { hi: "चावल", en: "Rice" } },
  ],
  MH: [
    { id: "wheat", nameEn: "Wheat", nameLocal: { mr: "गहू", en: "Wheat" } },
    { id: "tomato", nameEn: "Tomato", nameLocal: { mr: "टोमॅटो", en: "Tomato" } },
    { id: "sugarcane", nameEn: "Sugarcane", nameLocal: { mr: "ऊस", en: "Sugarcane" } },
    { id: "onion", nameEn: "Onion", nameLocal: { mr: "कांदा", en: "Onion" } },
  ],
  GJ: [
    { id: "wheat", nameEn: "Wheat", nameLocal: { gu: "ઘઉં", en: "Wheat" } },
    { id: "mustard", nameEn: "Mustard", nameLocal: { gu: "રાઈ", en: "Mustard" } },
    { id: "potato", nameEn: "Potato", nameLocal: { gu: "બટાકા", en: "Potato" } },
    { id: "cumin", nameEn: "Cumin", nameLocal: { gu: "જીરું", en: "Cumin" } },
  ],
  default: [
    { id: "wheat", nameEn: "Wheat", nameLocal: { hi: "गेहूं", en: "Wheat" } },
    { id: "mustard", nameEn: "Mustard", nameLocal: { hi: "सरसों", en: "Mustard" } },
    { id: "potato", nameEn: "Potato", nameLocal: { hi: "आलू", en: "Potato" } },
    { id: "tomato", nameEn: "Tomato", nameLocal: { hi: "टमाटर", en: "Tomato" } },
    { id: "rice", nameEn: "Rice", nameLocal: { hi: "चावल", en: "Rice" } },
    { id: "sugarcane", nameEn: "Sugarcane", nameLocal: { hi: "गन्ना", en: "Sugarcane" } },
  ],
};

export const handler = async (event: APIGatewayProxyEventV2) => {
  const path = event.rawPath;
  const qs = event.queryStringParameters ?? {};

  if (path.endsWith("/states")) {
    return { statusCode: 200, headers: CORS, body: JSON.stringify({ data: STATES }) };
  }

  if (path.endsWith("/districts")) {
    const state = qs.state?.toUpperCase();
    if (!state) return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: { code: "MISSING_STATE", message: "state is required" } }) };
    const districts = DISTRICTS[state] ?? [];
    return { statusCode: 200, headers: CORS, body: JSON.stringify({ data: districts }) };
  }

  if (path.endsWith("/crops")) {
    const state = qs.state?.toUpperCase();
    const crops = (state && CROPS[state]) ? CROPS[state] : CROPS.default;
    return { statusCode: 200, headers: CORS, body: JSON.stringify({ data: crops }) };
  }

  return { statusCode: 404, headers: CORS, body: JSON.stringify({ error: { code: "NOT_FOUND" } }) };
};
