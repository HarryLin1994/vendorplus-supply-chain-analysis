import { createError, readBody } from 'h3';
import mysql from 'mysql2/promise';
import type {
  VendorNetworkApiPath,
  VendorNetworkRequest,
} from '~/types/supplyChain';

/**
 * Exposes the VendorNetwork routine through a validated Nuxt server boundary.
 * The routine ranks three departments, three primes per department, and up to
 * three subcontractors per prime for one NAICS and signed-date range.
 */
export default defineEventHandler(async (event) => {
  const request = await readBody<unknown>(event);
  //Validates the three inputs accepted by the current stored procedure
  const filters = parseVendorNetworkRequest(request);
  const config = useRuntimeConfig(event);
  let connection: mysql.Connection | undefined;

  try {
    connection = await mysql.createConnection({
      host: config.dbHost,
      port: Number(config.dbPort || 3306),
      user: config.dbUser,
      password: config.dbPassword,
      database: config.dbName,
      ssl: { rejectUnauthorized: false },
    });

    const [rawResult] = await connection.query('CALL VendorNetwork(?, ?, ?);', [
      filters.naicsCode,
      filters.startDate,
      filters.endDate,
    ]);
    // Converts MySQL DECIMAL strings while preserving the documented row keys.
    return mapVendorNetworkResult(rawResult);
  } catch (error) {
    console.error('Vendor Network API error:', error);

    throw createError({
      statusCode: 500,
      statusMessage: 'Vendor network analysis failed',
      data: {
        code: 'VENDOR_NETWORK_DATABASE_ERROR',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    });
  } finally {
    await connection?.end().catch(() => undefined);
  }
});

/** Validates the three inputs accepted by the current stored procedure. */
function parseVendorNetworkRequest(value: unknown): VendorNetworkRequest {
  const request =
    value && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : null;

  if (
    !request ||
    typeof request.naicsCode !== 'string' ||
    !/^\d{6}$/.test(request.naicsCode.trim())
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: 'naicsCode is required and must contain six digits',
    });
  }

  const startDate = parseIsoDate(request.startDate, 'startDate');
  const endDate = parseIsoDate(request.endDate, 'endDate');

  if (startDate > endDate) {
    throw createError({
      statusCode: 400,
      statusMessage: 'startDate must not be after endDate',
    });
  }

  return {
    naicsCode: request.naicsCode.trim(),
    startDate,
    endDate,
  };
}

/** Rejects invalid calendar dates before MySQL can truncate or coerce them. */
function parseIsoDate(value: unknown, field: string) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw createError({
      statusCode: 400,
      statusMessage: `${field} is required in YYYY-MM-DD format`,
    });
  }

  const date = new Date(`${value}T00:00:00Z`);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw createError({
      statusCode: 400,
      statusMessage: `${field} must be a valid calendar date`,
    });
  }

  return value;
}

/**
 * Extracts the SELECT rows from MySQL's nested CALL result, validates the
 * routine output, and converts DECIMAL strings into numbers for the frontend.
 */
function mapVendorNetworkResult(rawResult: unknown): VendorNetworkApiPath[] {
  const resultSets = Array.isArray(rawResult)
    ? rawResult.filter(Array.isArray)
    : [];
  const rows = resultSets[0];

  if (!rows) {
    throw new Error('VendorNetwork must return one SELECT result set');
  }
  return rows.map((value, index) => {
    const row =
      value && typeof value === 'object'
        ? (value as Record<string, unknown>)
        : null;
    // Converts MySQL decimals
    const primeAmount = Number(row?.prime_amt);
    const subcontractAmount = Number(row?.sub_amt);
    // required columns exist and have valid values
    if (
      !row ||
      typeof row.center_hub !== 'string' ||
      typeof row.ring1_dept !== 'string' ||
      typeof row.ring2_prime !== 'string' ||
      typeof row.ring3_sub !== 'string' ||
      !Number.isFinite(primeAmount) ||
      !Number.isFinite(subcontractAmount)
    ) {
      throw new Error(
        `VendorNetwork returned an invalid row at index ${index}`,
      );
    }

    return {
      center_hub: row.center_hub,
      ring1_dept: row.ring1_dept,
      ring2_prime: row.ring2_prime,
      ring3_sub: row.ring3_sub,
      prime_amt: primeAmount,
      sub_amt: subcontractAmount,
    };
  });
}
