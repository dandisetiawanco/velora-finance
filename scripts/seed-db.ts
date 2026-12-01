import { seedAllWorkspaces } from "../src/db/seed-data";
import { getDbPath } from "../src/db/client";

seedAllWorkspaces();
console.log(`VELORA fictional demo and showcase datasets seeded at ${getDbPath()}`);
