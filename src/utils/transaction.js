import mongoose from "mongoose";

let supportsTransactionsCache = null;

const detectTransactionSupport = async () => {
  if (supportsTransactionsCache !== null) {
    return supportsTransactionsCache;
  }

  try {
    const info = await mongoose.connection.db.admin().command({ hello: 1 });
    supportsTransactionsCache = Boolean(
      info.setName || info.msg === "isdbgrid"
    );
  } catch {
    supportsTransactionsCache = false;
  }

  if (!supportsTransactionsCache) {
    console.info(
      "MongoDB standalone detected: multi-document transactions are disabled locally (automatically enabled on replica sets / Atlas)."
    );
  }

  return supportsTransactionsCache;
};

/**
 * Runs a callback inside a Mongoose ACID transaction when supported
 * (MongoDB Atlas / replica set), or falls back cleanly on standalone local DB.
 *
 * Inside the callback, pass `{ session }` only when `session` is truthy.
 */
export const runInTransaction = async (work) => {
  const supported = await detectTransactionSupport();

  if (!supported) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

export const createWithSession = async (Model, doc, session) => {
  if (session) {
    const [created] = await Model.create([doc], { session });
    return created;
  }
  return Model.create(doc);
};

export const escapeRegex = (value = "") =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
