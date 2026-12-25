import { startJob } from "@/lib/grouper/start";

// Private: the trigger in vercel.json means only Vercel's timer can call this.
// A failed start is not retried. The next one in vercel.json is the second try.
export async function POST() {
  const { started, message } = await startJob(process.env.GITHUB_JOB_TOKEN);
  if (started) console.log(`[start] ${message}`);
  else console.error(`[start] ${message}`);
  return Response.json({ started, message }, { status: started ? 200 : 502 });
}
