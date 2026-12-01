import { getDb, getSqlite, getDbPath } from "../src/db/client";

getSqlite();
getDb();
console.log(`VELORA SQLite database initialized at ${getDbPath()}`);
