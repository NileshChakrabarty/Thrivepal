// Before the browser tests: a Clerk testing token, so automated browsers get past Clerk's bot checks. Workers
// inherit the environment set here.
import { clerkReady } from '../clerk-users.mjs';

export default async function setup() {
  await clerkReady();
}
