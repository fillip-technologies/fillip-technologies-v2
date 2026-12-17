// Demo internship data for trying out certificate mail locally, plus (with
// --mailpit) an Internship mail account that delivers to a local Mailpit.
//
// LOCAL ONLY: refuses to run unless MONGODB_URI points at this machine.
//
// Usage:
//   npm run seed:internship-demo              add / refresh the demo students
//   npm run seed:internship-demo -- --mailpit  also point Internship mail at Mailpit (localhost:1025)
//   npm run seed:internship-demo -- --delete   remove the demo students (and the Mailpit mail account)
//
// Demo rows are recognisable by registration numbers starting FT-DEMO-.
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set.");
  process.exit(1);
}
if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(uri)) {
  console.error("Refusing to run: MONGODB_URI is not a local database. This script is for the local test DB only.");
  process.exit(1);
}

const args = new Set(process.argv.slice(2));
const PREFIX = "FT-DEMO-";

// Keep in sync with TRACKS in src/components/internship/constants.ts
const TRACKS = {
  "full-stack": "Full Stack Development",
  "ai-ml": "Artificial Intelligence & Machine Learning (AI/ML)",
  "digital-marketing": "Digital Marketing",
  "data-science": "Data Science / Data Analytics",
};

// [first, last, gender, track, status, batch name, certificate id?, already mailed?]
const STUDENTS = [
  ["Aarav", "Sharma", "Male", "full-stack", "batch_allotted", "Full Stack – Dec 2026", true, false],
  ["Priya", "Kumari", "Female", "full-stack", "batch_allotted", "Full Stack – Dec 2026", true, false],
  ["Rohan", "Verma", "Male", "full-stack", "batch_allotted", "Full Stack – Dec 2026", true, false],
  ["Sneha", "Singh", "Female", "full-stack", "batch_allotted", "Full Stack – Dec 2026", true, false],
  ["Aditya", "Raj", "Male", "full-stack", "batch_allotted", "Full Stack – Dec 2026", true, false],
  ["Ananya", "Mishra", "Female", "full-stack", "batch_allotted", "Full Stack – Dec 2026", true, false],
  ["Vikash", "Yadav", "Male", "ai-ml", "batch_allotted", "AI/ML – Nov 2026", true, true],
  ["Kritika", "Jha", "Female", "ai-ml", "batch_allotted", "AI/ML – Nov 2026", true, false],
  ["Harsh", "Gupta", "Male", "ai-ml", "batch_allotted", "AI/ML – Nov 2026", true, false],
  ["Neha", "Pandey", "Female", "ai-ml", "batch_allotted", "AI/ML – Nov 2026", false, false],
  ["Saurabh", "Thakur", "Male", "ai-ml", "batch_allotted", "AI/ML – Nov 2026", false, false],
  ["Pooja", "Sinha", "Female", "digital-marketing", "batch_allotted", "Digital Marketing – Dec 2026", false, false],
  ["Amit", "Chaudhary", "Male", "digital-marketing", "batch_allotted", "Digital Marketing – Dec 2026", false, false],
  ["Riya", "Prasad", "Female", "digital-marketing", "batch_allotted", "Digital Marketing – Dec 2026", false, false],
  ["Karan", "Mehta", "Male", "data-science", "paid", null, false, false],
  ["Shreya", "Das", "Female", "data-science", "paid", null, false, false],
  ["Manish", "Kumar", "Male", "full-stack", "unpaid", null, false, false],
  ["Tanya", "Roy", "Female", "ai-ml", "rejected", null, false, false],
];

const COLLEGES = ["Patna University", "Patna Women's College", "Magadh University", "A.N. College", "NIT Patna"];
const CITIES = ["Patna", "Gaya", "Muzaffarpur", "Bhagalpur", "Darbhanga"];

const pad = (n) => String(n).padStart(3, "0");
const daysAgo = (d) => new Date(Date.now() - d * 86400000);

