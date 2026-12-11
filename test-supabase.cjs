const { loadEnvConfig } = require("@next/env");
const { createClient } = require("@supabase/supabase-js");

loadEnvConfig(process.cwd());

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

async function test() {
  const { data, error } = await supabase
    .from("airports")
    .select("code, city, country")
    .order("country");

  if (error) {
    console.error("ERROR:", error.message);
    process.exitCode = 1; return;
  }

  console.table(data);
  console.log("SUCCESS: Supabase connected - " + data.length + " airports");
}

test();

