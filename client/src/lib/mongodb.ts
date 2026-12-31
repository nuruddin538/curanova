// import { MongoClient } from "mongodb";

// const uri = process.env.MONGODB_URI;
// const dbName = process.env.DB_NAME;

// if (!uri) {
//   throw new Error("MONGODB_URI is missing.");
// }

// if (!dbName) {
//   throw new Error("DB_NAME is missing.");
// }

// declare global {
//   // eslint-disable-next-line no-var
//   var curanovaMongoClient: MongoClient | undefined;
// }

// const client =
//   globalThis.curanovaMongoClient ??
//   new MongoClient(uri, {
//     maxPoolSize: 10,
//   });

// if (process.env.NODE_ENV !== "production") {
//   globalThis.curanovaMongoClient = client;
// }

// export const mongoClient = client;
// export const db = mongoClient.db(dbName);

import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

if (!uri) {
  throw new Error("MONGODB_URI is missing.");
}

if (!dbName) {
  throw new Error("DB_NAME is missing.");
}

declare global {
  // eslint-disable-next-line no-var
  var curanovaMongoClient: MongoClient | undefined;
}

const client =
  globalThis.curanovaMongoClient ??
  new MongoClient(uri, {
    maxPoolSize: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.curanovaMongoClient = client;
}

const clientPromise = client.connect();

export const mongoClient = await clientPromise;
export const db = mongoClient.db(dbName);
