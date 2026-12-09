import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set, skipping seed");
  process.exit(0);
}

const sql = postgres(url, { max: 1, connect_timeout: 15 });

// Demo password is afrixa123, hashed with the same salt:hash scrypt format the app uses.
const demoHash =
  "fb482b2e63ac1696e0b348f76d3eaf0c:a22a728a39bca6d109f4c6eb7cd2a36fe064a3276449df9fd8fe62b12c2e2f1dd8fda1c088d929de0a406749b5531838410e52f0105b920ccb70e9bba2a7212b";

const opportunities = [
  ["Brand identity for a Lagos fintech", "Kuda", "Nigeria", "design", "contract", "remote", 1800, 3200, ["Brand Design", "Figma", "Illustration"]],
  ["Senior Go engineer for payments platform", "Paystack", "Nigeria", "engineering", "full-time", "hybrid", 4000, 6500, ["Go", "PostgreSQL", "Distributed Systems"]],
  ["Motion designer for product launch film", "Flutterwave", "Nigeria", "design", "contract", "remote", 1500, 2400, ["After Effects", "3D", "Motion"]],
  ["Growth marketer for African expansion", "Moniepoint", "Nigeria", "marketing", "full-time", "remote", 2500, 4000, ["Growth", "Paid Ads", "Analytics"]],
  ["Frontend engineer, React and TypeScript", "Andela", "Kenya", "engineering", "contract", "remote", 3000, 5200, ["React", "TypeScript", "Tailwind"]],
  ["Copywriter for B2B SaaS launch", "Chipper Cash", "Ghana", "writing", "contract", "remote", 800, 1500, ["Copywriting", "Positioning"]],
];

try {
  await sql.unsafe(`
    INSERT INTO public.users (id, email, password_hash, email_verified, raw_user_meta_data)
    VALUES ('a0000000-0000-4000-8000-000000000001', 'demo@afrixa.com', '${demoHash}', true,
            '{"full_name":"Ada Okafor","role":"talent"}'::jsonb)
    ON CONFLICT (email) DO NOTHING;

    INSERT INTO public.profiles (id, role, full_name, headline, primary_skill, country, onboarding_complete, verified, profile_strength)
    VALUES ('a0000000-0000-4000-8000-000000000001', 'talent', 'Ada Okafor',
            'Product designer building calm interfaces for African fintech', 'Product Design',
            'Nigeria', true, true, 92)
    ON CONFLICT (id) DO NOTHING;
  `);

  for (const [title, company, country, category, jobType, workMode, min, max, skills] of opportunities) {
    await sql`
      INSERT INTO public.opportunities
        (client_id, title, company, country, category, job_type, work_mode, currency,
         budget_min, budget_max, experience_level, description, skills)
      SELECT 'a0000000-0000-4000-8000-000000000001', ${title}, ${company}, ${country},
             ${category}, ${jobType}, ${workMode}, 'USD', ${min}, ${max}, 'mid',
             ${"Work with the " + company + " team on " + title.toLowerCase() + "."},
             ${skills}
      WHERE NOT EXISTS (SELECT 1 FROM public.opportunities WHERE title = ${title});
    `;
  }

  console.log("seeded demo account and opportunities");
} finally {
  await sql.end();
}