function buildDoc([first, last, gender, track, status, batchName, hasCert, mailed], i) {
  const n = i + 1;
  const paid = status !== "unpaid";
  return {
    registration_no: `${PREFIX}${pad(n)}`,
    name: `${first} ${last}`,
    first_name: first,
    middle_name: null,
    last_name: last,
    phone: `98765${String(43210 + n).padStart(5, "0")}`,
    alt_phone: null,
    email: `${first}.${last}@student.test`.toLowerCase(),
    gender,
    state: "Bihar",
    city: CITIES[i % CITIES.length],
    college_id: null,
    college_name: COLLEGES[i % COLLEGES.length],
    college_is_custom: true,
    course: i % 3 === 0 ? "BCA" : i % 3 === 1 ? "B.Tech (CSE)" : "B.Sc (IT)",
    batch: "2024–2027",
    enrolment_no: `DEMO${pad(n)}`,
    percentage: String(65 + ((i * 7) % 30)),
    id_card: null,
    id_card_blob: null,
    track_id: track,
    domain: TRACKS[track],
    mode: i % 2 ? "Offline (Classroom)" : "Online",
    terms_accepted_at: daysAgo(40 - i),
    payment: {
      amount: 500,
      currency: "INR",
      razorpay_order_id: `order_DEMO${pad(n)}`,
      razorpay_payment_id: paid ? `pay_DEMO${pad(n)}` : null,
      method: paid ? "upi" : null,
      paid_at: paid ? daysAgo(40 - i) : null,
      confirmed_via: paid ? "checkout" : null,
    },
    status,
    certificate_id: hasCert ? `FT-CERT-D${pad(n)}` : null,
    certificate_sent_at: mailed ? daysAgo(2) : null,
    admin_notes: null,
    rejection_reason: status === "rejected" ? "Demo: enrolment number could not be verified." : null,
    reviewed_by: status === "batch_allotted" || status === "rejected" ? "demo-seed" : null,
    reviewed_at: status === "batch_allotted" || status === "rejected" ? daysAgo(20) : null,
    batch_name: batchName,
    location: null,
    ip: "127.0.0.1",
    created_at: daysAgo(40 - i),
    deleted_at: null,
  };
}

// Keep in sync with src/server/mail/crypto.ts (same key derivation and format).
function encryptSecret(plain) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set (needed to encrypt the SMTP password).");
  const key = createHash("sha256").update(`fillip:mail-settings:${secret}`).digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), ct.toString("base64")].join(":");
}

await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
const db = mongoose.connection.db;
const regs = db.collection("internship_registrations");
const mailSettings = db.collection("mail_settings");

const removed = await regs.deleteMany({ registration_no: { $regex: `^${PREFIX}` } });

if (args.has("--delete")) {
  const m = await mailSettings.deleteOne({ key: "smtp:internship", host: "localhost", port: 1025 });
  console.log(`Removed ${removed.deletedCount} demo registrations${m.deletedCount ? " and the Mailpit internship mail account" : ""}.`);
} else {
  const docs = STUDENTS.map(buildDoc);
  await regs.insertMany(docs);
  console.log(`Inserted ${docs.length} demo registrations (${PREFIX}001–${pad(docs.length)}).`);
  console.log("  Batches: Full Stack – Dec 2026 (6, all have certificate IDs)");
  console.log("           AI/ML – Nov 2026 (5: 3 with IDs, 1 already mailed)");
  console.log("           Digital Marketing – Dec 2026 (3, no IDs yet)");
  console.log("  Plus 2 paid, 1 unpaid and 1 rejected registration.");

  if (args.has("--mailpit")) {
    await mailSettings.updateOne(
      { key: "smtp:internship" },
      {
        $set: {
          host: "localhost",
          port: 1025,
          security: "none",
          username: "internship@fillip.test",
          password_enc: encryptSecret("mailpit"),
          from_name: "Fillip Technologies Internships",
          from_email: "internship@fillip.test",
          reply_to: "",
          notify_email: "internship-team@fillip.test",
          send_delay_seconds: 1,
          daily_limit: 450,
          updated_by: "demo-seed",
          updated_at: new Date(),
        },
      },
      { upsert: true }
    );
    console.log("Internship mail now goes to Mailpit (localhost:1025). Inbox: http://localhost:8025");
  }
}

await mongoose.disconnect();
